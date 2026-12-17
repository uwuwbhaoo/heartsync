/* ==========================================================================
   HeartSync v2.9 — Core Engine (Cross-Device Smart Merge, Longitudinal Pulse,
   Self-Diagnostic ?selftest=1, Master 254-Q Store, Dynamic Radar & A4 PDF)
   ========================================================================== */

const STORAGE_KEY = "heartsync_v2_autosave";
const SESSIONS_STORAGE_KEY = "heartsync_v2_sessions";
const MASTER_STORAGE_KEY = "heartsync_master_v28";

const HEART_MASK = [
  [0,1,1,0,0,0,1,1,0],
  [1,1,1,1,0,1,1,1,1],
  [1,1,1,1,1,1,1,1,1],
  [1,1,1,1,1,1,1,1,1],
  [0,1,1,1,1,1,1,1,0],
  [0,0,1,1,1,1,1,0,0],
  [0,0,0,1,1,1,0,0,0],
  [0,0,0,0,1,0,0,0,0]
];

const APP_STATE = {
  deckId: 1,
  passAndPlay: false,
  soundOn: true,
  p1Name: "",
  p2Name: "",
  p1Answers: {},
  p2Answers: {},
  p1Guesses: {},
  p2Guesses: {},
  phase: "home", // home | p1_main | p2_main | p2_empathy | p1_empathy | share | report
  qIndex: 0,
  empathyIndex: 0,
  empathyIds: [],
  handoffMode: "p2_main",
  reviewFilter: "all",
  isMasterView: false,
  lastEval: null
};

// ---------- Singleton Audio Feedback ----------
let sharedAudioCtx = null;

function playTone(freq = 520, duration = 0.06) {
  if (!APP_STATE.soundOn) return;
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    if (!sharedAudioCtx || sharedAudioCtx.state === "closed") {
      sharedAudioCtx = new AudioCtx();
    }
    if (sharedAudioCtx.state === "suspended") {
      sharedAudioCtx.resume().catch(() => {});
    }
    const osc = sharedAudioCtx.createOscillator();
    const gain = sharedAudioCtx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(freq, sharedAudioCtx.currentTime);
    gain.gain.setValueAtTime(0.045, sharedAudioCtx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.0001, sharedAudioCtx.currentTime + duration);
    osc.connect(gain);
    gain.connect(sharedAudioCtx.destination);
    osc.start();
    osc.stop(sharedAudioCtx.currentTime + duration);
  } catch (e) {}
}

function showToast(msg) {
  const el = document.getElementById("toast");
  if (!el) return;
  el.textContent = msg;
  el.classList.remove("hidden");
  clearTimeout(el._timer);
  el._timer = setTimeout(() => el.classList.add("hidden"), 2800);
}

function escapeHtml(str) {
  return String(str ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function getDeckQuestions(deckId) {
  if (Number(deckId) === 0) return QUESTIONS_DB;
  return QUESTIONS_DB.filter(q => q.deck === Number(deckId));
}

function pickEmpathyQuestions(deckQuestions) {
  const eligible = deckQuestions.filter(q =>
    ["alignment", "trait", "apology", "money_script", "social_battery", "dilemma", "mental_load", "dealbreaker"].includes(q.type)
  );
  if (eligible.length <= 6) return eligible.map(q => q.id);
  const picks = [];
  const step = (eligible.length - 1) / 5;
  for (let i = 0; i < 6; i++) {
    const idx = Math.round(i * step);
    const id = eligible[idx].id;
    if (!picks.includes(id)) picks.push(id);
  }
  return picks;
}

// ---------- Compact Positional Codec v3 (with Ultra-Compact Ranking) ----------
function serializeAnswersCompact(deckId, ansMap) {
  const qs = getDeckQuestions(deckId);
  return qs.map(q => {
    const v = ansMap[q.id];
    if (v === undefined || v === null) return "_";
    if (q.type === "dealbreaker" && typeof v === "object") {
      return `${v.att ?? "_"}${v.weight ?? "K"}`;
    }
    if (q.type === "ranking" && Array.isArray(v)) {
      const idxs = v.map(id => q.items.findIndex(it => it.id === id));
      if (idxs.every(i => i >= 0 && i < 10)) return idxs.join("");
      return v.join(".");
    }
    if (q.type === "slider100" && Array.isArray(v)) {
      return v.join("-");
    }
    return String(v);
  }).join(",");
}

function deserializeAnswersCompact(deckId, compactStr) {
  if (!compactStr) return {};
  const qs = getDeckQuestions(deckId);
  const tokens = compactStr.split(",");
  const out = {};
  qs.forEach((q, idx) => {
    const tok = tokens[idx];
    if (!tok || tok === "_") return;
    if (q.type === "dealbreaker") {
      out[q.id] = { att: tok[0], weight: tok[1] || "K" };
    } else if (q.type === "ranking") {
      if (!tok.includes(".") && /^\d+$/.test(tok)) {
        out[q.id] = tok.split("").map(ch => q.items[Number(ch)]?.id).filter(Boolean);
      } else {
        out[q.id] = tok.split(".");
      }
    } else if (q.type === "slider100") {
      out[q.id] = tok.split("-").map(Number);
    } else {
      out[q.id] = tok;
    }
  });
  return out;
}

function encodePayload(payload) {
  const json = JSON.stringify(payload);
  const b64 = btoa(unescape(encodeURIComponent(json)));
  return b64.replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function decodePayload(rawInput) {
  try {
    let token = rawInput.trim();
    if (token.startsWith("{")) {
      const parsedJson = JSON.parse(token);
      if (parsedJson && parsedJson.p1Answers) {
        return {
          v: 2,
          d: parsedJson.deckId ?? 1,
          p1: parsedJson.p1Name,
          p2: parsedJson.p2Name,
          a1: parsedJson.p1Answers,
          a2: parsedJson.p2Answers,
          g1: parsedJson.p1Guesses || {},
          g2: parsedJson.p2Guesses || {}
        };
      }
      return parsedJson;
    }

    if (token.includes("?s=")) {
      token = token.split("?s=")[1].split("&")[0];
    } else if (token.includes("#s=")) {
      token = token.split("#s=")[1].split("&")[0];
    }
    token = token.replace(/-/g, "+").replace(/_/g, "/");
    while (token.length % 4 !== 0) token += "=";
    const json = decodeURIComponent(escape(atob(token)));
    const parsed = JSON.parse(json);

    if (parsed && parsed.v === 3) {
      return {
        v: 3,
        d: parsed.d,
        p1: parsed.p1,
        p2: parsed.p2,
        a1: deserializeAnswersCompact(parsed.d, parsed.c1),
        a2: parsed.c2 ? deserializeAnswersCompact(parsed.d, parsed.c2) : undefined,
        g1: parsed.g1 || {},
        g2: parsed.g2 || {}
      };
    }
    return parsed;
  } catch (e) {
    return null;
  }
}

function buildSessionUrl(includeP2 = false, withP1Turn = false) {
  const payload = {
    v: 3,
    d: APP_STATE.deckId,
    p1: APP_STATE.p1Name || "Pemain 1",
    c1: serializeAnswersCompact(APP_STATE.deckId, APP_STATE.p1Answers)
  };
  if (includeP2) {
    payload.p2 = APP_STATE.p2Name || "Pemain 2";
    payload.c2 = serializeAnswersCompact(APP_STATE.deckId, APP_STATE.p2Answers);
    if (Object.keys(APP_STATE.p2Guesses || {}).length > 0) payload.g2 = APP_STATE.p2Guesses;
    if (Object.keys(APP_STATE.p1Guesses || {}).length > 0) payload.g1 = APP_STATE.p1Guesses;
  }
  const encoded = encodePayload(payload);
  const baseUrl = window.location.origin && window.location.origin !== "null"
    ? window.location.origin + window.location.pathname
    : window.location.href.split("?")[0].split("#")[0];
  return withP1Turn ? `${baseUrl}?s=${encoded}&turn=p1` : `${baseUrl}?s=${encoded}`;
}

function syncReportUrlToBrowser() {
  try {
    const currentParams = new URLSearchParams(window.location.search);
    const keepTurn = currentParams.get("turn") === "p1" && Object.keys(APP_STATE.p1Guesses || {}).length === 0;
    const syncedUrl = buildSessionUrl(true, keepTurn);
    window.history.replaceState({}, document.title, syncedUrl);
  } catch (e) {}
}

// ---------- Persistence, Longitudinal Pulse & Cross-Device Smart Merge ----------
function getSessionSlotKey(stateOrSnap) {
  const id = Number(stateOrSnap?.deckId ?? 1);
  const mode = stateOrSnap?.passAndPlay ? "pp" : "rm";
  return `d${id}_${mode}`;
}

function hasMeaningfulProgress(snap) {
  if (!snap || !snap.phase || snap.phase === "home") return false;
  if (snap.phase !== "p1_main") return true;
  if (Number(snap.qIndex || 0) > 0) return true;
  return (
    Object.keys(snap.p1Answers || {}).length > 0 ||
    Object.keys(snap.p2Answers || {}).length > 0 ||
    Object.keys(snap.p1Guesses || {}).length > 0 ||
    Object.keys(snap.p2Guesses || {}).length > 0
  );
}

function isUnfinishedDraftWithProgress(snap) {
  return hasMeaningfulProgress(snap) && snap.phase !== "report";
}

function readSavedSessions() {
  try {
    const rawMap = localStorage.getItem(SESSIONS_STORAGE_KEY);
    if (rawMap !== null) {
      const parsed = JSON.parse(rawMap);
      return parsed && typeof parsed === "object" && !Array.isArray(parsed) ? parsed : {};
    }
    // Migrasi satu kali dari format single-slot lama
    const legacyRaw = localStorage.getItem(STORAGE_KEY);
    const migrated = {};
    if (legacyRaw) {
      const legacy = JSON.parse(legacyRaw);
      if (hasMeaningfulProgress(legacy)) {
        const key = getSessionSlotKey(legacy);
        migrated[key] = { ...legacy, slotKey: key, updatedAt: Date.now() };
      }
    }
    localStorage.setItem(SESSIONS_STORAGE_KEY, JSON.stringify(migrated));
    return migrated;
  } catch (e) {
    return {};
  }
}

function writeSavedSessions(mapObj) {
  try {
    localStorage.setItem(SESSIONS_STORAGE_KEY, JSON.stringify(mapObj));
  } catch (e) {}
}

function getSortedSavedSessions(mapObj) {
  const entries = Object.entries(mapObj || {})
    .filter(([, s]) => hasMeaningfulProgress(s))
    .map(([k, s]) => ({ key: k, snap: s }))
    .sort((a, b) => (b.snap.updatedAt || 0) - (a.snap.updatedAt || 0));

  const unfinished = entries.filter((item) => item.snap.phase !== "report");
  const finished = entries.filter((item) => item.snap.phase === "report");
  return {
    unfinished,
    latestFinished: finished[0] || null,
    displayList: finished.length > 0 ? [...unfinished, finished[0]] : unfinished,
    allEntries: entries
  };
}

function getDraftProgressSummary(snap) {
  const deckId = Number(snap?.deckId ?? 1);
  const totalQ = deckId === 0
    ? QUESTIONS_DB.length
    : QUESTIONS_DB.filter((q) => q.deck === deckId).length;
  const empTotal = Array.isArray(snap?.empathyIds) ? snap.empathyIds.length : 0;
  const p1 = snap?.p1Name || "Pemain 1";
  const p2 = snap?.p2Name || "Pemain 2";

  if (snap.phase === "p1_main") {
    const done = Object.keys(snap.p1Answers || {}).length;
    return { label: `Giliran ${p1} · ${done}/${totalQ} soal`, shortBadge: `${done}/${totalQ} soal` };
  }
  if (snap.phase === "share") {
    return { label: `Menunggu ${snap.p2Name || "Pemain 2"} membuka link`, shortBadge: "Menunggu P2" };
  }
  if (snap.phase === "p2_main") {
    const done = Object.keys(snap.p2Answers || {}).length;
    return { label: `Giliran ${p2} · ${done}/${totalQ} soal`, shortBadge: `P2 ${done}/${totalQ}` };
  }
  if (snap.phase === "p2_empathy") {
    const done = Object.keys(snap.p2Guesses || {}).length;
    return { label: `Tebak balik ${p2}→${p1} · ${done}/${empTotal || "?"} soal`, shortBadge: `Empati ${done}/${empTotal || "?"}` };
  }
  if (snap.phase === "p1_empathy") {
    const done = Object.keys(snap.p1Guesses || {}).length;
    return { label: `Tebak balik ${p1}→${p2} · ${done}/${empTotal || "?"} soal`, shortBadge: `Empati ${done}/${empTotal || "?"}` };
  }
  if (snap.phase === "report") {
    return { label: "Rapor selesai · Siap dibuka", shortBadge: "Selesai" };
  }
  return { label: "Siap dilanjutkan", shortBadge: "Lanjut" };
}

function showDraftConflictModal(slotKey, snap, onRestart) {
  const existing = document.getElementById("hs-draft-conflict-backdrop");
  if (existing) existing.remove();

  const deckMeta = DECKS_META.find((d) => d.id === Number(snap.deckId)) || DECKS_META[0];
  const stats = getDraftProgressSummary(snap);
  const modeLabel = snap.passAndPlay ? "Pass & Play" : "2 Perangkat";

  const backdrop = document.createElement("div");
  backdrop.id = "hs-draft-conflict-backdrop";
  backdrop.style.cssText = "position:fixed;inset:0;z-index:9999;background:rgba(15,23,42,0.58);backdrop-filter:blur(4px);display:flex;align-items:center;justify-content:center;padding:16px;";

  backdrop.innerHTML = `
    <div style="width:100%;max-width:420px;background:#fff;border-radius:18px;padding:22px;box-shadow:0 24px 60px rgba(15,23,42,0.28);border:1px solid #fecdd3;color:#1e293b;">
      <div style="font-size:28px;margin-bottom:6px;">⏳</div>
      <h3 style="margin:0 0 6px;font-size:18px;line-height:1.3;">Lanjutkan Progres Babak Ini?</h3>
      <p style="margin:0 0 16px;font-size:14px;line-height:1.5;color:#475569;">
        <strong>${escapeHtml(deckMeta.title)}</strong> (${modeLabel}) masih punya progres tersimpan: <strong>${escapeHtml(stats.label)}</strong>.
      </p>
      <div style="display:flex;flex-direction:column;gap:8px;">
        <button type="button" id="hs-dc-resume" class="btn btn-primary" style="width:100%;justify-content:center;">Lanjutkan Progres (${escapeHtml(stats.shortBadge)})</button>
        <button type="button" id="hs-dc-restart" class="btn btn-secondary" style="width:100%;justify-content:center;">Mulai Ulang dari Soal 1</button>
        <button type="button" id="hs-dc-cancel" class="btn btn-ghost btn-sm" style="width:100%;justify-content:center;">Batal</button>
      </div>
    </div>
  `;

  document.body.appendChild(backdrop);

  const close = () => backdrop.remove();
  backdrop.addEventListener("click", (e) => { if (e.target === backdrop) close(); });
  backdrop.querySelector("#hs-dc-cancel").addEventListener("click", close);
  backdrop.querySelector("#hs-dc-resume").addEventListener("click", () => {
    close();
    window.app.resumeSavedSession(slotKey);
  });
  backdrop.querySelector("#hs-dc-restart").addEventListener("click", () => {
    const sessions = readSavedSessions();
    delete sessions[slotKey];
    writeSavedSessions(sessions);
    close();
    onRestart();
  });
}

function saveAutoProgress() {
  try {
    const slotKey = getSessionSlotKey(APP_STATE);
    const snap = {
      deckId: APP_STATE.deckId,
      passAndPlay: APP_STATE.passAndPlay,
      p1Name: APP_STATE.p1Name,
      p2Name: APP_STATE.p2Name,
      p1Answers: APP_STATE.p1Answers,
      p2Answers: APP_STATE.p2Answers,
      p1Guesses: APP_STATE.p1Guesses,
      p2Guesses: APP_STATE.p2Guesses,
      phase: APP_STATE.phase,
      qIndex: APP_STATE.qIndex,
      empathyIndex: APP_STATE.empathyIndex,
      empathyIds: APP_STATE.empathyIds,
      slotKey,
      updatedAt: Date.now()
    };

    if (hasMeaningfulProgress(snap)) {
      const sessions = readSavedSessions();
      sessions[slotKey] = snap;
      writeSavedSessions(sessions);
      localStorage.setItem(STORAGE_KEY, JSON.stringify(snap));
    }
    updateSavedBannerVisibility(true);
  } catch (e) {}
}

function saveToMasterStore(ev) {
  try {
    if (!ev || !ev.p1Name || !ev.p2Name) return;
    const pairKey = `${ev.p1Name.trim().toLowerCase()}|${ev.p2Name.trim().toLowerCase()}`;
    const store = JSON.parse(localStorage.getItem(MASTER_STORAGE_KEY) || "{}");
    if (!store[pairKey]) {
      store[pairKey] = {
        p1: ev.p1Name.trim(),
        p2: ev.p2Name.trim(),
        p1Answers: {},
        p2Answers: {},
        p1Guesses: {},
        p2Guesses: {},
        decks: {}
      };
    }
    const entry = store[pairKey];
    entry.p1 = ev.p1Name.trim();
    entry.p2 = ev.p2Name.trim();

    Object.entries(APP_STATE.p1Answers || {}).forEach(([k, v]) => {
      if (v !== undefined && v !== null) entry.p1Answers[k] = v;
    });
    Object.entries(APP_STATE.p2Answers || {}).forEach(([k, v]) => {
      if (v !== undefined && v !== null) entry.p2Answers[k] = v;
    });
    Object.entries(APP_STATE.p1Guesses || {}).forEach(([k, v]) => {
      if (v !== undefined && v !== null) entry.p1Guesses[k] = v;
    });
    Object.entries(APP_STATE.p2Guesses || {}).forEach(([k, v]) => {
      if (v !== undefined && v !== null) entry.p2Guesses[k] = v;
    });

    if (!APP_STATE.isMasterView && Number(APP_STATE.deckId) !== 0) {
      const dId = Number(APP_STATE.deckId);
      const deckMeta = DECKS_META.find(d => d.id === dId);
      const prevDeck = entry.decks[dId];
      const history = Array.isArray(prevDeck?.history) ? [...prevDeck.history] : [];
      if (prevDeck && typeof prevDeck.score === "number" && history.length === 0) {
        history.push({ score: prevDeck.score, at: prevDeck.updatedAt || new Date().toISOString() });
      }
      const nowIso = new Date().toISOString();
      const lastPt = history[history.length - 1];
      if (!lastPt || lastPt.score !== ev.overallPct || (Date.now() - new Date(lastPt.at).getTime() > 60000)) {
        history.push({ score: ev.overallPct, at: nowIso });
      }
      entry.decks[dId] = {
        id: dId,
        title: deckMeta ? deckMeta.title : `Babak ${dId}`,
        score: ev.overallPct,
        updatedAt: nowIso,
        history
      };
    }

    localStorage.setItem(MASTER_STORAGE_KEY, JSON.stringify(store));
  } catch (e) {}
}

function getMasterStoreObject() {
  try {
    return JSON.parse(localStorage.getItem(MASTER_STORAGE_KEY) || "{}");
  } catch (e) {
    return {};
  }
}

function encodeMasterBackupToken() {
  const store = getMasterStoreObject();
  const payload = { v: "HSMASTER1", exportedAt: new Date().toISOString(), store };
  return "HSMASTER1:" + encodePayload(payload);
}

function parseMasterBackupInput(rawInput) {
  try {
    const trimmed = String(rawInput || "").trim();
    if (!trimmed) return null;
    if (trimmed.startsWith("HSMASTER1:")) {
      const decoded = decodePayload(trimmed.slice("HSMASTER1:".length));
      if (decoded && decoded.v === "HSMASTER1" && decoded.store && typeof decoded.store === "object") {
        return decoded.store;
      }
      return null;
    }
    const parsed = JSON.parse(trimmed);
    if (parsed && parsed.v === "HSMASTER1" && parsed.store && typeof parsed.store === "object") {
      return parsed.store;
    }
    if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
      const firstVal = Object.values(parsed)[0];
      if (firstVal && (firstVal.p1Answers || firstVal.decks)) {
        return parsed;
      }
    }
    return null;
  } catch (e) {
    return null;
  }
}

function mergeMasterStoresInMemory(baseStore, incomingStore) {
  const merged = JSON.parse(JSON.stringify(baseStore || {}));
  let mergedPairs = 0;

  Object.entries(incomingStore || {}).forEach(([rawKey, inc]) => {
    if (!inc || typeof inc !== "object") return;
    const p1 = (inc.p1 || "Pemain 1").trim();
    const p2 = (inc.p2 || "Pemain 2").trim();
    const normKey = `${p1.toLowerCase()}|${p2.toLowerCase()}`;

    if (!merged[normKey]) {
      merged[normKey] = {
        p1,
        p2,
        p1Answers: {},
        p2Answers: {},
        p1Guesses: {},
        p2Guesses: {},
        decks: {}
      };
    }

    const dst = merged[normKey];
    dst.p1 = p1;
    dst.p2 = p2;
    mergedPairs++;

    // Determine which side has newer deck timestamp per question
    const qDeckMap = {};
    if (typeof QUESTIONS_DB !== "undefined") {
      QUESTIONS_DB.forEach(q => { qDeckMap[q.id] = q.deck; });
    }

    const isIncomingNewerForQ = (qId) => {
      const dId = qDeckMap[Number(qId)];
      if (!dId) return true;
      const dstTime = dst.decks?.[dId]?.updatedAt ? new Date(dst.decks[dId].updatedAt).getTime() : 0;
      const incTime = inc.decks?.[dId]?.updatedAt ? new Date(inc.decks[dId].updatedAt).getTime() : 0;
      return incTime >= dstTime;
    };

    ["p1Answers", "p2Answers", "p1Guesses", "p2Guesses"].forEach(bucket => {
      const srcMap = inc[bucket] || {};
      if (!dst[bucket]) dst[bucket] = {};
      Object.entries(srcMap).forEach(([qId, val]) => {
        if (val === undefined || val === null) return;
        if (dst[bucket][qId] === undefined || dst[bucket][qId] === null || isIncomingNewerForQ(qId)) {
          dst[bucket][qId] = val;
        }
      });
    });

    // Merge deck summaries + longitudinal history
    const allDeckIds = new Set([
      ...Object.keys(dst.decks || {}),
      ...Object.keys(inc.decks || {})
    ]);

    allDeckIds.forEach(dId => {
      const dA = dst.decks?.[dId];
      const dB = inc.decks?.[dId];
      if (!dA && dB) {
        dst.decks[dId] = JSON.parse(JSON.stringify(dB));
        return;
      }
      if (dA && !dB) return;

      const histA = Array.isArray(dA.history) && dA.history.length > 0
        ? dA.history
        : [{ score: dA.score, at: dA.updatedAt || new Date(0).toISOString() }];
      const histB = Array.isArray(dB.history) && dB.history.length > 0
        ? dB.history
        : [{ score: dB.score, at: dB.updatedAt || new Date(0).toISOString() }];

      const combinedHist = [...histA, ...histB]
        .filter(h => h && typeof h.score === "number")
        .sort((a, b) => new Date(a.at).getTime() - new Date(b.at).getTime());

      const dedupHist = [];
      combinedHist.forEach(pt => {
        const last = dedupHist[dedupHist.length - 1];
        if (!last || last.at !== pt.at || last.score !== pt.score) {
          dedupHist.push(pt);
        }
      });

      const latest = dedupHist[dedupHist.length - 1] || { score: dB.score, at: new Date().toISOString() };
      dst.decks[dId] = {
        id: Number(dId),
        title: dB.title || dA.title || `Babak ${dId}`,
        score: latest.score,
        updatedAt: latest.at,
        history: dedupHist
      };
    });
  });

  const latestPair = Object.values(merged).pop();
  const totalQuestions = latestPair
    ? Object.keys(latestPair.p1Answers || {}).filter(k => latestPair.p2Answers?.[k] !== undefined).length
    : 0;
  const totalDecks = latestPair ? Object.keys(latestPair.decks || {}).length : 0;

  return { merged, mergedPairs, totalQuestions, totalDecks };
}

function syncDeckCardDraftBadges(sessions) {
  const grid = document.getElementById("decks-grid");
  if (!grid) return;

  const bestByDeck = {};
  Object.values(sessions || {}).forEach((s) => {
    if (!isUnfinishedDraftWithProgress(s)) return;
    const id = Number(s.deckId);
    if (!bestByDeck[id] || (s.updatedAt || 0) > (bestByDeck[id].updatedAt || 0)) {
      bestByDeck[id] = s;
    }
  });

  grid.querySelectorAll(".deck-card").forEach((card) => {
    const m = (card.getAttribute("onclick") || "").match(/startDeck\((\d+)\)/);
    if (!m) return;
    const deckId = Number(m[1]);
    const draft = bestByDeck[deckId];
    let badge = card.querySelector(".hs-draft-pill");
    const cta = card.querySelector(".deck-cta");

    if (draft) {
      const stats = getDraftProgressSummary(draft);
      if (!badge) {
        badge = document.createElement("span");
        badge.className = "hs-draft-pill";
        badge.style.cssText = "display:inline-flex;align-items:center;gap:4px;margin-top:8px;padding:3px 9px;border-radius:999px;font-size:11.5px;font-weight:700;background:#fff1f2;color:#be123c;border:1px solid #fecdd3;";
        const topWrap = card.firstElementChild;
        if (topWrap && topWrap !== cta) topWrap.appendChild(badge);
        else card.insertBefore(badge, cta || null);
      }
      badge.textContent = `⏳ Belum selesai · ${stats.shortBadge}`;
      if (cta) cta.innerHTML = "Lanjutkan Babak &rarr;";
    } else {
      if (badge) badge.remove();
      if (cta) cta.innerHTML = "Mulai Babak Ini &rarr;";
    }
  });
}

function updateSavedBannerVisibility(skipDeckBadges = false) {
  const banner = document.getElementById("saved-progress-banner");
  const textEl = document.getElementById("saved-progress-text");
  const topClearBtn = document.getElementById("topbar-clear-btn");

  try {
    const sessions = readSavedSessions();
    const { unfinished, displayList } = getSortedSavedSessions(sessions);
    if (!skipDeckBadges) syncDeckCardDraftBadges(sessions);

    if (displayList.length > 0) {
      if (topClearBtn) topClearBtn.classList.remove("hidden");
      if (banner) {
        banner.style.flexDirection = "column";
        banner.style.alignItems = "stretch";
        banner.style.gap = "10px";

        const staticActions = banner.querySelector(":scope > .banner-actions");
        if (staticActions) staticActions.style.display = "none";

        const titleEl = banner.querySelector(".banner-info strong");
        if (titleEl) {
          titleEl.textContent = unfinished.length > 1
            ? `${unfinished.length} progres sesi tersimpan!`
            : "Progres tersimpan ditemukan!";
        }
        if (textEl) {
          textEl.textContent = unfinished.length > 1
            ? "Setiap babak disimpan terpisah — bebas pindah topik tanpa menimpa progres."
            : (unfinished.length === 1
                ? "Kamu bisa lanjutkan sesi ini atau mulai babak lain tanpa menghapus progresnya."
                : "Sesi terakhirmu siap dibuka kembali.");
        }

        let listEl = document.getElementById("saved-progress-list");
        if (!listEl) {
          listEl = document.createElement("div");
          listEl.id = "saved-progress-list";
          listEl.style.cssText = "display:flex;flex-direction:column;gap:8px;width:100%;";
          banner.appendChild(listEl);
        }

        const rowsHtml = displayList.map(({ key, snap }) => {
          const safeKey = key.replace(/[^a-z0-9_]/gi, "");
          const deckMeta = DECKS_META.find((d) => d.id === Number(snap.deckId)) || DECKS_META[0];
          const names = snap.p2Name ? `${snap.p1Name || "P1"} & ${snap.p2Name}` : (snap.p1Name || "Pemain 1");
          const stats = getDraftProgressSummary(snap);
          const modeLabel = snap.passAndPlay ? "Pass & Play" : "2 Perangkat";
          const isReport = snap.phase === "report";
          const timeStr = snap.updatedAt
            ? new Date(snap.updatedAt).toLocaleString("id-ID", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" })
            : "";

          return `
            <div class="hs-saved-session-row" data-slot-key="${safeKey}" data-deck-id="${Number(snap.deckId)}" style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:10px;padding:10px 12px;border-radius:12px;background:rgba(255,255,255,0.92);border:1px solid rgba(225,29,72,0.16);">
              <div style="min-width:190px;flex:1 1 220px;">
                <div style="display:flex;flex-wrap:wrap;align-items:center;gap:6px;">
                  <strong style="font-size:13.5px;color:#0f172a;">${isReport ? "✅" : "⏳"} ${escapeHtml(deckMeta.title)}</strong>
                  <span style="font-size:11px;font-weight:700;padding:2px 7px;border-radius:999px;background:#fdf2f8;color:#be185d;border:1px solid #fbcfe8;">${modeLabel}</span>
                </div>
                <div style="font-size:12px;color:#475569;margin-top:2px;">${escapeHtml(names)} · ${escapeHtml(stats.label)}${timeStr ? " · " + escapeHtml(timeStr) : ""}</div>
              </div>
              <div style="display:flex;align-items:center;gap:6px;flex-shrink:0;">
                <button type="button" class="btn btn-primary btn-sm" onclick="app.resumeSavedSession('${safeKey}')">${isReport ? "Buka Rapor" : "Lanjutkan"}</button>
                <button type="button" class="btn btn-ghost btn-sm btn-danger-ghost" onclick="app.clearSavedSession(false, '${safeKey}')">Hapus</button>
              </div>
            </div>
          `;
        }).join("");

        const clearAllRow = displayList.length > 1
          ? `<div style="display:flex;justify-content:flex-end;"><button type="button" class="btn btn-ghost btn-sm btn-danger-ghost" onclick="app.clearSavedSession(false, '__ALL__')">Hapus Semua Sesi (${displayList.length})</button></div>`
          : "";

        listEl.innerHTML = rowsHtml + clearAllRow;
        banner.classList.remove("hidden");
      }
      return;
    }
  } catch (e) {}

  if (banner) {
    const listEl = document.getElementById("saved-progress-list");
    if (listEl) listEl.innerHTML = "";
    banner.classList.add("hidden");
  }
  if (topClearBtn) topClearBtn.classList.add("hidden");
}

function switchScreen(screenId) {
  document.querySelectorAll(".screen").forEach(s => s.classList.remove("active"));
  const target = document.getElementById(screenId);
  if (target) target.classList.add("active");
  window.scrollTo({ top: 0, behavior: "smooth" });
}

// ---------- Home Rendering ----------
function renderHeroMiniHeart() {
  const container = document.getElementById("hero-mini-heart");
  if (!container) return;
  const pattern = ["c-pink", "c-pink", "c-purple", "c-pink", "c-blue", "c-pink", "c-purple"];
  let idx = 0;
  container.innerHTML = HEART_MASK.flatMap(row =>
    row.map(cell => {
      if (cell === 0) return `<div class="mini-cell empty"></div>`;
      const cls = pattern[idx % pattern.length];
      idx++;
      return `<div class="mini-cell ${cls}"></div>`;
    })
  ).join("");
}

function renderDecksGrid() {
  const grid = document.getElementById("decks-grid");
  if (!grid) return;
  grid.innerHTML = DECKS_META.map(d => {
    const qCount = d.id === 0 ? QUESTIONS_DB.length : QUESTIONS_DB.filter(q => q.deck === d.id).length;
    const isMarathon = d.id === 0;
    return `
      <button type="button" class="deck-card ${isMarathon ? "marathon-card" : ""}" onclick="app.startDeck(${d.id})">
        <div>
          <div class="deck-card-top">
            <div class="deck-icon-box">${d.icon}</div>
            <span class="deck-q-pill">${qCount} Soal</span>
          </div>
          <h3 style="margin-top:12px;">${escapeHtml(d.title)}</h3>
          <p>${escapeHtml(d.subtitle)}</p>
        </div>
        <span class="deck-cta">Mulai Babak Ini &rarr;</span>
      </button>
    `;
  }).join("");
}

function applyIncomingPayload(data) {
  APP_STATE.deckId = Number(data.d ?? 1);
  APP_STATE.p1Name = data.p1 || "Pemain 1";
  APP_STATE.p1Answers = data.a1 || {};
  APP_STATE.isMasterView = false;

  if (data.a2 && Object.keys(data.a2).length > 0) {
    APP_STATE.p2Name = data.p2 || "Pemain 2";
    APP_STATE.p2Answers = data.a2;
    APP_STATE.p2Guesses = data.g2 || {};
    APP_STATE.p1Guesses = data.g1 || {};
    APP_STATE.phase = "report";
    saveAutoProgress();
    renderFullReport();
    switchScreen("screen-report");
    return;
  }

  const deckMeta = DECKS_META.find(d => d.id === APP_STATE.deckId) || DECKS_META[0];
  const deckQs = getDeckQuestions(APP_STATE.deckId);
  const estMins = Math.max(3, Math.round(deckQs.length * 0.16));

  document.getElementById("invite-title").textContent = `${APP_STATE.p1Name} Sudah Selesai Mengisi!`;
  document.getElementById("invite-subtitle").innerHTML =
    `Giliran kamu menjawab <strong>${escapeHtml(deckMeta.title)}</strong> lalu menebak 6 jawaban kuncinya untuk membuka rapor kecocokan.`;
  document.getElementById("invite-q-count").textContent = deckQs.length;
  document.getElementById("invite-est-time").textContent = `±${estMins} Mnt`;
  switchScreen("screen-p2-invite");
}

// ---------- Quiz Engine ----------
function getActiveQuestionContext() {
  const deckQuestions = getDeckQuestions(APP_STATE.deckId);
  if (APP_STATE.phase === "p1_main") {
    return {
      isEmpathy: false,
      actor: "p1",
      actorName: APP_STATE.p1Name || "Pemain 1",
      targetName: APP_STATE.p2Name || "Pasangan",
      list: deckQuestions,
      index: APP_STATE.qIndex,
      store: APP_STATE.p1Answers
    };
  }
  if (APP_STATE.phase === "p2_main") {
    return {
      isEmpathy: false,
      actor: "p2",
      actorName: APP_STATE.p2Name || "Pemain 2",
      targetName: APP_STATE.p1Name || "Pemain 1",
      list: deckQuestions,
      index: APP_STATE.qIndex,
      store: APP_STATE.p2Answers
    };
  }
  if (APP_STATE.phase === "p2_empathy") {
    const list = APP_STATE.empathyIds.map(id => QUESTIONS_DB.find(q => q.id === id)).filter(Boolean);
    return {
      isEmpathy: true,
      actor: "p2",
      actorName: APP_STATE.p2Name || "Pemain 2",
      targetName: APP_STATE.p1Name || "Pemain 1",
      list,
      index: APP_STATE.empathyIndex,
      store: APP_STATE.p2Guesses
    };
  }
  const list = APP_STATE.empathyIds.map(id => QUESTIONS_DB.find(q => q.id === id)).filter(Boolean);
  return {
    isEmpathy: true,
    actor: "p1",
    actorName: APP_STATE.p1Name || "Pemain 1",
    targetName: APP_STATE.p2Name || "Pemain 2",
    list,
    index: APP_STATE.empathyIndex,
    store: APP_STATE.p1Guesses
  };
}

function getTypeDisplayLabel(q, isEmpathy) {
  if (isEmpathy) return "🕵️‍♂️ Persepsi Silang";
  const map = {
    alignment: "Skala Keselarasan",
    trait: "🧬 Profil Psikologis",
    apology: "🕊️ Bahasa Maaf",
    money_script: "💸 Money Script",
    social_battery: "🔋 Baterai Sosial",
    mental_load: "🧠 Mental Load",
    dealbreaker: "🚨 Red Line Veto",
    dilemma: "⚖️ Dilema A vs B",
    ranking: "🏆 Urutan Prioritas",
    slider100: "🎛️ Alokasi 100%"
  };
  return map[q.type] || "Skala Nilai";
}

function renderCurrentQuestion() {
  const ctx = getActiveQuestionContext();
  if (!ctx || !ctx.list || ctx.list.length === 0) return;

  const q = ctx.list[ctx.index];
  const total = ctx.list.length;
  const pct = Math.round(((ctx.index + 1) / total) * 100);
  const deckMeta = DECKS_META.find(d => d.id === APP_STATE.deckId) || DECKS_META[0];

  const playerBadge = document.getElementById("quiz-player-badge");
  const deckTitleEl = document.getElementById("quiz-deck-title");
  const pctEl = document.getElementById("quiz-pct-label");
  const counterEl = document.getElementById("quiz-counter");
  const fillEl = document.getElementById("quiz-progress-fill");
  const catEl = document.getElementById("q-category-badge");
  const typeEl = document.getElementById("q-type-badge");
  const bannerEl = document.getElementById("q-special-banner");
  const textEl = document.getElementById("q-text");
  const optionsBox = document.getElementById("q-options-container");
  const hintEl = document.getElementById("autosave-hint");

  playerBadge.textContent = ctx.isEmpathy
    ? `🕵️‍♂️ ${ctx.actorName} (Tebak ${ctx.targetName})`
    : `👤 ${ctx.actorName}`;
  playerBadge.className = `player-badge ${ctx.isEmpathy ? "empathy" : (ctx.actor === "p2" ? "p2" : "")}`;

  deckTitleEl.textContent = ctx.isEmpathy ? "Babak Bonus Persepsi Silang" : deckMeta.title;
  pctEl.textContent = `${pct}%`;
  counterEl.textContent = `${ctx.index + 1} / ${total}`;
  fillEl.style.width = `${pct}%`;

  catEl.textContent = `${q.category} (#${q.id})`;
  typeEl.textContent = getTypeDisplayLabel(q, ctx.isEmpathy);

  bannerEl.classList.add("hidden");
  bannerEl.className = "q-special-banner hidden";

  if (ctx.isEmpathy) {
    bannerEl.classList.remove("hidden");
    bannerEl.innerHTML = `🕵️‍♂️ <strong>Mode Tebak Pikiran:</strong> Menurutmu, tadi <strong>${escapeHtml(ctx.targetName)}</strong> memilih jawaban apa untuk pernyataan ini?`;
  } else if (q.type === "dealbreaker") {
    bannerEl.classList.remove("hidden");
    bannerEl.classList.add("dealbreaker");
    bannerEl.innerHTML = `🚨 <strong>Audit Red Lines (Veto Skor):</strong> Tentukan sikapmu, lalu tandai apakah isu ini <strong>MUTLAK (Harga Mati)</strong> atau <strong>Bisa Kompromi</strong>.`;
  } else if (q.type === "mental_load") {
    bannerEl.classList.remove("hidden");
    bannerEl.classList.add("mentalload");
    bannerEl.innerHTML = `🧠 <strong>Audit Mental Load:</strong> Pilih siapa yang menjadi penanggung jawab utama perencanaan &amp; eksekusi tugas ini.`;
  }

  textEl.textContent = q.question;
  const currentVal = ctx.store[q.id];

  if (q.type === "dilemma") {
    hintEl.textContent = "✨ Tersimpan otomatis · Shortcut: 1 / A atau 2 / B";
    optionsBox.innerHTML = `
      <button type="button" class="opt-btn ${currentVal === "A" ? "selected" : ""}" data-val="A">
        <span><strong>Opsi A:</strong> ${escapeHtml(q.optionA)}</span>
        <span class="opt-key">A</span>
      </button>
      <button type="button" class="opt-btn ${currentVal === "B" ? "selected" : ""}" data-val="B">
        <span><strong>Opsi B:</strong> ${escapeHtml(q.optionB)}</span>
        <span class="opt-key">B</span>
      </button>
    `;
    optionsBox.querySelectorAll(".opt-btn").forEach(btn => {
      btn.addEventListener("click", () => selectSingleAnswer(btn.dataset.val, true));
    });
  } else if (q.type === "mental_load") {
    hintEl.textContent = "✨ Tersimpan otomatis · Shortcut: 1 (Aku), 2 (Bagi Rata), 3 (Pasangan)";
    const opts = [
      { val: "A", label: `🙋‍♂️ Pegang Penuh ${ctx.isEmpathy ? ctx.targetName : "Aku"}`, key: "1" },
      { val: "B", label: "🤝 Bagi Rata / Gantian Bersama", key: "2" },
      { val: "C", label: `💑 Pegang Penuh ${ctx.isEmpathy ? ctx.actorName : "Pasangan"}`, key: "3" }
    ];
    optionsBox.innerHTML = opts.map(o => `
      <button type="button" class="opt-btn ${currentVal === o.val ? "selected" : ""}" data-val="${o.val}">
        <span>${escapeHtml(o.label)}</span>
        <span class="opt-key">${o.key}</span>
      </button>
    `).join("");
    optionsBox.querySelectorAll(".opt-btn").forEach(btn => {
      btn.addEventListener("click", () => selectSingleAnswer(btn.dataset.val, true));
    });
  } else if (q.type === "dealbreaker") {
    hintEl.textContent = "✨ Pilih sikap + tingkat ketegasan sebelum melanjutkan";
    const savedObj = (currentVal && typeof currentVal === "object") ? currentVal : { att: null, weight: null };
    const attOpts = [
      { val: "2", label: "💖 Setuju / Wajib Diterapkan" },
      { val: "1", label: "🤔 Kondisional / Tergantung Situasi" },
      { val: "0", label: "🙅‍♂️ Tidak Setuju / Anti" }
    ];
    optionsBox.innerHTML = `
      <div class="db-step-label">Langkah 1 — ${ctx.isEmpathy ? `Tebakan Sikap ${escapeHtml(ctx.targetName)}` : "Sikapmu Terhadap Pernyataan Ini"}:</div>
      <div class="options-stack" style="margin-bottom:10px;">
        ${attOpts.map(o => `
          <button type="button" class="opt-btn db-att-btn ${savedObj.att === o.val ? "selected" : ""}" data-att="${o.val}">
            <span>${o.label}</span>
          </button>
        `).join("")}
      </div>
      <div class="db-step-label">Langkah 2 — ${ctx.isEmpathy ? "Tebakan Bobot Ketegasannya" : "Seberapa Mutlak Batasan Ini Buatmu"}:</div>
      <div class="db-weight-grid">
        <button type="button" class="weight-btn ${savedObj.weight === "M" ? "selected-mutlak" : ""}" data-weight="M">
          <strong>🚨 MUTLAK (Harga Mati)</strong>
          <span>Batas merah non-negotiable. Benturan langsung memicu Veto Alert.</span>
        </button>
        <button type="button" class="weight-btn ${savedObj.weight === "K" ? "selected-kompromi" : ""}" data-weight="K">
          <strong>🤝 Bisa Kompromi</strong>
          <span>Preferensi kuat, tapi masih terbuka untuk diskusi jalan tengah.</span>
        </button>
      </div>
      <button type="button" id="db-confirm-btn" class="btn btn-primary" style="width:100%;" ${savedObj.att && savedObj.weight ? "" : "disabled"}>
        Simpan &amp; Lanjut &rarr;
      </button>
    `;

    optionsBox.querySelectorAll(".db-att-btn").forEach(btn => {
      btn.addEventListener("click", () => {
        playTone(540, 0.05);
        const prev = (ctx.store[q.id] && typeof ctx.store[q.id] === "object") ? ctx.store[q.id] : { att: null, weight: "K" };
        ctx.store[q.id] = { att: btn.dataset.att, weight: prev.weight || "K" };
        saveAutoProgress();
        renderCurrentQuestion();
      });
    });

    optionsBox.querySelectorAll(".weight-btn").forEach(btn => {
      btn.addEventListener("click", () => {
        playTone(620, 0.05);
        const prev = (ctx.store[q.id] && typeof ctx.store[q.id] === "object") ? ctx.store[q.id] : { att: null, weight: null };
        ctx.store[q.id] = { att: prev.att, weight: btn.dataset.weight };
        saveAutoProgress();
        renderCurrentQuestion();
      });
    });

    const confirmBtn = document.getElementById("db-confirm-btn");
    if (confirmBtn) {
      confirmBtn.addEventListener("click", () => {
        if (ctx.store[q.id] && ctx.store[q.id].att && ctx.store[q.id].weight) {
          advanceQuestion();
        }
      });
    }
  } else if (q.type === "ranking") {
    hintEl.textContent = "✨ Gunakan ▲ / ▼ untuk mengurutkan prioritas #1 (Teratas) ke bawah";
    const orderIds = Array.isArray(currentVal) && currentVal.length === q.items.length
      ? [...currentVal]
      : q.items.map(it => it.id);
    ctx.store[q.id] = orderIds;

    optionsBox.innerHTML = `
      <div class="ranking-list">
        ${orderIds.map((itemId, idx) => {
          const itemObj = q.items.find(it => it.id === itemId);
          return `
            <div class="rank-item ${idx < 3 ? "top3" : ""}">
              <div class="rank-badge">#${idx + 1}</div>
              <div class="rank-body">
                <strong>${escapeHtml(itemObj.label)}</strong>
                <span>${escapeHtml(itemObj.desc)}</span>
              </div>
              <div class="rank-controls">
                <button type="button" class="rank-move-btn" data-idx="${idx}" data-dir="-1" ${idx === 0 ? "disabled" : ""}>▲</button>
                <button type="button" class="rank-move-btn" data-idx="${idx}" data-dir="1" ${idx === orderIds.length - 1 ? "disabled" : ""}>▼</button>
              </div>
            </div>
          `;
        }).join("")}
      </div>
      <button type="button" id="ranking-confirm-btn" class="btn btn-primary" style="width:100%;">
        ✅ Kunci Urutan Prioritas &amp; Lanjut &rarr;
      </button>
    `;

    optionsBox.querySelectorAll(".rank-move-btn").forEach(btn => {
      btn.addEventListener("click", () => {
        const idx = Number(btn.dataset.idx);
        const dir = Number(btn.dataset.dir);
        const target = idx + dir;
        if (target < 0 || target >= orderIds.length) return;
        const copy = [...orderIds];
        [copy[idx], copy[target]] = [copy[target], copy[idx]];
        ctx.store[q.id] = copy;
        playTone(600, 0.04);
        saveAutoProgress();
        renderCurrentQuestion();
      });
    });

    document.getElementById("ranking-confirm-btn").addEventListener("click", () => {
      playTone(680, 0.06);
      saveAutoProgress();
      advanceQuestion();
    });
  } else if (q.type === "slider100") {
    hintEl.textContent = "✨ Pastikan total seluruh pos alokasi berjumlah pas 100%";
    const vals = Array.isArray(currentVal) && currentVal.length === q.buckets.length
      ? [...currentVal]
      : q.buckets.map(b => b.default);
    ctx.store[q.id] = vals;

    const sum = vals.reduce((a, b) => a + b, 0);
    const diff = 100 - sum;
    const isValid = sum === 100;

    optionsBox.innerHTML = `
      <div class="slider100-header">
        <span class="total-pill ${isValid ? "valid" : "invalid"}">
          ${isValid ? "✅ Total Pas: 100%" : (diff > 0 ? `⚠️ Kurang ${diff}% (Total: ${sum}%)` : `🚨 Kelebihan ${Math.abs(diff)}% (Total: ${sum}%)`)}
        </span>
        <button type="button" id="slider100-balance-btn" class="btn btn-secondary btn-sm">
          ⚖️ Seimbangkan ke 100%
        </button>
      </div>
      <div>
        ${q.buckets.map((b, idx) => `
          <div class="slider-row">
            <div class="slider-row-top">
              <span style="display:flex;align-items:center;gap:8px;">
                <i style="display:inline-block;width:11px;height:11px;border-radius:3px;background:${b.color};"></i>
                ${escapeHtml(b.label)}
              </span>
              <span class="slider-val-tag" style="color:${b.color};">${vals[idx]}%</span>
            </div>
            <div class="slider-controls">
              <button type="button" class="step-btn" data-idx="${idx}" data-delta="-5">-5</button>
              <input type="range" min="0" max="100" step="5" value="${vals[idx]}" data-idx="${idx}" />
              <button type="button" class="step-btn" data-idx="${idx}" data-delta="5">+5</button>
            </div>
          </div>
        `).join("")}
      </div>
      <button type="button" id="slider100-confirm-btn" class="btn btn-primary" style="width:100%;margin-top:8px;" ${isValid ? "" : "disabled"}>
        ✅ Kunci Alokasi 100% &amp; Lanjut &rarr;
      </button>
    `;

    optionsBox.querySelectorAll('input[type="range"]').forEach(inp => {
      inp.addEventListener("input", () => {
        const idx = Number(inp.dataset.idx);
        vals[idx] = Number(inp.value);
        ctx.store[q.id] = vals;
        saveAutoProgress();
        renderCurrentQuestion();
      });
    });

    optionsBox.querySelectorAll(".step-btn").forEach(btn => {
      btn.addEventListener("click", () => {
        const idx = Number(btn.dataset.idx);
        const delta = Number(btn.dataset.delta);
        vals[idx] = Math.max(0, Math.min(100, vals[idx] + delta));
        ctx.store[q.id] = vals;
        playTone(560, 0.04);
        saveAutoProgress();
        renderCurrentQuestion();
      });
    });

    document.getElementById("slider100-balance-btn").addEventListener("click", () => {
      let currentSum = vals.reduce((a, b) => a + b, 0);
      let rem = 100 - currentSum;
      let i = 0;
      while (rem !== 0 && i < 120) {
        const slot = i % vals.length;
        if (rem > 0 && vals[slot] <= 95) {
          const add = Math.min(5, rem);
          vals[slot] += add;
          rem -= add;
        } else if (rem < 0 && vals[slot] >= 5) {
          const sub = Math.min(5, Math.abs(rem));
          vals[slot] -= sub;
          rem += sub;
        }
        i++;
      }
      ctx.store[q.id] = vals;
      playTone(640, 0.06);
      saveAutoProgress();
      renderCurrentQuestion();
    });

    document.getElementById("slider100-confirm-btn").addEventListener("click", () => {
      if (vals.reduce((a, b) => a + b, 0) === 100) {
        playTone(700, 0.06);
        advanceQuestion();
      }
    });
  } else {
    hintEl.textContent = "✨ Tersimpan otomatis · Shortcut: 1 (Setuju), 2 (Ragu), 3 (Tidak Setuju)";
    const opts = [
      { val: "2", label: "💖 Setuju / Sejalan Banget", key: "1" },
      { val: "1", label: "🤔 Belum Memutuskan / Ragu", key: "2" },
      { val: "0", label: "🙅‍♂️ Tidak Setuju / Kurang Pas", key: "3" }
    ];
    optionsBox.innerHTML = opts.map(o => `
      <button type="button" class="opt-btn ${currentVal === o.val ? "selected" : ""}" data-val="${o.val}">
        <span>${o.label}</span>
        <span class="opt-key">${o.key}</span>
      </button>
    `).join("");
    optionsBox.querySelectorAll(".opt-btn").forEach(btn => {
      btn.addEventListener("click", () => selectSingleAnswer(btn.dataset.val, true));
    });
  }

  const prevBtn = document.getElementById("btn-prev-q");
  const nextBtn = document.getElementById("btn-next-q");
  prevBtn.disabled = ctx.index === 0;
  nextBtn.textContent = ctx.store[q.id] !== undefined && ctx.store[q.id] !== null
    ? "Berikutnya →"
    : "Lewati Soal →";
}

function selectSingleAnswer(val, autoAdvance = true) {
  const ctx = getActiveQuestionContext();
  const q = ctx.list[ctx.index];
  ctx.store[q.id] = val;
  playTone(val === "2" || val === "A" ? 640 : 520, 0.05);
  saveAutoProgress();
  renderCurrentQuestion();
  if (autoAdvance) {
    setTimeout(() => advanceQuestion(), 210);
  }
}

function advanceQuestion() {
  const ctx = getActiveQuestionContext();
  if (ctx.index < ctx.list.length - 1) {
    if (ctx.isEmpathy) APP_STATE.empathyIndex++;
    else APP_STATE.qIndex++;
    saveAutoProgress();
    renderCurrentQuestion();
    return;
  }

  if (APP_STATE.phase === "p1_main") {
    if (APP_STATE.passAndPlay) {
      openHandoffModal("p2_main");
    } else {
      APP_STATE.phase = "share";
      saveAutoProgress();
      openShareScreen();
    }
  } else if (APP_STATE.phase === "p2_main") {
    if (APP_STATE.empathyIds.length === 0) {
      APP_STATE.empathyIds = pickEmpathyQuestions(getDeckQuestions(APP_STATE.deckId));
    }
    APP_STATE.phase = "p2_empathy";
    APP_STATE.empathyIndex = 0;
    saveAutoProgress();
    showToast(`🕵️‍♂️ Babak Bonus: ${APP_STATE.p2Name}, tebak 6 jawaban ${APP_STATE.p1Name}!`);
    renderCurrentQuestion();
  } else if (APP_STATE.phase === "p2_empathy") {
    if (APP_STATE.passAndPlay) {
      openHandoffModal("p1_empathy");
    } else {
      APP_STATE.phase = "report";
      saveAutoProgress();
      renderFullReport();
      switchScreen("screen-report");
    }
  } else if (APP_STATE.phase === "p1_empathy") {
    APP_STATE.phase = "report";
    saveAutoProgress();
    renderFullReport();
    switchScreen("screen-report");
  }
}

function openHandoffModal(mode) {
  APP_STATE.handoffMode = mode;
  const modal = document.getElementById("handoff-modal");
  const emojiEl = document.getElementById("handoff-emoji");
  const badgeEl = document.getElementById("handoff-badge");
  const titleEl = document.getElementById("handoff-title");
  const descEl = document.getElementById("handoff-desc");
  const nameGroup = document.getElementById("handoff-name-group");
  const confirmBtn = document.getElementById("handoff-confirm-btn");

  if (mode === "p2_main") {
    emojiEl.textContent = "🙈💌";
    badgeEl.textContent = "Giliran Pemain 1 Selesai!";
    titleEl.textContent = "Sekarang Giliran Pasanganmu";
    descEl.innerHTML = `Jawaban <strong>${escapeHtml(APP_STATE.p1Name)}</strong> sudah dikunci aman. Serahkan perangkat ini ke pasanganmu tanpa ngintip jawaban sebelumnya ya!`;
    nameGroup.classList.remove("hidden");
    confirmBtn.textContent = "Mulai Giliran Pemain 2 →";
  } else {
    emojiEl.textContent = "🕵️‍♂️🔄";
    badgeEl.textContent = `Giliran ${APP_STATE.p2Name} Selesai!`;
    titleEl.textContent = `Kembalikan ke ${APP_STATE.p1Name}`;
    descEl.innerHTML = `Sekarang giliran <strong>${escapeHtml(APP_STATE.p1Name)}</strong> menebak 6 jawaban kunci <strong>${escapeHtml(APP_STATE.p2Name)}</strong>!`;
    nameGroup.classList.add("hidden");
    confirmBtn.textContent = `Mulai Tebakan ${APP_STATE.p1Name} →`;
  }

  modal.classList.remove("hidden");
}

function openShareScreen() {
  const url = buildSessionUrl(false);
  const code = url.split("?s=")[1] || url;
  const deckMeta = DECKS_META.find(d => d.id === APP_STATE.deckId) || DECKS_META[0];

  document.getElementById("share-p1-name").textContent = APP_STATE.p1Name;
  document.getElementById("share-url-input").value = url;
  document.getElementById("share-raw-code").value = code;

  const waText = encodeURIComponent(
    `Halo sayang 💖 Aku baru aja kelar jawab tes kecocokan "${deckMeta.title}" di HeartSync.\n\nGiliran kamu jawab & tebak jawabanku lewat link ini ya:\n${url}`
  );
  document.getElementById("btn-whatsapp-share").href = `https://wa.me/?text=${waText}`;
  switchScreen("screen-share");
}

// ---------- Psychometric Evaluation Engine ----------
function normalizeAttitude(val) {
  if (val && typeof val === "object") return String(val.att ?? "1");
  return String(val ?? "1");
}

function formatReadableAnswer(q, val, selfName, partnerName) {
  if (val === undefined || val === null) return "⏭️ Dilewati";
  if (q.type === "dilemma") {
    return val === "A" ? `Opsi A: ${q.optionA}` : `Opsi B: ${q.optionB}`;
  }
  if (q.type === "mental_load") {
    if (val === "A") return `🙋‍♂️ Pegang Penuh ${selfName}`;
    if (val === "C") return `💑 Pegang Penuh ${partnerName}`;
    return "🤝 Bagi Rata";
  }
  if (q.type === "dealbreaker") {
    const obj = typeof val === "object" ? val : { att: String(val), weight: "K" };
    const attStr = obj.att === "2" ? "Setuju/Wajib" : (obj.att === "1" ? "Kondisional" : "Tidak Setuju");
    const wStr = obj.weight === "M" ? "🚨 MUTLAK" : "🤝 Kompromi";
    return `${attStr} (${wStr})`;
  }
  if (q.type === "ranking") {
    const arr = Array.isArray(val) ? val : [];
    return arr.slice(0, 3).map((id, i) => {
      const it = q.items.find(x => x.id === id);
      return `#${i + 1} ${it ? it.label : id}`;
    }).join(", ");
  }
  if (q.type === "slider100") {
    const arr = Array.isArray(val) ? val : [];
    return q.buckets.map((b, i) => `${b.label.split(" ")[0]}: ${arr[i] ?? 0}%`).join(" · ");
  }
  const s = String(val);
  if (s === "2") return "💖 Setuju Banget";
  if (s === "1") return "🤔 Ragu / Netral";
  return "🙅‍♂️ Tidak Setuju";
}

function evaluateCoupleSession() {
  const deckQuestions = getDeckQuestions(APP_STATE.deckId);
  const p1Name = APP_STATE.p1Name || "Pemain 1";
  const p2Name = APP_STATE.p2Name || "Pemain 2";

  let totalScorePoints = 0;
  let scoredCount = 0;
  let countPink = 0;
  let countPurple = 0;
  let countBlue = 0;
  let countRed = 0;

  const evaluatedItems = [];
  const categoryStats = {};
  const traitsList = [];
  const dilemmaList = [];
  const redLineClashes = [];
  const redLineWarnings = [];
  const mentalLoadItems = [];
  const apologyScores = {
    p1: { "Pengakuan Salah Tanpa Alasan": 0, "Validasi Luka Emosi": 0, "Tindakan Nyata Menebus": 0, "Komitmen Tidak Mengulangi": 0, "Ruang Tenang Sebelum Memaafkan": 0 },
    p2: { "Pengakuan Salah Tanpa Alasan": 0, "Validasi Luka Emosi": 0, "Tindakan Nyata Menebus": 0, "Komitmen Tidak Mengulangi": 0, "Ruang Tenang Sebelum Memaafkan": 0 }
  };
  const moneyTraits = [];
  const socialTraits = [];
  const rankingResults = [];
  const sliderResults = [];

  deckQuestions.forEach(q => {
    const a1 = APP_STATE.p1Answers[q.id];
    const a2 = APP_STATE.p2Answers[q.id];
    const isSkipped = (a1 === undefined || a1 === null) || (a2 === undefined || a2 === null);

    if (!categoryStats[q.category]) {
      categoryStats[q.category] = { sum: 0, count: 0 };
    }

    const p1Readable = formatReadableAnswer(q, a1, p1Name, p2Name);
    const p2Readable = formatReadableAnswer(q, a2, p2Name, p1Name);

    if (isSkipped) {
      evaluatedItems.push({
        q,
        score: null,
        status: "skipped",
        p1Text: p1Readable,
        p2Text: p2Readable
      });
      return;
    }

    let itemScore = 100;
    let status = "aligned";

    if (q.type === "dealbreaker") {
      const o1 = (a1 && typeof a1 === "object") ? a1 : { att: "1", weight: "K" };
      const o2 = (a2 && typeof a2 === "object") ? a2 : { att: "1", weight: "K" };
      const diff = Math.abs(Number(o1.att) - Number(o2.att));
      const hasMutlak = o1.weight === "M" || o2.weight === "M";

      if (diff === 2 && hasMutlak) {
        itemScore = 0;
        status = "redline";
        redLineClashes.push({
          q,
          p1Text: p1Readable,
          p2Text: p2Readable,
          whoMutlak: o1.weight === "M" && o2.weight === "M"
            ? `${p1Name} & ${p2Name} (Keduanya Mutlak)`
            : (o1.weight === "M" ? `${p1Name} (Mutlak)` : `${p2Name} (Mutlak)`)
        });
      } else if (diff === 2 || (diff === 1 && hasMutlak)) {
        itemScore = 35;
        status = "clash";
        redLineWarnings.push({ q, p1Text: p1Readable, p2Text: p2Readable });
      } else if (diff === 1) {
        itemScore = 65;
        status = "compromise";
      } else {
        itemScore = 100;
        status = "aligned";
      }
    } else if (q.type === "mental_load") {
      const v1 = a1;
      const v2 = a2;
      let outcome = "aligned";
      let ownerSummary = "Bagi Rata";

      if (v1 === "A" && v2 === "C") {
        outcome = "aligned";
        ownerSummary = `Dipegang ${p1Name}`;
        itemScore = 100;
        status = "aligned";
      } else if (v1 === "C" && v2 === "A") {
        outcome = "aligned";
        ownerSummary = `Dipegang ${p2Name}`;
        itemScore = 100;
        status = "aligned";
      } else if (v1 === "B" && v2 === "B") {
        outcome = "aligned";
        ownerSummary = "Bagi Rata / Bersama";
        itemScore = 100;
        status = "aligned";
      } else if (v1 === "C" && v2 === "C") {
        outcome = "unclaimed";
        ownerSummary = "⚠️ Tak Bertuan (Saling Lempar)";
        itemScore = 15;
        status = "clash";
      } else if (v1 === "A" && v2 === "A") {
        outcome = "overlap";
        ownerSummary = "⚡ Bentrok Kontrol";
        itemScore = 55;
        status = "compromise";
      } else {
        outcome = "sync";
        ownerSummary = "Perlu Sinkronisasi Peran";
        itemScore = 70;
        status = "compromise";
      }

      mentalLoadItems.push({ q, v1, v2, outcome, ownerSummary, p1Text: p1Readable, p2Text: p2Readable });
    } else if (q.type === "dilemma") {
      if (a1 === a2) {
        itemScore = 100;
        status = "aligned";
      } else {
        itemScore = 25;
        status = "clash";
      }
      dilemmaList.push({ q, v1: a1, v2: a2, p1Text: p1Readable, p2Text: p2Readable, same: a1 === a2 });
    } else if (q.type === "ranking") {
      const r1 = Array.isArray(a1) ? a1 : q.items.map(i => i.id);
      const r2 = Array.isArray(a2) ? a2 : q.items.map(i => i.id);
      const n = q.items.length;
      let dSq = 0;
      r1.forEach((id, idx1) => {
        const idx2 = r2.indexOf(id);
        const diff = idx1 - (idx2 >= 0 ? idx2 : idx1);
        dSq += diff * diff;
      });
      const maxD = (n * (n * n - 1)) / 3;
      const rho = maxD > 0 ? Math.max(0, 1 - dSq / maxD) : 1;
      itemScore = Math.round(rho * 100);
      status = itemScore >= 75 ? "aligned" : (itemScore >= 45 ? "compromise" : "clash");
      rankingResults.push({ q, r1, r2, simPct: itemScore });
    } else if (q.type === "slider100") {
      const s1 = Array.isArray(a1) ? a1 : q.buckets.map(b => b.default);
      const s2 = Array.isArray(a2) ? a2 : q.buckets.map(b => b.default);
      let totalAbsDiff = 0;
      const bigGaps = [];
      q.buckets.forEach((b, idx) => {
        const gap = Math.abs((s1[idx] || 0) - (s2[idx] || 0));
        totalAbsDiff += gap;
        if (gap >= 15) {
          bigGaps.push({ label: b.label, p1: s1[idx], p2: s2[idx], gap });
        }
      });
      itemScore = Math.max(0, Math.round(100 - totalAbsDiff / 2));
      status = itemScore >= 75 ? "aligned" : (itemScore >= 50 ? "compromise" : "clash");
      sliderResults.push({ q, s1, s2, simPct: itemScore, bigGaps });
    } else {
      const v1 = Number(a1);
      const v2 = Number(a2);
      const diff = Math.abs(v1 - v2);

      if (q.type === "apology" && q.apologyStyle) {
        apologyScores.p1[q.apologyStyle] = v1;
        apologyScores.p2[q.apologyStyle] = v2;
      }
      if (q.type === "trait" && q.traitLabel) {
        traitsList.push({ label: q.traitLabel, p1: v1, p2: v2, q });
      }
      if (q.type === "money_script" && q.moneyTrait) {
        moneyTraits.push({ label: q.moneyTrait, p1: v1, p2: v2, q });
      }
      if (q.type === "social_battery" && q.socialTrait) {
        socialTraits.push({ label: q.socialTrait, p1: v1, p2: v2, q });
      }

      if (q.type === "trait") {
        itemScore = diff === 0 ? 100 : (diff === 1 ? 80 : 65);
        status = diff === 0 ? "aligned" : "compromise";
      } else {
        itemScore = diff === 0 ? 100 : (diff === 1 ? 50 : 0);
        status = diff === 0 ? "aligned" : (diff === 1 ? "compromise" : "clash");
      }
    }

    scoredCount++;
    totalScorePoints += itemScore;
    categoryStats[q.category].sum += itemScore;
    categoryStats[q.category].count++;

    if (status === "aligned") countPink++;
    else if (status === "compromise") countPurple++;
    else if (status === "redline") countRed++;
    else countBlue++;

    evaluatedItems.push({
      q,
      score: itemScore,
      status,
      p1Text: p1Readable,
      p2Text: p2Readable
    });
  });

  const overallPct = scoredCount > 0 ? Math.round(totalScorePoints / scoredCount) : 0;
  const empathyEval = evaluateEmpathyRounds(p1Name, p2Name);

  return {
    p1Name,
    p2Name,
    overallPct,
    scoredCount,
    countPink,
    countPurple,
    countBlue,
    countRed,
    evaluatedItems,
    categoryStats,
    traitsList,
    dilemmaList,
    redLineClashes,
    redLineWarnings,
    mentalLoadItems,
    apologyScores,
    moneyTraits,
    socialTraits,
    rankingResults,
    sliderResults,
    empathyEval
  };
}

function evaluateEmpathyRounds(p1Name, p2Name) {
  const buildRound = (guesserRole, guesserName, targetName, guessesObj, targetAnswersObj, guesserAnswersObj) => {
    const ids = Object.keys(guessesObj || {}).filter(k => guessesObj[k] !== null && guessesObj[k] !== undefined).map(Number);
    if (ids.length === 0) return null;

    let correct = 0;
    const quadrants = { trueAlign: 0, illusion: 0, awareCompromise: 0, blindspot: 0 };
    const items = [];

    ids.forEach(id => {
      const q = QUESTIONS_DB.find(item => item.id === id);
      if (!q) return;

      const rawGuess = guessesObj[id];
      const rawTarget = targetAnswersObj[id];
      const rawGuesser = guesserAnswersObj[id];
      if (rawTarget === undefined || rawTarget === null) return;

      const guessAtt = normalizeAttitude(rawGuess);
      const actualTargetAtt = normalizeAttitude(rawTarget);
      const actualGuesserAtt = normalizeAttitude(rawGuesser);

      const isGuessRight = guessAtt === actualTargetAtt;

      let isActualSame = actualGuesserAtt === actualTargetAtt;
      if (q.type === "mental_load") {
        isActualSame =
          (actualTargetAtt === "A" && actualGuesserAtt === "C") ||
          (actualTargetAtt === "C" && actualGuesserAtt === "A") ||
          (actualTargetAtt === "B" && actualGuesserAtt === "B");
      }

      if (isGuessRight) correct++;
      if (isActualSame && isGuessRight) quadrants.trueAlign++;
      else if (isActualSame && !isGuessRight) quadrants.illusion++;
      else if (!isActualSame && isGuessRight) quadrants.awareCompromise++;
      else quadrants.blindspot++;

      items.push({
        q,
        isGuessRight,
        isActualSame,
        actualText: formatReadableAnswer(q, rawTarget, targetName, guesserName),
        guessText: formatReadableAnswer(q, rawGuess, targetName, guesserName)
      });
    });

    if (items.length === 0) return null;
    return {
      guesserRole,
      guesserName,
      targetName,
      accuracyPct: Math.round((correct / items.length) * 100),
      correct,
      total: items.length,
      quadrants,
      items
    };
  };

  return {
    p2OnP1: buildRound("p2", p2Name, p1Name, APP_STATE.p2Guesses, APP_STATE.p1Answers, APP_STATE.p2Answers),
    p1OnP2: buildRound("p1", p1Name, p2Name, APP_STATE.p1Guesses, APP_STATE.p2Answers, APP_STATE.p1Answers)
  };
}

// ---------- Full Report Renderers ----------
function renderFullReport() {
  const ev = evaluateCoupleSession();
  APP_STATE.lastEval = ev;

  if (!APP_STATE.isMasterView) {
    syncReportUrlToBrowser();
  }
  saveToMasterStore(ev);

  const deckMeta = DECKS_META.find(d => d.id === APP_STATE.deckId) || DECKS_META[0];
  const todayStr = new Date().toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" });

  document.getElementById("report-deck-badge").textContent = APP_STATE.isMasterView
    ? `Rapor Gabungan Lintas Babak (${ev.scoredCount} / ${QUESTIONS_DB.length} Soal Terjawab)`
    : deckMeta.title;
  document.getElementById("report-date-label").textContent = todayStr;
  document.getElementById("rep-p1").textContent = ev.p1Name;
  document.getElementById("rep-p2").textContent = ev.p2Name;
  document.getElementById("rep-p1-sub").textContent = ev.p1Name;
  document.getElementById("rep-p2-sub").textContent = ev.p2Name;

  document.getElementById("count-pink").textContent = ev.countPink;
  document.getElementById("count-purple").textContent = ev.countPurple;
  document.getElementById("count-blue").textContent = ev.countBlue;

  const redWrap = document.getElementById("count-red-wrap");
  if (ev.countRed > 0) {
    redWrap.classList.remove("hidden");
    document.getElementById("count-red").textContent = ev.countRed;
  } else {
    redWrap.classList.add("hidden");
  }

  const p1EmpBtn = document.getElementById("p1-empathy-btn");
  if (!ev.empathyEval.p1OnP2) {
    p1EmpBtn.classList.remove("hidden");
    p1EmpBtn.textContent = `🕵️‍♂️ Giliran ${ev.p1Name} Tebak ${ev.p2Name}`;
  } else {
    p1EmpBtn.classList.add("hidden");
  }

  let tierTitle = "Fondasi Nilai Sangat Selaras & Matang";
  let tierDesc = "Kalian punya frekuensi yang sangat kuat dalam memandang komitmen, komunikasi, dan masa depan rumah tangga.";
  if (ev.redLineClashes.length > 0) {
    tierTitle = "Terdeteksi Benturan Red Line Mutlak!";
    tierDesc = "Secara umum banyak hal selaras, tetapi ada prinsip harga mati yang bertabrakan langsung dan wajib diselesaikan sebelum melangkah lebih jauh.";
  } else if (ev.overallPct < 55) {
    tierTitle = "Banyak Perbedaan Prinsip Fundamental";
    tierDesc = "Kalian punya cara pandang yang sangat kontras di banyak aspek. Butuh sesi deep talk jujur untuk menilai ruang kompromi.";
  } else if (ev.overallPct < 75) {
    tierTitle = "Cukup Selaras dengan Beberapa Zona Kompromi";
    tierDesc = "Pondasi dasar kalian cukup baik, namun ada sejumlah perbedaan ekspektasi sehari-hari yang perlu disepakati aturannya sejak awal.";
  }
  document.getElementById("rep-tier-title").textContent = tierTitle;
  document.getElementById("rep-tier-desc").textContent = tierDesc;

  renderScoreGauge(ev.overallPct, ev.redLineClashes.length > 0);
  renderRedLinesBanner(ev);
  renderHighlights(ev);
  renderHeartMosaic(ev);
  renderRadarChart(ev);
  renderEmpathySection(ev);
  renderLanguagesSection(ev);
  renderMentalLoadSection(ev);
  renderProfilesSection(ev);
  renderSlidersSection(ev);
  renderDimensionsBars(ev);
  renderTraitsAndDilemmas(ev);
  renderComparisonList(ev, APP_STATE.reviewFilter);
  buildPrintDossier(ev);
}

function renderScoreGauge(pct, hasRedLine) {
  const container = document.getElementById("score-gauge-container");
  const r = 74;
  const circ = 2 * Math.PI * r;
  const offset = circ - (pct / 100) * circ;
  const strokeColor = hasRedLine ? "#dc2626" : "url(#heartScoreGrad)";

  container.innerHTML = `
    <svg width="184" height="184" viewBox="0 0 184 184" aria-label="Skor Kecocokan ${pct}%">
      <defs>
        <linearGradient id="heartScoreGrad" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stop-color="#e11d68" />
          <stop offset="100%" stop-color="#7c3aed" />
        </linearGradient>
      </defs>
      <circle cx="92" cy="92" r="${r}" fill="none" stroke="#f3e8ee" stroke-width="14" />
      <circle cx="92" cy="92" r="${r}" fill="none" stroke="${strokeColor}" stroke-width="14"
        stroke-linecap="round" stroke-dasharray="${circ}" stroke-dashoffset="${offset}"
        transform="rotate(-90 92 92)" style="transition: stroke-dashoffset 0.7s ease;" />
      <text x="92" y="90" text-anchor="middle" dominant-baseline="central"
        font-family="Fraunces, Georgia, serif" font-size="38" font-weight="700" fill="#1f1219">${pct}%</text>
      <text x="92" y="122" text-anchor="middle"
        font-family="Plus Jakarta Sans, sans-serif" font-size="10" font-weight="800" letter-spacing="1.5"
        fill="${hasRedLine ? "#dc2626" : "#8c737f"}">${hasRedLine ? "VETO ALERT" : "SELARAS"}</text>
    </svg>
  `;
}

function renderRedLinesBanner(ev) {
  const box = document.getElementById("redline-alert-section");
  const hasDealbreakers = ev.evaluatedItems.some(i => i.q.type === "dealbreaker" && i.status !== "skipped");

  if (ev.redLineClashes.length > 0) {
    box.innerHTML = `
      <div class="redline-banner critical">
        <div style="display:flex;align-items:center;gap:10px;margin-bottom:6px;">
          <span style="font-size:1.6rem;">🚨</span>
          <div>
            <strong style="font-size:1.08rem;color:#991b1b;">PERINGATAN KRITIS: ${ev.redLineClashes.length} RED LINE MUTLAK BERTABRAKAN!</strong>
            <div style="font-size:0.86rem;color:#7f1d1d;">
              Sistem Veto aktif karena salah satu atau kedua pihak menandai isu berikut sebagai <strong>MUTLAK (Harga Mati)</strong> dengan sikap berlawanan:
            </div>
          </div>
        </div>
        ${ev.redLineClashes.map(c => `
          <div class="redline-item">
            <strong>${escapeHtml(c.q.dealLabel)}:</strong> ${escapeHtml(c.q.question)}<br/>
            <span style="color:#991b1b;font-weight:700;">Penanda Mutlak: ${escapeHtml(c.whoMutlak)}</span> ·
            ${escapeHtml(ev.p1Name)}: <strong>${escapeHtml(c.p1Text)}</strong> vs
            ${escapeHtml(ev.p2Name)}: <strong>${escapeHtml(c.p2Text)}</strong>
          </div>
        `).join("")}
      </div>
    `;
  } else if (ev.redLineWarnings.length > 0) {
    box.innerHTML = `
      <div class="redline-banner warning">
        <strong style="font-size:1.04rem;color:#92400e;">⚠️ Zona Negosiasi Dealbreakers (${ev.redLineWarnings.length} Butir)</strong>
        <p style="font-size:0.86rem;color:#78350f;margin-top:4px;">
          Tidak ada tabrakan Mutlak 180°, tetapi ada perbedaan sikap pada poin batas penting berikut:
        </p>
        ${ev.redLineWarnings.map(w => `
          <div class="redline-item" style="border-color:rgba(217,119,6,0.3);">
            <strong>${escapeHtml(w.q.dealLabel)}:</strong> ${escapeHtml(ev.p1Name)} (${escapeHtml(w.p1Text)}) vs ${escapeHtml(ev.p2Name)} (${escapeHtml(w.p2Text)})
          </div>
        `).join("")}
      </div>
    `;
  } else if (hasDealbreakers) {
    box.innerHTML = `
      <div class="redline-banner safe">
        <strong style="font-size:1.02rem;color:#065f46;">🛡️ ZERO RED-LINE CLASH — Semua Batas Mutlak Aman!</strong>
        <p style="font-size:0.85rem;color:#047857;margin-top:3px;">
          Tidak ditemukan benturan prinsip harga mati antara ${escapeHtml(ev.p1Name)} dan ${escapeHtml(ev.p2Name)} pada audit dealbreakers.
        </p>
      </div>
    `;
  } else {
    box.innerHTML = "";
  }
}

function renderHighlights(ev) {
  const greenList = document.getElementById("green-flags-list");
  const deepList = document.getElementById("deep-talk-list");

  const aligned = ev.evaluatedItems.filter(i => i.status === "aligned").slice(0, 4);
  const gaps = ev.evaluatedItems
    .filter(i => i.status === "redline" || i.status === "clash" || i.status === "compromise")
    .sort((a, b) => a.score - b.score)
    .slice(0, 4);

  greenList.innerHTML = aligned.length > 0
    ? aligned.map(it => `
        <li>
          <strong>#${it.q.id} · ${escapeHtml(it.q.category)}</strong><br/>
          "${escapeHtml(it.q.question)}"<br/>
          <span style="color:#065f46;font-weight:600;">Sepakat: ${escapeHtml(it.p1Text)}</span>
        </li>
      `).join("")
    : `<li>Belum ada butir yang selaras penuh pada sesi ini.</li>`;

  deepList.innerHTML = gaps.length > 0
    ? gaps.map(it => `
        <li>
          <strong>#${it.q.id} · ${escapeHtml(it.q.category)}</strong><br/>
          "${escapeHtml(it.q.question)}"<br/>
          <span style="color:var(--ink-secondary);">${escapeHtml(ev.p1Name)}: <strong>${escapeHtml(it.p1Text)}</strong> · ${escapeHtml(ev.p2Name)}: <strong>${escapeHtml(it.p2Text)}</strong></span>
        </li>
      `).join("")
    : `<li>🎉 Luar biasa! Hampir seluruh pernyataan terjawab selaras tanpa selisih besar.</li>`;
}

function renderHeartMosaic(ev) {
  const mosaic = document.getElementById("heart-grid");
  const inspector = document.getElementById("tile-inspector");
  mosaic.innerHTML = "";

  const activeItems = ev.evaluatedItems.filter(i => i.status !== "skipped");
  const pool = activeItems.length > 0 ? activeItems : ev.evaluatedItems;
  if (pool.length === 0) return;

  const maxTiles = 46;
  let selectedTiles = pool;
  if (pool.length > maxTiles) {
    const severityRank = { redline: 0, clash: 1, compromise: 2, aligned: 3, skipped: 4 };
    selectedTiles = [...pool]
      .sort((a, b) => (severityRank[a.status] ?? 3) - (severityRank[b.status] ?? 3))
      .slice(0, maxTiles)
      .sort((a, b) => a.q.id - b.q.id);
  }

  let tileCounter = 0;
  HEART_MASK.forEach(row => {
    row.forEach(cell => {
      const div = document.createElement("div");
      if (cell === 0) {
        div.className = "h-cell empty";
      } else {
        const item = selectedTiles[tileCounter % selectedTiles.length];
        tileCounter++;
        const colorCls = item.status === "redline"
          ? "tile-red"
          : (item.status === "aligned" ? "tile-pink" : (item.status === "compromise" ? "tile-purple" : "tile-blue"));
        div.className = `h-cell tile ${colorCls}`;
        div.title = `#${item.q.id}: ${item.q.category}`;
        div.addEventListener("click", () => {
          playTone(620, 0.04);
          inspector.innerHTML = `
            <div style="font-size:0.74rem;font-weight:700;color:var(--rose-600);margin-bottom:3px;">
              #${item.q.id} · ${escapeHtml(item.q.category)}
            </div>
            <div style="font-weight:600;margin-bottom:6px;">"${escapeHtml(item.q.question)}"</div>
            <div style="display:flex;flex-wrap:wrap;gap:12px;font-size:0.81rem;">
              <span><strong>${escapeHtml(ev.p1Name)}:</strong> ${escapeHtml(item.p1Text)}</span>
              <span><strong>${escapeHtml(ev.p2Name)}:</strong> ${escapeHtml(item.p2Text)}</span>
            </div>
          `;
        });
      }
      mosaic.appendChild(div);
    });
  });
}

function getRadarEntriesForEval(ev) {
  let entries = Object.entries(ev.categoryStats)
    .filter(([, st]) => st.count > 0)
    .map(([cat, st]) => ({
      label: cat.split(":")[0].split("&")[0].trim().slice(0, 17),
      pct: Math.round(st.sum / st.count)
    }))
    .slice(0, 10);

  if (entries.length < 3) {
    const scored = ev.evaluatedItems.filter(i => i.score !== null);
    if (scored.length >= 4) {
      const clusterCount = Math.min(5, Math.max(4, Math.floor(scored.length / 4)));
      const chunkSize = Math.ceil(scored.length / clusterCount);
      entries = [];
      for (let c = 0; c < clusterCount; c++) {
        const slice = scored.slice(c * chunkSize, (c + 1) * chunkSize);
        if (slice.length > 0) {
          const avg = Math.round(slice.reduce((acc, x) => acc + x.score, 0) / slice.length);
          const firstId = slice[0].q.id;
          const lastId = slice[slice.length - 1].q.id;
          entries.push({
            label: `Klaster #${firstId}–${lastId}`,
            pct: avg
          });
        }
      }
    }
  }
  return entries;
}

function renderRadarChart(ev) {
  const box = document.getElementById("radar-chart-container");
  const entries = getRadarEntriesForEval(ev);

  if (entries.length < 3) {
    const dim = entries[0] || { label: "Keselarasan", pct: ev.overallPct };
    box.innerHTML = `
      <div style="text-align:center;padding:24px;">
        <div style="font-size:2.4rem;font-family:var(--font-serif);font-weight:700;color:var(--purple-600);">${dim.pct}%</div>
        <div style="font-size:0.86rem;color:var(--ink-secondary);margin-top:4px;">${escapeHtml(dim.label)}</div>
      </div>
    `;
    return;
  }

  const size = 310;
  const cx = size / 2;
  const cy = size / 2;
  const maxR = 88;
  const n = entries.length;
  const angleStep = (2 * Math.PI) / n;

  const rings = [0.25, 0.5, 0.75, 1].map(scale => {
    const pts = entries.map((_, i) => {
      const a = i * angleStep - Math.PI / 2;
      return `${(cx + maxR * scale * Math.cos(a)).toFixed(1)},${(cy + maxR * scale * Math.sin(a)).toFixed(1)}`;
    }).join(" ");
    return `<polygon points="${pts}" fill="none" stroke="rgba(225,29,104,0.16)" stroke-width="1" />`;
  }).join("");

  const axes = entries.map((e, i) => {
    const a = i * angleStep - Math.PI / 2;
    const x2 = cx + maxR * Math.cos(a);
    const y2 = cy + maxR * Math.sin(a);
    const lx = cx + (maxR + 22) * Math.cos(a);
    const ly = cy + (maxR + 22) * Math.sin(a);
    const anchor = Math.cos(a) > 0.25 ? "start" : (Math.cos(a) < -0.25 ? "end" : "middle");
    return `
      <line x1="${cx}" y1="${cy}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" stroke="rgba(92,69,80,0.15)" stroke-width="1" />
      <text x="${lx.toFixed(1)}" y="${ly.toFixed(1)}" text-anchor="${anchor}" dominant-baseline="central"
        font-family="Plus Jakarta Sans, sans-serif" font-size="9.2" font-weight="700" fill="#5c4550">
        ${escapeHtml(e.label)} (${e.pct}%)
      </text>
    `;
  }).join("");

  const dataPts = entries.map((e, i) => {
    const a = i * angleStep - Math.PI / 2;
    const r = maxR * (e.pct / 100);
    return `${(cx + r * Math.cos(a)).toFixed(1)},${(cy + r * Math.sin(a)).toFixed(1)}`;
  }).join(" ");

  const dots = entries.map((e, i) => {
    const a = i * angleStep - Math.PI / 2;
    const r = maxR * (e.pct / 100);
    return `<circle cx="${(cx + r * Math.cos(a)).toFixed(1)}" cy="${(cy + r * Math.sin(a)).toFixed(1)}" r="4" fill="#e11d68" stroke="#fff" stroke-width="1.5" />`;
  }).join("");

  box.innerHTML = `
    <svg width="100%" height="310" viewBox="-32 -12 374 334" style="max-width:360px;overflow:visible;">
      ${rings}
      ${axes}
      <polygon points="${dataPts}" fill="rgba(225, 29, 104, 0.22)" stroke="#e11d68" stroke-width="2.2" />
      ${dots}
    </svg>
  `;
}

function renderEmpathySection(ev) {
  const sec = document.getElementById("empathy-section");
  const rounds = [ev.empathyEval.p2OnP1, ev.empathyEval.p1OnP2].filter(Boolean);
  if (rounds.length === 0) {
    sec.classList.add("hidden");
    return;
  }

  sec.classList.remove("hidden");
  sec.innerHTML = `
    <h2 class="serif-subtitle">🕵️‍♂️ Hasil Tes Persepsi Silang (Empathy Accuracy)</h2>
    <p class="section-sub">Seberapa akurat kalian membaca isi pikiran dan ekspektasi pasangan tanpa menebak-nebak.</p>
    ${rounds.map(r => `
      <div class="sub-card" style="margin-bottom:14px;">
        <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;margin-bottom:10px;">
          <div>
            <strong>${escapeHtml(r.guesserName)} Menebak Jawaban ${escapeHtml(r.targetName)}</strong>
            <div style="font-size:0.82rem;color:var(--ink-secondary);">Tepat ${r.correct} dari ${r.total} soal kunci</div>
          </div>
          <span class="badge-tag ${r.accuracyPct >= 70 ? "badge-emerald" : "badge-amber"}" style="font-size:0.9rem;padding:6px 12px;">
            Akurasi Empati: ${r.accuracyPct}%
          </span>
        </div>
        <div class="four-col-grid" style="margin-bottom:12px;">
          <div style="background:#fff;padding:10px;border-radius:10px;border:1px solid var(--border-soft);">
            <div style="font-size:0.74rem;color:var(--emerald-500);font-weight:700;">💖 True Alignment</div>
            <strong style="font-size:1.1rem;">${r.quadrants.trueAlign}</strong>
            <div style="font-size:0.72rem;color:var(--ink-muted);">Sama &amp; tebakan tepat</div>
          </div>
          <div style="background:#fff;padding:10px;border-radius:10px;border:1px solid var(--border-soft);">
            <div style="font-size:0.74rem;color:var(--purple-500);font-weight:700;">🪞 Illusion of Disagreement</div>
            <strong style="font-size:1.1rem;">${r.quadrants.illusion}</strong>
            <div style="font-size:0.72rem;color:var(--ink-muted);">Aslinya sama, dikira beda!</div>
          </div>
          <div style="background:#fff;padding:10px;border-radius:10px;border:1px solid var(--border-soft);">
            <div style="font-size:0.74rem;color:var(--blue-500);font-weight:700;">🤝 Aware Compromise</div>
            <strong style="font-size:1.1rem;">${r.quadrants.awareCompromise}</strong>
            <div style="font-size:0.72rem;color:var(--ink-muted);">Beda, tapi sadar &amp; paham</div>
          </div>
          <div style="background:#fff;padding:10px;border-radius:10px;border:1px solid var(--border-soft);">
            <div style="font-size:0.74rem;color:var(--red-600);font-weight:700;">🚨 Blindspot Zone</div>
            <strong style="font-size:1.1rem;">${r.quadrants.blindspot}</strong>
            <div style="font-size:0.72rem;color:var(--ink-muted);">Beda &amp; salah tebak</div>
          </div>
        </div>
        <div style="display:flex;flex-direction:column;gap:7px;">
          ${r.items.map(it => `
            <div style="background:#fff;padding:9px 12px;border-radius:10px;font-size:0.83rem;border-left:4px solid ${it.isGuessRight ? "#059669" : "#d97706"};">
              <div style="font-weight:600;">#${it.q.id}: ${escapeHtml(it.q.question)}</div>
              <div style="color:var(--ink-secondary);margin-top:2px;">
                Jawaban Asli ${escapeHtml(r.targetName)}: <strong>${escapeHtml(it.actualText)}</strong> ·
                Tebakan ${escapeHtml(r.guesserName)}: <strong>${escapeHtml(it.guessText)}</strong>
                ${it.isGuessRight ? "✅" : "⚠️"}
              </div>
            </div>
          `).join("")}
        </div>
      </div>
    `).join("")}
  `;
}

function renderLanguagesSection(ev) {
  const sec = document.getElementById("languages-section");
  const hasApology = ev.evaluatedItems.some(i => i.q.type === "apology" && i.status !== "skipped");
  const loveRank = ev.rankingResults.find(r => r.q.rankMode === "love_language");

  if (!hasApology && !loveRank) {
    sec.classList.add("hidden");
    return;
  }

  sec.classList.remove("hidden");
  let html = `
    <h2 class="serif-subtitle">💬 Bahasa Permintaan Maaf &amp; Profil Love Language Utama</h2>
    <p class="section-sub">Panduan praktis cara menenangkan pasangan saat konflik dan cara mengisi tangki cintanya sehari-hari.</p>
    <div class="two-col-grid">
  `;

  if (hasApology) {
    const getTopApologies = (scoreMap) => Object.entries(scoreMap)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 2)
      .map(([k, v]) => `${k} (${v === 2 ? "Sangat Butuh" : (v === 1 ? "Cukup Butuh" : "Opsional")})`);
    const p1Ap = getTopApologies(ev.apologyScores.p1);
    const p2Ap = getTopApologies(ev.apologyScores.p2);

    html += `
      <div class="sub-card">
        <span class="badge-tag badge-rose">🕊️ 5 Bahasa Permintaan Maaf</span>
        <h4>Syarat Sah Permintaan Maaf Masing-Masing</h4>
        <div style="margin-top:10px;font-size:0.86rem;">
          <div style="margin-bottom:8px;">
            <strong>${escapeHtml(ev.p1Name)} paling luluh jika:</strong>
            <div style="color:var(--ink-secondary);">1. ${escapeHtml(p1Ap[0])}<br/>2. ${escapeHtml(p1Ap[1])}</div>
          </div>
          <div>
            <strong>${escapeHtml(ev.p2Name)} paling luluh jika:</strong>
            <div style="color:var(--ink-secondary);">1. ${escapeHtml(p2Ap[0])}<br/>2. ${escapeHtml(p2Ap[1])}</div>
          </div>
        </div>
      </div>
    `;
  }

  if (loveRank) {
    const labelOf = id => {
      const it = loveRank.q.items.find(x => x.id === id);
      return it ? it.label : id;
    };
    html += `
      <div class="sub-card">
        <span class="badge-tag badge-purple">❤️ Ranking 5 Bahasa Cinta (${loveRank.simPct}% Selaras)</span>
        <h4>Urutan Kebutuhan Kasih Sayang (#1 – #5)</h4>
        <div class="two-col-grid" style="margin-top:10px;font-size:0.84rem;gap:10px;">
          <div>
            <strong>${escapeHtml(ev.p1Name)}:</strong>
            <ol style="padding-left:18px;margin-top:4px;color:var(--ink-secondary);">
              ${loveRank.r1.map((id, i) => `<li>${i === 0 ? "<strong>" + escapeHtml(labelOf(id)) + "</strong>" : escapeHtml(labelOf(id))}</li>`).join("")}
            </ol>
          </div>
          <div>
            <strong>${escapeHtml(ev.p2Name)}:</strong>
            <ol style="padding-left:18px;margin-top:4px;color:var(--ink-secondary);">
              ${loveRank.r2.map((id, i) => `<li>${i === 0 ? "<strong>" + escapeHtml(labelOf(id)) + "</strong>" : escapeHtml(labelOf(id))}</li>`).join("")}
            </ol>
          </div>
        </div>
      </div>
    `;
  }

  html += `</div>`;
  sec.innerHTML = html;
}

function renderMentalLoadSection(ev) {
  const sec = document.getElementById("mentalload-section");
  if (ev.mentalLoadItems.length === 0) {
    sec.classList.add("hidden");
    return;
  }

  sec.classList.remove("hidden");
  const total = ev.mentalLoadItems.length;
  let p1Own = 0, p2Own = 0, shared = 0;
  const unclaimed = [];
  const overlaps = [];

  ev.mentalLoadItems.forEach(it => {
    if (it.outcome === "unclaimed") unclaimed.push(it);
    else if (it.outcome === "overlap") overlaps.push(it);

    if (it.v1 === "A") p1Own += 0.5;
    else if (it.v1 === "B") shared += 0.5;
    else if (it.v1 === "C") p2Own += 0.5;

    if (it.v2 === "A") p2Own += 0.5;
    else if (it.v2 === "B") shared += 0.5;
    else if (it.v2 === "C") p1Own += 0.5;
  });

  const p1Pct = Math.round((p1Own / total) * 100);
  const sharedPct = Math.round((shared / total) * 100);
  const p2Pct = Math.max(0, 100 - p1Pct - sharedPct);
  const burnoutRisk = p1Pct > 65 ? ev.p1Name : (p2Pct > 65 ? ev.p2Name : null);

  sec.innerHTML = `
    <h2 class="serif-subtitle">🧠 Audit Pembagian Mental Load Rumah Tangga</h2>
    <p class="section-sub">Memetakan pemegang kendali perencanaan &amp; eksekusi tugas domestik agar tidak ada yang kelelahan sendirian.</p>

    <div class="sub-card" style="margin-bottom:14px;">
      <div style="display:flex;justify-content:space-between;font-size:0.85rem;font-weight:700;">
        <span>🙋‍♂️ ${escapeHtml(ev.p1Name)}: ${p1Pct}%</span>
        <span>🤝 Bagi Rata: ${sharedPct}%</span>
        <span>💑 ${escapeHtml(ev.p2Name)}: ${p2Pct}%</span>
      </div>
      <div class="stacked-bar">
        <div class="stacked-seg" style="width:${p1Pct}%;background:#e11d68;">${p1Pct > 10 ? p1Pct + "%" : ""}</div>
        <div class="stacked-seg" style="width:${sharedPct}%;background:#7c3aed;">${sharedPct > 10 ? sharedPct + "%" : ""}</div>
        <div class="stacked-seg" style="width:${p2Pct}%;background:#2563eb;">${p2Pct > 10 ? p2Pct + "%" : ""}</div>
      </div>

      ${burnoutRisk ? `<div class="badge-tag badge-red">🔥 Peringatan Domestic Burnout: ${escapeHtml(burnoutRisk)} menanggung &gt;65% beban mental load!</div>` : ""}
      ${unclaimed.length > 0 ? `<div class="badge-tag badge-amber">⚠️ ${unclaimed.length} Pos Tak Bertuan: ${unclaimed.map(u => escapeHtml(u.q.areaLabel)).join(", ")}</div>` : ""}
      ${overlaps.length > 0 ? `<div class="badge-tag badge-blue">⚡ ${overlaps.length} Pos Bentrok Kontrol: ${overlaps.map(o => escapeHtml(o.q.areaLabel)).join(", ")}</div>` : ""}
    </div>

    <div class="two-col-grid">
      ${ev.mentalLoadItems.map(it => `
        <div class="sub-card" style="padding:12px 14px;">
          <div style="display:flex;justify-content:space-between;gap:8px;margin-bottom:4px;">
            <strong style="font-size:0.88rem;">${escapeHtml(it.q.areaLabel)}</strong>
            <span class="badge-tag ${it.outcome === "unclaimed" ? "badge-red" : (it.outcome === "aligned" ? "badge-emerald" : "badge-amber")}" style="margin:0;">
              ${escapeHtml(it.ownerSummary)}
            </span>
          </div>
          <div style="font-size:0.8rem;color:var(--ink-secondary);">
            ${escapeHtml(ev.p1Name)}: ${escapeHtml(it.p1Text)} · ${escapeHtml(ev.p2Name)}: ${escapeHtml(it.p2Text)}
          </div>
        </div>
      `).join("")}
    </div>
  `;
}

function renderProfilesSection(ev) {
  const sec = document.getElementById("profiles-section");
  const pillarsRank = ev.rankingResults.find(r => r.q.rankMode === "life_pillars");
  if (ev.moneyTraits.length === 0 && ev.socialTraits.length === 0 && !pillarsRank) {
    sec.classList.add("hidden");
    return;
  }

  sec.classList.remove("hidden");
  let html = `
    <h2 class="serif-subtitle">🎯 Money Scripts, Baterai Sosial &amp; Top-3 Pilar Nilai Hidup</h2>
    <p class="section-sub">Psikologi bawah sadar terhadap risiko finansial, kapasitas sosial di akhir pekan, dan prioritas hidup utama.</p>
    <div class="two-col-grid">
  `;

  if (pillarsRank) {
    const labelOf = id => {
      const it = pillarsRank.q.items.find(x => x.id === id);
      return it ? it.label : id;
    };
    html += `
      <div class="sub-card">
        <span class="badge-tag badge-rose">🏆 Top-3 Priority Picker (${pillarsRank.simPct}% Selaras)</span>
        <h4>3 Pilar Nilai Hidup Paling Utama</h4>
        <div class="two-col-grid" style="margin-top:8px;font-size:0.84rem;gap:10px;">
          <div>
            <strong>${escapeHtml(ev.p1Name)}:</strong>
            <ol style="padding-left:18px;margin-top:4px;">
              ${pillarsRank.r1.slice(0, 3).map(id => `<li><strong>${escapeHtml(labelOf(id))}</strong></li>`).join("")}
            </ol>
          </div>
          <div>
            <strong>${escapeHtml(ev.p2Name)}:</strong>
            <ol style="padding-left:18px;margin-top:4px;">
              ${pillarsRank.r2.slice(0, 3).map(id => `<li><strong>${escapeHtml(labelOf(id))}</strong></li>`).join("")}
            </ol>
          </div>
        </div>
      </div>
    `;
  }

  if (ev.moneyTraits.length > 0) {
    html += `
      <div class="sub-card">
        <span class="badge-tag badge-amber">💸 Money Scripts &amp; Toleransi Risiko</span>
        <h4>Pola Psikologi Uang</h4>
        <div style="margin-top:8px;font-size:0.83rem;display:flex;flex-direction:column;gap:6px;">
          ${ev.moneyTraits.map(t => `
            <div>
              <strong>${escapeHtml(t.label)}:</strong><br/>
              <span style="color:var(--ink-secondary);">${escapeHtml(ev.p1Name)}: ${t.p1 === 2 ? "Tinggi" : (t.p1 === 1 ? "Sedang" : "Rendah")} · ${escapeHtml(ev.p2Name)}: ${t.p2 === 2 ? "Tinggi" : (t.p2 === 1 ? "Sedang" : "Rendah")}</span>
            </div>
          `).join("")}
        </div>
      </div>
    `;
  }

  if (ev.socialTraits.length > 0) {
    html += `
      <div class="sub-card">
        <span class="badge-tag badge-blue">🔋 Kapasitas Baterai Sosial</span>
        <h4>Stamina Acara Keluarga &amp; Weekend</h4>
        <div style="margin-top:8px;font-size:0.83rem;display:flex;flex-direction:column;gap:6px;">
          ${ev.socialTraits.map(t => `
            <div>
              <strong>${escapeHtml(t.label)}:</strong><br/>
              <span style="color:var(--ink-secondary);">${escapeHtml(ev.p1Name)}: ${t.p1 === 2 ? "Tinggi" : (t.p1 === 1 ? "Sedang" : "Rendah")} · ${escapeHtml(ev.p2Name)}: ${t.p2 === 2 ? "Tinggi" : (t.p2 === 1 ? "Sedang" : "Rendah")}</span>
            </div>
          `).join("")}
        </div>
      </div>
    `;
  }

  html += `</div>`;
  sec.innerHTML = html;
}

function renderSlidersSection(ev) {
  const sec = document.getElementById("sliders-report-section");
  if (ev.sliderResults.length === 0) {
    sec.classList.add("hidden");
    return;
  }

  sec.classList.remove("hidden");
  sec.innerHTML = `
    <h2 class="serif-subtitle">🎛️ Simulasi Alokasi 100%: Anggaran Gaji &amp; Waktu Weekend</h2>
    <p class="section-sub">Perbandingan visual pembagian persentase ideal. Selisih pos <strong>≥15%</strong> ditandai sebagai agenda diskusi.</p>
    <div class="two-col-grid">
      ${ev.sliderResults.map(sr => `
        <div class="sub-card">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">
            <strong>${escapeHtml(sr.q.category)}</strong>
            <span class="badge-tag ${sr.simPct >= 75 ? "badge-emerald" : "badge-amber"}" style="margin:0;">Selaras ${sr.simPct}%</span>
          </div>

          <div style="font-size:0.8rem;font-weight:700;margin-top:6px;">${escapeHtml(ev.p1Name)}</div>
          <div class="stacked-bar">
            ${sr.q.buckets.map((b, i) => `
              <div class="stacked-seg" style="width:${sr.s1[i]}%;background:${b.color};">
                ${sr.s1[i] >= 12 ? sr.s1[i] + "%" : ""}
              </div>
            `).join("")}
          </div>

          <div style="font-size:0.8rem;font-weight:700;">${escapeHtml(ev.p2Name)}</div>
          <div class="stacked-bar">
            ${sr.q.buckets.map((b, i) => `
              <div class="stacked-seg" style="width:${sr.s2[i]}%;background:${b.color};">
                ${sr.s2[i] >= 12 ? sr.s2[i] + "%" : ""}
              </div>
            `).join("")}
          </div>

          <div style="font-size:0.8rem;display:flex;flex-direction:column;gap:4px;margin-top:8px;">
            ${sr.q.buckets.map((b, i) => {
              const gap = Math.abs(sr.s1[i] - sr.s2[i]);
              return `
                <div style="display:flex;justify-content:space-between;align-items:center;">
                  <span><i style="display:inline-block;width:9px;height:9px;border-radius:2px;background:${b.color};margin-right:5px;"></i>${escapeHtml(b.label)}</span>
                  <span style="font-weight:700;color:${gap >= 15 ? "#dc2626" : "inherit"};">
                    ${sr.s1[i]}% vs ${sr.s2[i]}% ${gap >= 15 ? `(Δ ${gap}% ⚠️)` : ""}
                  </span>
                </div>
              `;
            }).join("")}
          </div>
        </div>
      `).join("")}
    </div>
  `;
}

function renderDimensionsBars(ev) {
  const container = document.getElementById("dimensions-bars");
  container.innerHTML = Object.entries(ev.categoryStats)
    .filter(([, st]) => st.count > 0)
    .map(([cat, st]) => {
      const pct = Math.round(st.sum / st.count);
      return `
        <div>
          <div class="dim-row-head">
            <span>${escapeHtml(cat)}</span>
            <span style="color:var(--rose-600);">${pct}%</span>
          </div>
          <div class="dim-bar-bg"><div class="dim-bar-fill" style="width:${pct}%;"></div></div>
        </div>
      `;
    }).join("");
}

function renderTraitsAndDilemmas(ev) {
  const traitsSec = document.getElementById("traits-section");
  const traitsCards = document.getElementById("traits-cards");
  if (ev.traitsList.length > 0) {
    traitsSec.classList.remove("hidden");
    traitsCards.innerHTML = ev.traitsList.map(t => `
      <div class="sub-card">
        <strong style="font-size:0.9rem;display:block;margin-bottom:6px;">${escapeHtml(t.label)}</strong>
        <div style="font-size:0.83rem;color:var(--ink-secondary);">
          ${escapeHtml(ev.p1Name)}: <strong>${t.p1 === 2 ? "Tinggi" : (t.p1 === 1 ? "Sedang" : "Rendah")}</strong> ·
          ${escapeHtml(ev.p2Name)}: <strong>${t.p2 === 2 ? "Tinggi" : (t.p2 === 1 ? "Sedang" : "Rendah")}</strong>
        </div>
      </div>
    `).join("");
  } else {
    traitsSec.classList.add("hidden");
  }

  const dilSec = document.getElementById("dilemma-section");
  const dilCards = document.getElementById("dilemma-cards");
  if (ev.dilemmaList.length > 0) {
    dilSec.classList.remove("hidden");
    dilCards.innerHTML = ev.dilemmaList.map(d => `
      <div class="sub-card">
        <span class="badge-tag ${d.same ? "badge-emerald" : "badge-amber"}">
          ${d.same ? "💖 Satu Keputusan" : "⚖️ Beda Pilihan"} · #${d.q.id}
        </span>
        <div style="font-weight:600;font-size:0.9rem;margin-bottom:6px;">${escapeHtml(d.q.question)}</div>
        <div style="font-size:0.82rem;color:var(--ink-secondary);">
          <div><strong>${escapeHtml(ev.p1Name)}:</strong> ${escapeHtml(d.p1Text)}</div>
          <div><strong>${escapeHtml(ev.p2Name)}:</strong> ${escapeHtml(d.p2Text)}</div>
        </div>
      </div>
    `).join("");
  } else {
    dilSec.classList.add("hidden");
  }
}

function renderComparisonList(ev, filter) {
  const listEl = document.getElementById("comparison-list");
  const filtered = ev.evaluatedItems.filter(it => {
    if (filter === "all") return true;
    if (filter === "same") return it.status === "aligned";
    if (filter === "diff") return it.status === "compromise" || it.status === "clash" || it.status === "redline";
    if (filter === "opposite") return it.status === "clash" || it.status === "redline";
    return true;
  });

  listEl.innerHTML = filtered.map(it => {
    const badgeCls = it.status === "redline"
      ? "badge-red"
      : (it.status === "aligned" ? "badge-emerald" : (it.status === "compromise" ? "badge-purple" : (it.status === "skipped" ? "badge-blue" : "badge-amber")));
    const statusLabel = it.status === "redline"
      ? "🚨 Red Line"
      : (it.status === "aligned" ? "💖 Sama 100%" : (it.status === "compromise" ? "🤝 Kompromi" : (it.status === "skipped" ? "⏭️ Dilewati" : "⚠️ Berlawanan")));

    return `
      <div class="comp-item">
        <div class="comp-item-head">
          <span style="font-size:0.75rem;font-weight:700;color:var(--rose-600);">#${it.q.id} · ${escapeHtml(it.q.category)}</span>
          <span class="badge-tag ${badgeCls}" style="margin:0;">${statusLabel}</span>
        </div>
        <div class="comp-q-text">${escapeHtml(it.q.question)}</div>
        <div class="comp-answers-grid">
          <div class="comp-ans-box">
            <span>${escapeHtml(ev.p1Name)}</span>
            <strong>${escapeHtml(it.p1Text)}</strong>
          </div>
          <div class="comp-ans-box">
            <span>${escapeHtml(ev.p2Name)}</span>
            <strong>${escapeHtml(it.p2Text)}</strong>
          </div>
        </div>
      </div>
    `;
  }).join("");
}

// ---------- Complete Editorial A4 PDF Print Dossier ----------
function buildPrintDossier(ev) {
  if (!ev) return;
  const sheet = document.getElementById("pdf-print-sheet");
  const deckMeta = DECKS_META.find(d => d.id === APP_STATE.deckId) || DECKS_META[0];
  const today = new Date().toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" });
  const headerTitle = APP_STATE.isMasterView
    ? `Rapor Gabungan Lintas Babak (${ev.scoredCount} / ${QUESTIONS_DB.length} Soal)`
    : deckMeta.title;

  const redLineHtml = ev.redLineClashes.length > 0
    ? `<div class="pdf-box" style="border-color:#dc2626;background:#fef2f2;">
         <strong style="color:#991b1b;">🚨 CRITICAL RED LINE CLASH (${ev.redLineClashes.length} Butir Mutlak Bertabrakan):</strong>
         <ul style="margin:6px 0 0 18px;font-size:8.5pt;">
           ${ev.redLineClashes.map(c => `<li><strong>${escapeHtml(c.q.dealLabel)}:</strong> ${escapeHtml(ev.p1Name)} (${escapeHtml(c.p1Text)}) vs ${escapeHtml(ev.p2Name)} (${escapeHtml(c.p2Text)})</li>`).join("")}
         </ul>
       </div>`
    : `<div class="pdf-box" style="border-color:#059669;background:#ecfdf5;font-size:8.8pt;">
         <strong style="color:#065f46;">🛡️ Status Dealbreakers:</strong> Tidak ditemukan benturan batas mutlak (Zero Red-Line Clash).
       </div>`;

  const empathyRounds = [ev.empathyEval.p2OnP1, ev.empathyEval.p1OnP2].filter(Boolean);
  const empathyHtml = empathyRounds.length > 0
    ? `<div class="pdf-box">
         <strong>🕵️‍♂️ Skor Akurasi Empati (Tes Persepsi Silang):</strong>
         ${empathyRounds.map(r => `
           <div style="font-size:8.5pt;margin-top:4px;">
             ${escapeHtml(r.guesserName)} menebak ${escapeHtml(r.targetName)}: <strong>${r.accuracyPct}% (${r.correct}/${r.total})</strong> —
             True Alignment: ${r.quadrants.trueAlign} | Illusion of Disagreement: ${r.quadrants.illusion} | Aware Compromise: ${r.quadrants.awareCompromise} | Blindspot: ${r.quadrants.blindspot}
           </div>
         `).join("")}
       </div>`
    : "";

  let mentalLoadHtml = "";
  if (ev.mentalLoadItems.length > 0) {
    const total = ev.mentalLoadItems.length;
    let p1Own = 0, p2Own = 0, shared = 0;
    ev.mentalLoadItems.forEach(it => {
      if (it.v1 === "A") p1Own += 0.5; else if (it.v1 === "B") shared += 0.5; else if (it.v1 === "C") p2Own += 0.5;
      if (it.v2 === "A") p2Own += 0.5; else if (it.v2 === "B") shared += 0.5; else if (it.v2 === "C") p1Own += 0.5;
    });
    const p1Pct = Math.round((p1Own / total) * 100);
    const sharedPct = Math.round((shared / total) * 100);
    const p2Pct = Math.max(0, 100 - p1Pct - sharedPct);
    mentalLoadHtml = `
      <div class="pdf-box" style="font-size:8.4pt;">
        <strong>🧠 Audit Pembagian Mental Load Rumah Tangga:</strong>
        <div style="margin-top:4px;">
          ${escapeHtml(ev.p1Name)}: <strong>${p1Pct}%</strong> · Bagi Rata: <strong>${sharedPct}%</strong> · ${escapeHtml(ev.p2Name)}: <strong>${p2Pct}%</strong>
        </div>
      </div>
    `;
  }

  let slidersHtml = "";
  if (ev.sliderResults.length > 0) {
    slidersHtml = `
      <div class="pdf-box" style="font-size:8.3pt;">
        <strong>🎛️ Simulasi Alokasi 100% (Anggaran Gaji &amp; Waktu Weekend):</strong>
        ${ev.sliderResults.map(sr => `
          <div style="margin-top:6px;">
            <em>${escapeHtml(sr.q.category)} (Selaras ${sr.simPct}%):</em>
            ${sr.q.buckets.map((b, i) => `${escapeHtml(b.label.split(" ")[0])} (${sr.s1[i]}% vs ${sr.s2[i]}%)`).join(" · ")}
          </div>
        `).join("")}
      </div>
    `;
  }

  let notesHtml = "";
  try {
    const notesMap = JSON.parse(localStorage.getItem("heartsync_notes_v1") || "{}");
    const notedItems = ev.evaluatedItems.filter(it => notesMap[`q_${it.q.id}`]);
    if (notedItems.length > 0) {
      notesHtml = `
        <div class="pdf-box" style="font-size:8.4pt;background:#fff5f8;">
          <strong>📝 Catatan Kesepakatan Date Night (${notedItems.length} Poin):</strong>
          <ul style="margin:5px 0 0 18px;">
            ${notedItems.map(it => `<li><strong>#${it.q.id} (${escapeHtml(it.q.category)}):</strong> ${escapeHtml(notesMap[`q_${it.q.id}`])}</li>`).join("")}
          </ul>
        </div>
      `;
    }
  } catch (e) {}

  const topGaps = ev.evaluatedItems.filter(i => ["redline", "clash", "compromise"].includes(i.status));

  sheet.innerHTML = `
    <div class="pdf-page">
      <div class="pdf-header">
        <div>
          <div style="font-size:8.5pt;text-transform:uppercase;letter-spacing:0.08em;color:#8c737f;">HeartSync v2.9 · Couple Compatibility Dossier</div>
          <div class="pdf-title">${escapeHtml(ev.p1Name)} &amp; ${escapeHtml(ev.p2Name)}</div>
          <div style="font-size:9pt;color:#5c4550;">${escapeHtml(headerTitle)}</div>
        </div>
        <div style="text-align:right;">
          <div style="font-size:24pt;font-weight:800;color:#e11d68;">${ev.overallPct}%</div>
          <div style="font-size:8pt;color:#5c4550;">Tanggal: ${escapeHtml(today)}</div>
        </div>
      </div>

      ${redLineHtml}
      ${empathyHtml}
      ${mentalLoadHtml}
      ${slidersHtml}
      ${notesHtml}

      <div class="pdf-box">
        <strong>📊 Keselarasan Per Dimensi</strong>
        <div class="pdf-grid-2" style="margin-top:6px;font-size:8.4pt;">
          ${Object.entries(ev.categoryStats).filter(([, st]) => st.count > 0).map(([cat, st]) => {
            const pct = Math.round(st.sum / st.count);
            return `<div>• ${escapeHtml(cat)}: <strong>${pct}%</strong></div>`;
          }).join("")}
        </div>
      </div>

      <div class="pdf-box">
        <strong>☕ Agenda Deep Talk Prioritas (${topGaps.length} Butir dengan Selisih Pandangan)</strong>
        <table class="pdf-table" style="margin-top:6px;">
          <thead>
            <tr>
              <th style="width:36px;">No</th>
              <th>Pernyataan / Dilema</th>
              <th>${escapeHtml(ev.p1Name)}</th>
              <th>${escapeHtml(ev.p2Name)}</th>
            </tr>
          </thead>
          <tbody>
            ${topGaps.map(it => `
              <tr>
                <td>#${it.q.id}</td>
                <td>${escapeHtml(it.q.question)}</td>
                <td>${escapeHtml(it.p1Text)}</td>
                <td>${escapeHtml(it.p2Text)}</td>
              </tr>
            `).join("")}
          </tbody>
        </table>
      </div>

      <div class="pdf-sign-grid">
        <div class="pdf-sign-box">Tanda Tangan Komitmen<br/><strong>${escapeHtml(ev.p1Name)}</strong></div>
        <div class="pdf-sign-box">Tanda Tangan Komitmen<br/><strong>${escapeHtml(ev.p2Name)}</strong></div>
      </div>
    </div>
  `;
}

// ---------- Self-Diagnostic Suite (?selftest=1) ----------
function runSelfDiagnostic() {
  const t0 = performance.now();
  const snapState = JSON.parse(JSON.stringify(APP_STATE));
  const snapMaster = localStorage.getItem(MASTER_STORAGE_KEY);
  const results = [];

  try {
    // 1. Database 254 IDs & 10 Decks Integrity
    const ids = QUESTIONS_DB.map(q => q.id);
    const uniqueIds = new Set(ids);
    const seqOk = ids.length === 254 && uniqueIds.size === 254 && ids[0] === 1 && ids[253] === 254;
    const decksOk = DECKS_META.length === 11 && DECKS_META.some(d => d.id === 10) && DECKS_META.some(d => d.id === 0);
    results.push({
      name: "Integritas Database 254 Soal & 10 Babak",
      pass: seqOk && decksOk,
      detail: `Total: ${ids.length} soal unik (ID #${ids[0]}–#${ids[253]}), ${DECKS_META.length} entri deck.`
    });

    // 2. Compact Codec v3 Lossless Round-Trip (Full 254-Q Marathon)
    const sampleA1 = {};
    const sampleA2 = {};
    QUESTIONS_DB.forEach(q => {
      if (q.type === "dealbreaker") {
        sampleA1[q.id] = { att: "2", weight: "M" };
        sampleA2[q.id] = { att: "0", weight: "K" };
      } else if (q.type === "ranking") {
        sampleA1[q.id] = q.items.map(i => i.id);
        sampleA2[q.id] = [...q.items.map(i => i.id)].reverse();
      } else if (q.type === "slider100") {
        sampleA1[q.id] = q.buckets.map(b => b.default);
        sampleA2[q.id] = q.buckets.map(b => b.default);
      } else if (q.type === "dilemma") {
        sampleA1[q.id] = "A";
        sampleA2[q.id] = "B";
      } else if (q.type === "mental_load") {
        sampleA1[q.id] = "A";
        sampleA2[q.id] = "C";
      } else {
        sampleA1[q.id] = "2";
        sampleA2[q.id] = "1";
      }
    });
    const encodedToken = encodePayload({
      v: 3,
      d: 0,
      p1: "TestP1",
      p2: "TestP2",
      c1: serializeAnswersCompact(0, sampleA1),
      c2: serializeAnswersCompact(0, sampleA2),
      g2: { 1: "2" }
    });
    const decoded = decodePayload(encodedToken);
    const codecOk = decoded && Object.keys(decoded.a1 || {}).length === 254 && Object.keys(decoded.a2 || {}).length === 254 && decoded.a1[240]?.weight === "M";
    results.push({
      name: "Codec URL v3 Lossless Round-Trip (254 Soal)",
      pass: Boolean(codecOk),
      detail: `Decoded ${Object.keys(decoded?.a1 || {}).length}/254 jawaban · Panjang token: ${encodedToken.length} karakter.`
    });

    // 3. Psychometric Red-Line Veto & Sub-Cluster Radar
    APP_STATE.deckId = 10;
    APP_STATE.p1Name = "TestP1";
    APP_STATE.p2Name = "TestP2";
    APP_STATE.p1Answers = sampleA1;
    APP_STATE.p2Answers = sampleA2;
    const ev10 = evaluateCoupleSession();
    const radarAxes = getRadarEntriesForEval(ev10);
    const vetoOk = ev10.redLineClashes.length > 0 && radarAxes.length >= 3;
    results.push({
      name: "Engine Veto Red-Line & Sub-Cluster Radar",
      pass: vetoOk,
      detail: `Terdeteksi ${ev10.redLineClashes.length} benturan Mutlak di Babak 10 · ${radarAxes.length} sumbu poligon radar.`
    });

    // 4. Cross-Device Smart Merge & Longitudinal History
    const storeA = {
      "raka|ara": {
        p1: "Raka",
        p2: "Ara",
        p1Answers: { 1: "2", 2: "2" },
        p2Answers: { 1: "2", 2: "0" },
        decks: { 1: { id: 1, title: "Babak 1", score: 50, updatedAt: "2026-12-01T10:00:00.000Z", history: [{ score: 50, at: "2026-12-01T10:00:00.000Z" }] } }
      }
    };
    const storeB = {
      "raka|ara": {
        p1: "Raka",
        p2: "Ara",
        p1Answers: { 1: "2", 2: "2", 230: "2" },
        p2Answers: { 1: "2", 2: "2", 230: "2" },
        decks: {
          1: { id: 1, title: "Babak 1", score: 100, updatedAt: "2026-12-15T10:00:00.000Z", history: [{ score: 100, at: "2026-12-15T10:00:00.000Z" }] },
          10: { id: 10, title: "Babak 10", score: 100, updatedAt: "2026-12-15T11:00:00.000Z", history: [{ score: 100, at: "2026-12-15T11:00:00.000Z" }] }
        }
      }
    };
    const mergeRes = mergeMasterStoresInMemory(storeA, storeB);
    const mergedHist = mergeRes.merged["raka|ara"]?.decks?.[1]?.history || [];
    const mergeOk = mergeRes.totalQuestions === 3 && mergeRes.totalDecks === 2 && mergedHist.length === 2;
    results.push({
      name: "Cross-Device Smart Merge & Longitudinal History",
      pass: mergeOk,
      detail: `Gabung 2 perangkat → ${mergeRes.totalQuestions} soal, ${mergeRes.totalDecks} babak, tren Babak 1: ${mergedHist[0]?.score}% → ${mergedHist[1]?.score}%.`
    });
  } catch (err) {
    results.push({
      name: "Runtime Exception Guard",
      pass: false,
      detail: String(err?.message || err)
    });
  } finally {
    Object.assign(APP_STATE, snapState);
    if (snapMaster === null) localStorage.removeItem(MASTER_STORAGE_KEY);
    else localStorage.setItem(MASTER_STORAGE_KEY, snapMaster);
  }

  const elapsed = (performance.now() - t0).toFixed(1);
  const allPass = results.every(r => r.pass);

  const oldModal = document.getElementById("hs-selftest-modal");
  if (oldModal) oldModal.remove();

  const modal = document.createElement("div");
  modal.id = "hs-selftest-modal";
  modal.className = "hs-ext-modal-backdrop";
  modal.innerHTML = `
    <div class="hs-ext-modal" role="dialog" aria-modal="true">
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px;">
        <span class="badge-tag ${allPass ? "badge-emerald" : "badge-red"}" style="margin:0;font-size:0.84rem;">
          ${allPass ? "✅ ALL CHECKS PASSED" : "⚠️ DIAGNOSTIC WARNING"} · ${elapsed} ms
        </span>
        <button type="button" class="hs-ext-pwa-close" id="hs-st-close">✕</button>
      </div>
      <h3 style="font-family:var(--font-serif);font-size:1.18rem;margin-bottom:12px;color:#1f1219;">
        🩺 HeartSync v2.9 Self-Diagnostic Suite
      </h3>
      <div style="display:flex;flex-direction:column;gap:8px;margin-bottom:16px;">
        ${results.map(r => `
          <div style="background:#fdf6f8;border:1px solid ${r.pass ? "rgba(5,150,105,0.28)" : "rgba(220,38,38,0.35)"};border-radius:12px;padding:10px 12px;font-size:0.83rem;">
            <div style="font-weight:700;color:${r.pass ? "#065f46" : "#991b1b"};">
              ${r.pass ? "✅" : "❌"} ${escapeHtml(r.name)}
            </div>
            <div style="color:#5c4550;margin-top:2px;">${escapeHtml(r.detail)}</div>
          </div>
        `).join("")}
      </div>
      <button type="button" class="btn btn-primary" style="width:100%;" id="hs-st-ok">Tutup Diagnostic</button>
    </div>
  `;
  document.body.appendChild(modal);

  const closeDiagnostic = () => {
    modal.remove();
    try {
      const u = new URL(window.location.href);
      u.searchParams.delete("selftest");
      window.history.replaceState({}, document.title, u.toString());
    } catch (e) {}
  };
  modal.querySelector("#hs-st-close").addEventListener("click", closeDiagnostic);
  modal.querySelector("#hs-st-ok").addEventListener("click", closeDiagnostic);
}

// ---------- Public Controller (`window.app`) ----------
const app = {
  getState() {
    return APP_STATE;
  },

  getEval() {
    return APP_STATE.lastEval || evaluateCoupleSession();
  },

  getReportShareUrl(withP1Turn = false) {
    return buildSessionUrl(true, withP1Turn);
  },

  refreshPrintDossier() {
    if (APP_STATE.lastEval) {
      buildPrintDossier(APP_STATE.lastEval);
    }
  },

  getMasterStore() {
    return getMasterStoreObject();
  },

  exportMasterBackupCode() {
    return encodeMasterBackupToken();
  },

  downloadMasterBackupFile() {
    const store = getMasterStoreObject();
    const payload = { v: "HSMASTER1", exportedAt: new Date().toISOString(), store };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
    const a = document.createElement("a");
    const dateTag = new Date().toISOString().slice(0, 10);
    a.href = URL.createObjectURL(blob);
    a.download = `HeartSync_MasterBackup_${dateTag}.json`;
    a.click();
    showToast("📦 File Backup Lintas Babak berhasil diunduh!");
  },

  importMasterBackup(rawInput) {
    const incomingStore = parseMasterBackupInput(rawInput);
    if (!incomingStore) {
      return { ok: false, error: "Format kode sync atau file JSON tidak valid." };
    }
    const currentStore = getMasterStoreObject();
    const res = mergeMasterStoresInMemory(currentStore, incomingStore);
    try {
      localStorage.setItem(MASTER_STORAGE_KEY, JSON.stringify(res.merged));
    } catch (e) {
      return { ok: false, error: "Gagal menyimpan ke memori browser." };
    }
    if (APP_STATE.isMasterView) {
      this.openMasterReport();
    }
    return {
      ok: true,
      mergedPairs: res.mergedPairs,
      totalQuestions: res.totalQuestions,
      totalDecks: res.totalDecks
    };
  },

  runSelfDiagnostic() {
    runSelfDiagnostic();
  },

  openMasterReport(pairKey) {
    try {
      const store = getMasterStoreObject();
      const target = pairKey ? store[pairKey] : Object.values(store).pop();
      if (!target) {
        showToast("⚠️ Belum ada data lintas babak tersimpan.");
        return;
      }
      APP_STATE.deckId = 0;
      APP_STATE.isMasterView = true;
      APP_STATE.p1Name = target.p1 || "Pemain 1";
      APP_STATE.p2Name = target.p2 || "Pemain 2";
      APP_STATE.p1Answers = { ...(target.p1Answers || {}) };
      APP_STATE.p2Answers = { ...(target.p2Answers || {}) };
      APP_STATE.p1Guesses = { ...(target.p1Guesses || {}) };
      APP_STATE.p2Guesses = { ...(target.p2Guesses || {}) };
      APP_STATE.phase = "report";
      APP_STATE.reviewFilter = "all";
      renderFullReport();
      switchScreen("screen-report");
      showToast("🏆 Membuka Rapor Gabungan Lintas Babak!");
    } catch (e) {
      showToast("⚠️ Gagal memuat rapor gabungan.");
    }
  },

  goHome() {
    APP_STATE.isMasterView = false;
    switchScreen("screen-home");
    updateSavedBannerVisibility();
  },

  toggleSound() {
    APP_STATE.soundOn = !APP_STATE.soundOn;
    const btn = document.getElementById("sound-toggle-btn");
    if (btn) btn.innerHTML = APP_STATE.soundOn
      ? `<span class="btn-icon">🔊</span> Suara: ON`
      : `<span class="btn-icon">🔇</span> Suara: OFF`;
  },

  openCodeModal() {
    document.getElementById("code-modal").classList.remove("hidden");
  },

  closeCodeModal() {
    document.getElementById("code-modal").classList.add("hidden");
  },

  loadManualCode() {
    const raw = document.getElementById("manual-code-input").value;
    const data = decodePayload(raw);
    if (!data || !data.a1) {
      showToast("⚠️ Tautan, kode sesi, atau JSON tidak valid!");
      return;
    }
    this.closeCodeModal();
    applyIncomingPayload(data);
    showToast("💌 Sesi pasangan berhasil dimuat!");
  },

  startDeck(deckId, forceRestart = false) {
    const p1 = document.getElementById("p1-name-input").value.trim() || "Pemain 1";
    const passPlay = document.getElementById("pass-and-play-toggle").checked;
    const targetDeckId = Number(deckId);

    if (!forceRestart) {
      const slotKey = getSessionSlotKey({ deckId: targetDeckId, passAndPlay: passPlay });
      const sessions = readSavedSessions();
      const existing = sessions[slotKey];
      if (isUnfinishedDraftWithProgress(existing)) {
        showDraftConflictModal(slotKey, existing, () => this.startDeck(targetDeckId, true));
        return;
      }
    }

    APP_STATE.deckId = targetDeckId;
    APP_STATE.isMasterView = false;
    APP_STATE.p1Name = p1;
    APP_STATE.p2Name = passPlay ? "Pemain 2" : "";
    APP_STATE.passAndPlay = passPlay;
    APP_STATE.p1Answers = {};
    APP_STATE.p2Answers = {};
    APP_STATE.p1Guesses = {};
    APP_STATE.p2Guesses = {};
    APP_STATE.phase = "p1_main";
    APP_STATE.qIndex = 0;
    APP_STATE.empathyIndex = 0;
    APP_STATE.empathyIds = pickEmpathyQuestions(getDeckQuestions(APP_STATE.deckId));

    playTone(600, 0.06);
    saveAutoProgress();
    renderCurrentQuestion();
    switchScreen("screen-quiz");
  },

  startPlayer2Quiz() {
    const p2 = document.getElementById("p2-name-input").value.trim() || "Pemain 2";
    APP_STATE.p2Name = p2;
    APP_STATE.isMasterView = false;
    APP_STATE.p2Answers = {};
    APP_STATE.p2Guesses = {};
    APP_STATE.p1Guesses = {};
    APP_STATE.phase = "p2_main";
    APP_STATE.qIndex = 0;
    APP_STATE.empathyIndex = 0;
    APP_STATE.empathyIds = pickEmpathyQuestions(getDeckQuestions(APP_STATE.deckId));

    playTone(600, 0.06);
    saveAutoProgress();
    renderCurrentQuestion();
    switchScreen("screen-quiz");
  },

  prevQuestion() {
    const ctx = getActiveQuestionContext();
    if (ctx && ctx.index > 0) {
      if (ctx.isEmpathy) APP_STATE.empathyIndex--;
      else APP_STATE.qIndex--;
      renderCurrentQuestion();
    }
  },

  nextQuestion() {
    const ctx = getActiveQuestionContext();
    if (!ctx) return;
    const q = ctx.list[ctx.index];

    if (q.type === "slider100") {
      const vals = ctx.store[q.id] || [];
      const sum = vals.reduce((a, b) => a + b, 0);
      if (sum !== 100) {
        showToast("⚠️ Total alokasi slider harus pas 100% dulu ya!");
        return;
      }
    }

    if (ctx.store[q.id] === undefined) {
      ctx.store[q.id] = null;
      showToast("⏭️ Pertanyaan dilewati");
    }
    advanceQuestion();
  },

  handoffPlayer2Now() {
    APP_STATE.passAndPlay = true;
    openHandoffModal("p2_main");
  },

  confirmHandoffPlayer2() {
    document.getElementById("handoff-modal").classList.add("hidden");
    if (APP_STATE.handoffMode === "p2_main") {
      const inputVal = document.getElementById("handoff-p2-input").value.trim();
      APP_STATE.p2Name = inputVal || APP_STATE.p2Name || "Pemain 2";
      APP_STATE.p2Answers = {};
      APP_STATE.p2Guesses = {};
      APP_STATE.phase = "p2_main";
      APP_STATE.qIndex = 0;
      APP_STATE.empathyIds = pickEmpathyQuestions(getDeckQuestions(APP_STATE.deckId));
    } else {
      APP_STATE.phase = "p1_empathy";
      APP_STATE.empathyIndex = 0;
    }
    saveAutoProgress();
    renderCurrentQuestion();
    switchScreen("screen-quiz");
  },

  startP1EmpathyRound() {
    if (APP_STATE.empathyIds.length === 0) {
      APP_STATE.empathyIds = pickEmpathyQuestions(getDeckQuestions(APP_STATE.deckId));
    }
    APP_STATE.phase = "p1_empathy";
    APP_STATE.empathyIndex = 0;
    renderCurrentQuestion();
    switchScreen("screen-quiz");
  },

  copyShareLink() {
    const url = document.getElementById("share-url-input").value;
    navigator.clipboard?.writeText(url);
    showToast("✅ Link undangan berhasil disalin!");
  },

  copySessionCode() {
    const code = document.getElementById("share-raw-code").value;
    navigator.clipboard?.writeText(code);
    showToast("📋 Kode sesi berhasil disalin!");
  },

  copyFinalReportLink() {
    const url = buildSessionUrl(true, false);
    navigator.clipboard?.writeText(url);
    showToast("🔗 Link rapor lengkap berhasil disalin!");
  },

  exportReportJSON() {
    const blob = new Blob([JSON.stringify(APP_STATE, null, 2)], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `HeartSync_${APP_STATE.p1Name || "P1"}_${APP_STATE.p2Name || "P2"}.json`;
    a.click();
    showToast("📦 File Backup JSON berhasil diunduh!");
  },

  exportPDF() {
    if (APP_STATE.lastEval) buildPrintDossier(APP_STATE.lastEval);
    window.print();
  },

  filterComparison(filterType, btnEl) {
    document.querySelectorAll(".filter-btn").forEach(b => b.classList.remove("active"));
    if (btnEl) btnEl.classList.add("active");
    APP_STATE.reviewFilter = filterType;
    if (APP_STATE.lastEval) renderComparisonList(APP_STATE.lastEval, filterType);
  },

  resumeSavedSession(slotKey = null) {
    try {
      const sessions = readSavedSessions();
      let chosen = slotKey ? sessions[slotKey] : null;
      if (!chosen) {
        const { displayList } = getSortedSavedSessions(sessions);
        chosen = displayList[0]?.snap || null;
      }
      if (!chosen) return;

      const cleanSnap = { ...chosen };
      delete cleanSnap.slotKey;
      delete cleanSnap.updatedAt;
      Object.assign(APP_STATE, cleanSnap);
      APP_STATE.isMasterView = false;

      const p1Inp = document.getElementById("p1-name-input");
      if (p1Inp && APP_STATE.p1Name) p1Inp.value = APP_STATE.p1Name;
      const ppToggle = document.getElementById("pass-and-play-toggle");
      if (ppToggle && typeof APP_STATE.passAndPlay === "boolean") ppToggle.checked = APP_STATE.passAndPlay;

      if (APP_STATE.phase === "report") {
        renderFullReport();
        switchScreen("screen-report");
      } else if (APP_STATE.phase === "share") {
        openShareScreen();
      } else {
        renderCurrentQuestion();
        switchScreen("screen-quiz");
      }
    } catch (e) {}
  },

  clearSavedSession(skipConfirm = false, targetKey = null) {
    const onHome = Boolean(document.getElementById("screen-home")?.classList.contains("active"));
    const effectiveTarget = targetKey
      ? targetKey
      : (!skipConfirm && !onHome ? getSessionSlotKey(APP_STATE) : "__ALL__");

    if (effectiveTarget !== "__ALL__") {
      const sessions = readSavedSessions();
      const targetSnap = sessions[effectiveTarget];
      if (!skipConfirm) {
        const deckTitle = (DECKS_META.find((d) => d.id === Number(targetSnap?.deckId)) || DECKS_META[0]).title;
        const ok = confirm(`Hapus progres sesi "${deckTitle}"? Progres babak lain tetap aman.`);
        if (!ok) return;
      }

      delete sessions[effectiveTarget];
      writeSavedSessions(sessions);

      const { allEntries } = getSortedSavedSessions(sessions);
      try {
        if (allEntries.length === 0) localStorage.removeItem(STORAGE_KEY);
        else localStorage.setItem(STORAGE_KEY, JSON.stringify(allEntries[0].snap));
      } catch (e) {}

      const matchesActive = getSessionSlotKey(APP_STATE) === effectiveTarget;
      if (matchesActive || !onHome) {
        APP_STATE.p1Answers = {};
        APP_STATE.p2Answers = {};
        APP_STATE.p1Guesses = {};
        APP_STATE.p2Guesses = {};
        APP_STATE.phase = "home";
        APP_STATE.qIndex = 0;
        APP_STATE.empathyIndex = 0;
        APP_STATE.empathyIds = [];
        if (!onHome) switchScreen("screen-home");
      }

      updateSavedBannerVisibility();
      showToast("🗑️ Sesi babak dihapus.");
      return;
    }

    if (!skipConfirm) {
      const ok = confirm("Yakin ingin menghapus seluruh progres sesi yang tersimpan di browser ini?");
      if (!ok) return;
    }
    try {
      localStorage.removeItem(STORAGE_KEY);
      localStorage.setItem(SESSIONS_STORAGE_KEY, "{}");
    } catch (e) {}

    Object.assign(APP_STATE, {
      deckId: 1,
      passAndPlay: false,
      isMasterView: false,
      p1Name: "",
      p2Name: "",
      p1Answers: {},
      p2Answers: {},
      p1Guesses: {},
      p2Guesses: {},
      phase: "home",
      qIndex: 0,
      empathyIndex: 0,
      empathyIds: [],
      reviewFilter: "all",
      lastEval: null
    });

    if (window.location.search.includes("s=")) {
      const cleanUrl = window.location.origin && window.location.origin !== "null"
        ? window.location.origin + window.location.pathname
        : window.location.href.split("?")[0];
      window.history.replaceState({}, document.title, cleanUrl);
    }

    document.getElementById("p1-name-input").value = "";
    document.getElementById("p2-name-input").value = "";
    document.getElementById("handoff-p2-input").value = "";
    document.getElementById("pass-and-play-toggle").checked = false;
    updateSavedBannerVisibility();
    switchScreen("screen-home");
    showToast("🗑️ Sesi tersimpan berhasil dihapus!");
  }
};

window.app = app;

// ---------- Boot ----------
document.addEventListener("DOMContentLoaded", () => {
  renderHeroMiniHeart();
  renderDecksGrid();

  const params = new URLSearchParams(window.location.search);
  const sParam = params.get("s");
  if (sParam) {
    const data = decodePayload(sParam);
    if (data && data.a1) {
      applyIncomingPayload(data);
    }
  }
  updateSavedBannerVisibility();

  if (params.get("selftest") === "1") {
    setTimeout(() => runSelfDiagnostic(), 250);
  }

  document.addEventListener("keydown", (e) => {
    const quizActive = document.getElementById("screen-quiz").classList.contains("active");
    if (!quizActive) return;
    if (["INPUT", "TEXTAREA"].includes(document.activeElement?.tagName)) return;

    const ctx = getActiveQuestionContext();
    const q = ctx?.list?.[ctx.index];
    if (!q) return;

    if (q.type === "dilemma") {
      if (e.key === "1" || e.key.toLowerCase() === "a") selectSingleAnswer("A", true);
      if (e.key === "2" || e.key.toLowerCase() === "b") selectSingleAnswer("B", true);
    } else if (q.type === "mental_load") {
      if (e.key === "1") selectSingleAnswer("A", true);
      if (e.key === "2") selectSingleAnswer("B", true);
      if (e.key === "3") selectSingleAnswer("C", true);
    } else if (["alignment", "trait", "apology", "money_script", "social_battery"].includes(q.type)) {
      if (e.key === "1") selectSingleAnswer("2", true);
      if (e.key === "2") selectSingleAnswer("1", true);
      if (e.key === "3") selectSingleAnswer("0", true);
    }
  });
});