/* HeartSync — Mode Date Night Cards (MVP + Intip Jawaban Lama)
 * Read-only terhadap APP_STATE, questions.js, dan heartsync_master_v28.
 * Menyimpan pool kartu yang sudah keluar secara terpisah di heartsync_cards_seen_v1.
 */
(function () {
  "use strict";
  if (window.hsCards) return;

  const MASTER_STORAGE_KEY = "heartsync_master_v28";
  const SEEN_STORAGE_KEY = "heartsync_cards_seen_v1";
  const DEFAULT_TIMER_SEC = 120;

  const state = {
    mode: "all", // "all" | "diff" | "deck"
    deckId: 1,
    pairKey: "",
    pairs: [],
    currentId: null,
    history: [], // array of question IDs visited in this open session
    histPos: -1,
    revealed: false,
    exhausted: false,
    timerSec: DEFAULT_TIMER_SEC,
    timerRunning: false,
    timerDone: false,
    timerHandle: null,
    audioCtx: null,
    prevOverflow: ""
  };

  // ---------- Helpers ----------
  function esc(str) {
    return String(str ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function getQuestions() {
    return typeof QUESTIONS_DB !== "undefined" && Array.isArray(QUESTIONS_DB) ? QUESTIONS_DB : [];
  }

  function getQuestionById(id) {
    const num = Number(id);
    return getQuestions().find((q) => Number(q.id) === num) || null;
  }

  function getDecks() {
    if (typeof DECKS_META === "undefined" || !Array.isArray(DECKS_META)) return [];
    return DECKS_META.filter((d) => Number(d.id) !== 0);
  }

  function getDeckMeta(deckId) {
    return getDecks().find((d) => Number(d.id) === Number(deckId)) || {
      id: Number(deckId),
      title: `Babak ${deckId}`,
      icon: "💬"
    };
  }

  function readSeenMap() {
    try {
      const raw = localStorage.getItem(SEEN_STORAGE_KEY);
      if (!raw) return {};
      const parsed = JSON.parse(raw);
      return parsed && typeof parsed === "object" && !Array.isArray(parsed) ? parsed : {};
    } catch (e) {
      return {};
    }
  }

  function writeSeenMap(mapObj) {
    try {
      localStorage.setItem(SEEN_STORAGE_KEY, JSON.stringify(mapObj));
    } catch (e) {}
  }

  function getSeenKey() {
    const pairPart = state.pairKey ? state.pairKey.replace(/[^a-z0-9|_-]/gi, "") : "none";
    if (state.mode === "diff") return `diff__${pairPart}`;
    if (state.mode === "deck") return `deck_${state.deckId}`;
    return "all";
  }

  function getSeenIds(key) {
    const map = readSeenMap();
    const arr = map[key];
    return Array.isArray(arr) ? arr.map(Number) : [];
  }

  function markSeen(key, qId) {
    const map = readSeenMap();
    const set = new Set(Array.isArray(map[key]) ? map[key].map(Number) : []);
    set.add(Number(qId));
    map[key] = Array.from(set);
    writeSeenMap(map);
  }

  function clearSeen(key) {
    const map = readSeenMap();
    delete map[key];
    writeSeenMap(map);
  }

  function readMasterPairs() {
    try {
      const raw = localStorage.getItem(MASTER_STORAGE_KEY);
      if (!raw) return [];
      const store = JSON.parse(raw);
      if (!store || typeof store !== "object") return [];

      return Object.entries(store)
        .filter(([, entry]) => entry && typeof entry === "object")
        .map(([key, entry]) => {
          const p1Answers = entry.p1Answers && typeof entry.p1Answers === "object" ? entry.p1Answers : {};
          const p2Answers = entry.p2Answers && typeof entry.p2Answers === "object" ? entry.p2Answers : {};
          let lastUpdated = 0;
          if (entry.decks && typeof entry.decks === "object") {
            Object.values(entry.decks).forEach((d) => {
              const ts = d && d.updatedAt ? new Date(d.updatedAt).getTime() : 0;
              if (Number.isFinite(ts) && ts > lastUpdated) lastUpdated = ts;
            });
          }
          const qs = getQuestions();
          let answeredBoth = 0;
          qs.forEach((q) => {
            const k = String(q.id);
            if (hasVal(p1Answers[k]) && hasVal(p2Answers[k])) answeredBoth++;
          });
          return {
            key,
            p1: String(entry.p1 || "Pemain 1"),
            p2: String(entry.p2 || "Pemain 2"),
            p1Answers,
            p2Answers,
            lastUpdated,
            answeredBoth
          };
        })
        .filter((p) => Object.keys(p.p1Answers).length > 0 || Object.keys(p.p2Answers).length > 0)
        .sort((a, b) => (b.lastUpdated - a.lastUpdated) || (b.answeredBoth - a.answeredBoth));
    } catch (e) {
      return [];
    }
  }

  function getActivePair() {
    if (!state.pairs.length) return null;
    return state.pairs.find((p) => p.key === state.pairKey) || state.pairs[0];
  }

  function hasVal(v) {
    return v !== undefined && v !== null && v !== "";
  }

  function parseDealbreaker(v) {
    if (v && typeof v === "object") {
      return { att: String(v.att ?? "1"), weight: String(v.weight ?? "K") };
    }
    return { att: String(v ?? "1"), weight: "K" };
  }

  function classifyPair(q, v1, v2) {
    const has1 = hasVal(v1);
    const has2 = hasVal(v2);
    if (!has1 && !has2) return { status: "skipped", label: "Belum Dijawab", cls: "is-partial" };
    if (!has1 || !has2) return { status: "partial", label: "Baru 1 Pemain", cls: "is-partial" };

    if (q.type === "dealbreaker") {
      const a = parseDealbreaker(v1);
      const b = parseDealbreaker(v2);
      if (a.att === b.att) return { status: "aligned", label: "💖 Selaras", cls: "is-aligned" };
      if (a.weight === "M" || b.weight === "M") {
        return { status: "redline", label: "🚨 Red Line", cls: "is-redline" };
      }
      if (Math.abs(Number(a.att) - Number(b.att)) >= 2) {
        return { status: "clash", label: "⚠️ Berbeda", cls: "is-clash" };
      }
      return { status: "compromise", label: "🤝 Kompromi", cls: "is-compromise" };
    }

    if (q.type === "dilemma") {
      return String(v1) === String(v2)
        ? { status: "aligned", label: "💖 Sama", cls: "is-aligned" }
        : { status: "clash", label: "⚠️ Berbeda", cls: "is-clash" };
    }

    if (q.type === "mental_load") {
      // Pada mental_load: A = pegang penuh diri sendiri, C = pegang penuh pasangan, B = bagi rata
      const t1 = v1 === "A" ? "p1" : (v1 === "C" ? "p2" : "both");
      const t2 = v2 === "A" ? "p2" : (v2 === "C" ? "p1" : "both");
      if (t1 === t2) return { status: "aligned", label: "💖 Selaras", cls: "is-aligned" };
      if (t1 === "both" || t2 === "both") return { status: "compromise", label: "🤝 Kompromi", cls: "is-compromise" };
      return { status: "clash", label: "⚠️ Berbeda", cls: "is-clash" };
    }

    if (q.type === "ranking") {
      if (!Array.isArray(v1) || !Array.isArray(v2) || !v1.length || !v2.length) {
        return { status: "skipped", label: "Belum Lengkap", cls: "is-partial" };
      }
      const exact = v1.length === v2.length && v1.every((x, i) => x === v2[i]);
      if (exact || (v1[0] === v2[0] && v1[1] === v2[1])) {
        return { status: "aligned", label: "💖 Mirip Banget", cls: "is-aligned" };
      }
      if (v1[0] === v2[0]) {
        return { status: "compromise", label: "🤝 Prioritas #1 Sama", cls: "is-compromise" };
      }
      return { status: "clash", label: "⚠️ Prioritas Beda", cls: "is-clash" };
    }

    if (q.type === "slider100") {
      if (!Array.isArray(v1) || !Array.isArray(v2) || !Array.isArray(q.buckets)) {
        return { status: "skipped", label: "Belum Lengkap", cls: "is-partial" };
      }
      let maxDiff = 0;
      q.buckets.forEach((_, i) => {
        const d = Math.abs(Number(v1[i] ?? 0) - Number(v2[i] ?? 0));
        if (d > maxDiff) maxDiff = d;
      });
      if (maxDiff <= 10) return { status: "aligned", label: "💖 Selaras", cls: "is-aligned" };
      if (maxDiff <= 20) return { status: "compromise", label: "🤝 Beda Tipis", cls: "is-compromise" };
      return { status: "clash", label: "⚠️ Beda Alokasi", cls: "is-clash" };
    }

    const diff = Math.abs(Number(v1) - Number(v2));
    if (!Number.isFinite(diff)) return { status: "skipped", label: "Belum Dijawab", cls: "is-partial" };
    if (diff === 0) return { status: "aligned", label: "💖 Sama 100%", cls: "is-aligned" };
    if (diff === 1) return { status: "compromise", label: "🤝 Kompromi", cls: "is-compromise" };
    return { status: "clash", label: "⚠️ Berlawanan", cls: "is-clash" };
  }

  function formatAnswerText(q, val, selfName, partnerName) {
    if (!hasVal(val)) return "⏭️ Dilewati / belum diisi";
    if (q.type === "dilemma") {
      return val === "A" ? `Opsi A: ${q.optionA}` : `Opsi B: ${q.optionB}`;
    }
    if (q.type === "mental_load") {
      if (val === "A") return `🙋 Pegang Penuh ${selfName}`;
      if (val === "C") return `💑 Pegang Penuh ${partnerName}`;
      return "🤝 Bagi Rata";
    }
    if (q.type === "dealbreaker") {
      const obj = parseDealbreaker(val);
      const attStr = obj.att === "2" ? "Setuju / Wajib" : (obj.att === "1" ? "Kondisional" : "Tidak Setuju");
      const wStr = obj.weight === "M" ? "🚨 MUTLAK" : "🤝 Kompromi";
      return `${attStr} (${wStr})`;
    }
    if (q.type === "ranking") {
      const arr = Array.isArray(val) ? val : [];
      if (!arr.length) return "⏭️ Dilewati";
      return arr.map((id, i) => {
        const it = Array.isArray(q.items) ? q.items.find((x) => x.id === id) : null;
        return `#${i + 1} ${it ? it.label : id}`;
      }).join(" · ");
    }
    if (q.type === "slider100") {
      const arr = Array.isArray(val) ? val : [];
      if (!Array.isArray(q.buckets)) return "⏭️ Dilewati";
      return q.buckets.map((b, i) => `${b.label.split(" (")[0]}: ${arr[i] ?? 0}%`).join(" · ");
    }
    const s = String(val);
    if (s === "2") return "💖 Setuju Banget";
    if (s === "1") return "🤔 Ragu / Netral";
    return "🙅 Tidak Setuju";
  }

  function getDiffItemsForPair(pair) {
    if (!pair) return [];
    const redlines = [];
    const clashes = [];
    const compromises = [];
    getQuestions().forEach((q) => {
      const k = String(q.id);
      const v1 = pair.p1Answers[k];
      const v2 = pair.p2Answers[k];
      const res = classifyPair(q, v1, v2);
      if (res.status === "redline") redlines.push(q);
      else if (res.status === "clash") clashes.push(q);
      else if (res.status === "compromise") compromises.push(q);
    });
    return [...redlines, ...clashes, ...compromises];
  }

  function getPoolQuestions() {
    const qs = getQuestions();
    if (state.mode === "diff") {
      return getDiffItemsForPair(getActivePair());
    }
    if (state.mode === "deck") {
      return qs.filter((q) => Number(q.deck) === Number(state.deckId));
    }
    return qs;
  }

  function getTypeBadge(type) {
    const map = {
      alignment: "Alignment",
      trait: "Pola & Trait",
      apology: "Apology Language",
      money_script: "Money Script",
      social_battery: "Baterai Sosial",
      mental_load: "Mental Load",
      dealbreaker: "Red Line / Batasan",
      dilemma: "Dilema A vs B",
      ranking: "Ranking Prioritas",
      slider100: "Slider 100%"
    };
    return map[type] || "Diskusi";
  }

  function getNuanceLabel(q) {
    return q.dealLabel || q.areaLabel || q.traitLabel || q.apologyStyle || q.moneyTrait || q.socialTrait || "";
  }

  function formatTimer(sec) {
    const s = Math.max(0, Number(sec) || 0);
    const mm = String(Math.floor(s / 60)).padStart(2, "0");
    const ss = String(s % 60).padStart(2, "0");
    return `${mm}:${ss}`;
  }

  function playGentleChime() {
    try {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return;
      if (!state.audioCtx) state.audioCtx = new Ctx();
      const ctx = state.audioCtx;
      if (ctx.state === "suspended") ctx.resume().catch(() => {});
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(528, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(660, ctx.currentTime + 0.18);
      gain.gain.setValueAtTime(0.001, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.08, ctx.currentTime + 0.04);
      gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.65);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.7);
    } catch (e) {}
  }

  function stopTimer(reset = false) {
    if (state.timerHandle) {
      clearInterval(state.timerHandle);
      state.timerHandle = null;
    }
    state.timerRunning = false;
    if (reset) {
      state.timerSec = DEFAULT_TIMER_SEC;
      state.timerDone = false;
    }
  }

  function toggleTimer() {
    if (state.timerRunning) {
      stopTimer(false);
      renderTimerUI();
      return;
    }
    if (state.timerDone || state.timerSec <= 0) {
      state.timerSec = DEFAULT_TIMER_SEC;
      state.timerDone = false;
    }
    state.timerRunning = true;
    renderTimerUI();
    state.timerHandle = setInterval(() => {
      state.timerSec = Math.max(0, state.timerSec - 1);
      if (state.timerSec <= 0) {
        stopTimer(false);
        state.timerDone = true;
        playGentleChime();
      }
      renderTimerUI();
    }, 1000);
  }

  // ---------- Styles ----------
  function injectStyles() {
    if (document.getElementById("hs-cards-style")) return;
    const style = document.createElement("style");
    style.id = "hs-cards-style";
    style.textContent = `
      body.hs-cards-open { overflow: hidden !important; }
      .hs-cards-entry-bar {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        justify-content: space-between;
        gap: 14px;
        margin: 18px 0 8px;
        padding: 16px 20px;
        border-radius: 18px;
        background: linear-gradient(135deg, #fff1f2 0%, #fdf4ff 55%, #eff6ff 100%);
        border: 1.5px solid #fecdd3;
        box-shadow: 0 10px 26px rgba(225, 29, 72, 0.08);
      }
      .hs-cards-entry-info { display: flex; align-items: center; gap: 12px; min-width: 220px; flex: 1 1 280px; }
      .hs-cards-entry-emoji {
        width: 44px; height: 44px; border-radius: 14px; flex-shrink: 0;
        display: flex; align-items: center; justify-content: center; font-size: 22px;
        background: #fff; border: 1px solid #fecdd3; box-shadow: 0 4px 12px rgba(225,29,72,0.1);
      }
      .hs-cards-entry-info strong { display: block; font-size: 0.98rem; color: #0f172a; margin-bottom: 2px; }
      .hs-cards-entry-info p { margin: 0; font-size: 0.84rem; color: #475569; line-height: 1.4; }
      .hs-cards-entry-actions { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; }
      .hs-cards-entry-pill {
        font-size: 0.74rem; font-weight: 700; padding: 4px 10px; border-radius: 999px;
        background: #fff; color: #be123c; border: 1px solid #fecdd3;
      }
      .hs-cards-backdrop {
        position: fixed; inset: 0; z-index: 9500;
        background: rgba(15, 23, 42, 0.62); backdrop-filter: blur(6px);
        display: flex; align-items: center; justify-content: center; padding: 14px;
      }
      .hs-cards-backdrop.hidden { display: none; }
      .hs-cards-modal {
        width: 100%; max-width: 680px; max-height: 92dvh; overflow-y: auto;
        background: linear-gradient(180deg, #fffafb 0%, #ffffff 100%);
        border: 1.5px solid #fecdd3; border-radius: 24px;
        padding: 20px; box-shadow: 0 28px 70px rgba(15, 23, 42, 0.34);
        font-family: "Plus Jakarta Sans", system-ui, -apple-system, sans-serif;
        color: #1e293b;
      }
      .hs-cards-head {
        display: flex; align-items: flex-start; justify-content: space-between; gap: 12px;
        margin-bottom: 14px;
      }
      .hs-cards-title {
        margin: 0; font-family: "Fraunces", Georgia, serif; font-size: 1.45rem;
        line-height: 1.2; color: #881337;
      }
      .hs-cards-sub { margin: 3px 0 0; font-size: 0.82rem; color: #64748b; }
      .hs-cards-close {
        width: 36px; height: 36px; border-radius: 999px; border: 1px solid #e2e8f0;
        background: #fff; color: #475569; font-size: 1.25rem; cursor: pointer;
        display: inline-flex; align-items: center; justify-content: center; flex-shrink: 0;
      }
      .hs-cards-close:hover { background: #fff1f2; color: #be123c; border-color: #fecdd3; }
      .hs-cards-controls {
        display: flex; flex-wrap: wrap; align-items: center; gap: 8px; margin-bottom: 10px;
      }
      .hs-cards-pill-btn {
        border: 1.5px solid #e2e8f0; background: #fff; color: #334155;
        padding: 7px 12px; border-radius: 999px; font-size: 0.8rem; font-weight: 700;
        cursor: pointer; transition: all 0.15s ease;
      }
      .hs-cards-pill-btn:hover:not(:disabled) { border-color: #fb7185; color: #be123c; }
      .hs-cards-pill-btn.active {
        background: #e11d48; border-color: #e11d48; color: #fff;
        box-shadow: 0 4px 12px rgba(225, 29, 72, 0.25);
      }
      .hs-cards-pill-btn:disabled { opacity: 0.48; cursor: not-allowed; }
      .hs-cards-select {
        border: 1.5px solid #e2e8f0; background: #fff; color: #334155;
        padding: 7px 10px; border-radius: 10px; font-size: 0.8rem; font-weight: 600;
        max-width: 100%; flex: 1 1 180px;
      }
      .hs-cards-meta-row {
        display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between;
        gap: 8px; font-size: 0.78rem; color: #64748b; margin-bottom: 12px;
      }
      .hs-cards-card {
        background: #fff; border: 1.5px solid #fecdd3; border-radius: 20px;
        padding: 24px 22px; min-height: 250px;
        box-shadow: 0 12px 30px rgba(225, 29, 72, 0.08);
        display: flex; flex-direction: column; gap: 16px;
        transition: transform 0.18s ease, opacity 0.18s ease;
      }
      .hs-cards-card.anim-in { opacity: 0.4; transform: translateY(6px); }
      .hs-cards-card-top {
        display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 8px;
      }
      .hs-cards-tag {
        display: inline-flex; align-items: center; gap: 4px;
        padding: 4px 10px; border-radius: 999px; font-size: 0.73rem; font-weight: 700;
        background: #fff1f2; color: #be123c; border: 1px solid #fecdd3;
      }
      .hs-cards-tag.is-type { background: #f5f3ff; color: #6d28d9; border-color: #ddd6fe; }
      .hs-cards-tag.is-nuance { background: #fef3c7; color: #92400e; border-color: #fde68a; }
      .hs-cards-q {
        margin: 0; font-family: "Fraunces", Georgia, serif;
        font-size: clamp(1.18rem, 2.8vw, 1.58rem); line-height: 1.42; color: #0f172a;
      }
      .hs-cards-prompts {
        background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 14px;
        padding: 12px 14px; font-size: 0.84rem; color: #334155; line-height: 1.5;
      }
      .hs-cards-prompts-title {
        font-size: 0.72rem; font-weight: 800; letter-spacing: 0.04em; text-transform: uppercase;
        color: #64748b; margin-bottom: 6px;
      }
      .hs-cards-dilemma-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; }
      .hs-cards-dilemma-box {
        background: #fff; border: 1px solid #e2e8f0; border-radius: 10px; padding: 9px 11px;
        font-size: 0.82rem; line-height: 1.42;
      }
      .hs-cards-chip-list { display: flex; flex-wrap: wrap; gap: 6px; }
      .hs-cards-chip {
        display: inline-flex; align-items: center; gap: 5px;
        background: #fff; border: 1px solid #e2e8f0; border-radius: 999px;
        padding: 4px 10px; font-size: 0.78rem; font-weight: 600; color: #334155;
      }
      .hs-cards-dot { width: 9px; height: 9px; border-radius: 999px; display: inline-block; flex-shrink: 0; }
      .hs-cards-timer-row {
        display: flex; flex-wrap: wrap; align-items: center; gap: 8px;
      }
      .hs-cards-timer-btn {
        border: 1px solid #cbd5e1; background: #fff; color: #334155;
        padding: 6px 12px; border-radius: 999px; font-size: 0.8rem; font-weight: 700;
        cursor: pointer; font-variant-numeric: tabular-nums;
      }
      .hs-cards-timer-btn.running { background: #fdf2f8; border-color: #f472b6; color: #be185d; }
      .hs-cards-timer-btn.done { background: #fef3c7; border-color: #f59e0b; color: #92400e; }
      .hs-cards-timer-note { font-size: 0.78rem; color: #b45309; font-weight: 700; }
      .hs-cards-peek-wrap {
        border-top: 1px dashed #fecdd3; padding-top: 14px;
        display: flex; flex-direction: column; gap: 10px;
      }
      .hs-cards-peek-btn {
        align-self: flex-start; border: 1.5px solid #fda4af; background: #fff1f2; color: #be123c;
        padding: 8px 14px; border-radius: 12px; font-size: 0.82rem; font-weight: 700; cursor: pointer;
      }
      .hs-cards-peek-btn:hover { background: #ffe4e6; }
      .hs-cards-peek-panel {
        background: #fff8f9; border: 1px solid #fecdd3; border-radius: 14px; padding: 12px;
      }
      .hs-cards-peek-panel.hidden { display: none; }
      .hs-cards-status-pill {
        display: inline-flex; padding: 3px 9px; border-radius: 999px;
        font-size: 0.73rem; font-weight: 800; margin-bottom: 8px;
      }
      .hs-cards-status-pill.is-redline { background: #fee2e2; color: #991b1b; }
      .hs-cards-status-pill.is-clash { background: #ffedd5; color: #9a3412; }
      .hs-cards-status-pill.is-compromise { background: #f3e8ff; color: #6b21a8; }
      .hs-cards-status-pill.is-aligned { background: #d1fae5; color: #065f46; }
      .hs-cards-status-pill.is-partial { background: #e0f2fe; color: #075985; }
      .hs-cards-ans-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; }
      .hs-cards-ans-box {
        background: #fff; border: 1px solid #f1f5f9; border-radius: 10px; padding: 9px 11px;
        font-size: 0.82rem; line-height: 1.4;
      }
      .hs-cards-ans-box span { display: block; font-size: 0.71rem; font-weight: 700; color: #64748b; margin-bottom: 3px; }
      .hs-cards-ans-box strong { color: #0f172a; font-weight: 600; }
      .hs-cards-foot {
        display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between;
        gap: 8px; margin-top: 14px;
      }
      .hs-cards-empty {
        text-align: center; padding: 34px 16px; color: #475569;
        display: flex; flex-direction: column; align-items: center; gap: 10px;
      }
      .hs-cards-empty-emoji { font-size: 40px; }
      .hs-cards-empty h4 { margin: 0; font-size: 1.05rem; color: #0f172a; }
      .hs-cards-empty p { margin: 0; font-size: 0.86rem; max-width: 400px; line-height: 1.5; }
      .hs-cards-hint { margin: 10px 0 0; font-size: 0.72rem; color: #94a3b8; text-align: center; }
      @media (max-width: 560px) {
        .hs-cards-modal { padding: 15px; border-radius: 18px; }
        .hs-cards-card { padding: 18px 15px; }
        .hs-cards-dilemma-grid, .hs-cards-ans-grid { grid-template-columns: 1fr; }
        .hs-cards-foot .btn { flex: 1 1 auto; justify-content: center; }
      }
    `;
    document.head.appendChild(style);
  }

  // ---------- Modal DOM ----------
  function ensureModal() {
    let backdrop = document.getElementById("hs-cards-backdrop");
    if (backdrop) return backdrop;

    backdrop = document.createElement("div");
    backdrop.id = "hs-cards-backdrop";
    backdrop.className = "hs-cards-backdrop hidden no-print";
    backdrop.setAttribute("role", "dialog");
    backdrop.setAttribute("aria-modal", "true");
    backdrop.setAttribute("aria-label", "Mode Date Night Cards");

    backdrop.innerHTML = `
      <div class="hs-cards-modal">
        <div class="hs-cards-head">
          <div>
            <h3 class="hs-cards-title">🃏 Mode Date Night Cards</h3>
            <p class="hs-cards-sub">Obrolan santai tanpa skor · jawaban lama tersembunyi sampai diintip</p>
          </div>
          <button type="button" class="hs-cards-close" id="hs-cards-close-btn" aria-label="Tutup">&times;</button>
        </div>

        <div class="hs-cards-controls">
          <button type="button" class="hs-cards-pill-btn" id="hs-cards-mode-all">🎲 Acak Semua</button>
          <button type="button" class="hs-cards-pill-btn" id="hs-cards-mode-diff">🚨 Khusus Beda &amp; Red Line</button>
          <select class="hs-cards-select" id="hs-cards-deck-select" aria-label="Pilih babak kartu"></select>
          <select class="hs-cards-select" id="hs-cards-pair-select" aria-label="Pilih riwayat pasangan" style="display:none;"></select>
        </div>

        <div class="hs-cards-meta-row">
          <span id="hs-cards-progress-text">Siap mengocok kartu...</span>
          <span id="hs-cards-pair-note"></span>
        </div>

        <div class="hs-cards-card" id="hs-cards-stage"></div>

        <div class="hs-cards-foot">
          <button type="button" class="btn btn-secondary btn-sm" id="hs-cards-prev-btn">&larr; Sebelumnya</button>
          <button type="button" class="btn btn-ghost btn-sm" id="hs-cards-reshuffle-btn">🔀 Kocok Ulang</button>
          <button type="button" class="btn btn-primary btn-sm" id="hs-cards-next-btn">Kartu Berikutnya &rarr;</button>
        </div>

        <p class="hs-cards-hint">Tips: tekan ← / → / Spasi untuk pindah kartu · Esc untuk menutup</p>
      </div>
    `;

    document.body.appendChild(backdrop);

    backdrop.addEventListener("click", (e) => {
      if (e.target === backdrop) close();
    });
    backdrop.querySelector("#hs-cards-close-btn").addEventListener("click", close);
    backdrop.querySelector("#hs-cards-mode-all").addEventListener("click", () => switchMode("all"));
    backdrop.querySelector("#hs-cards-mode-diff").addEventListener("click", () => switchMode("diff"));
    backdrop.querySelector("#hs-cards-deck-select").addEventListener("change", (e) => {
      const val = Number(e.target.value);
      if (val > 0) {
        state.deckId = val;
        switchMode("deck");
      } else {
        switchMode("all");
      }
    });
    backdrop.querySelector("#hs-cards-pair-select").addEventListener("change", (e) => {
      state.pairKey = e.target.value;
      if (state.mode === "diff") {
        resetNavigationAndDraw(false);
      } else {
        renderControls();
        renderCard();
      }
    });
    backdrop.querySelector("#hs-cards-prev-btn").addEventListener("click", prevCard);
    backdrop.querySelector("#hs-cards-next-btn").addEventListener("click", nextCard);
    backdrop.querySelector("#hs-cards-reshuffle-btn").addEventListener("click", () => {
      clearSeen(getSeenKey());
      resetNavigationAndDraw(false);
    });

    document.addEventListener("keydown", onKeyDown);
    return backdrop;
  }

  function onKeyDown(e) {
    const backdrop = document.getElementById("hs-cards-backdrop");
    if (!backdrop || backdrop.classList.contains("hidden")) return;
    const tag = (e.target && e.target.tagName) ? e.target.tagName.toLowerCase() : "";
    if (e.key === "Escape") {
      close();
      return;
    }
    if (tag === "input" || tag === "textarea" || tag === "select") return;
    if (e.key === "ArrowLeft") {
      e.preventDefault();
      prevCard();
    } else if (e.key === "ArrowRight") {
      e.preventDefault();
      nextCard();
    } else if (e.key === " " && tag !== "button") {
      e.preventDefault();
      nextCard();
    }
  }

  // ---------- Card Selection & Navigation ----------
  function pickRandomUnseenId() {
    const pool = getPoolQuestions();
    if (!pool.length) return { id: null, reason: "empty" };
    const seenSet = new Set(getSeenIds(getSeenKey()));
    const unseen = pool.filter((q) => !seenSet.has(Number(q.id)));
    if (!unseen.length) return { id: null, reason: "exhausted" };
    const chosen = unseen[Math.floor(Math.random() * unseen.length)];
    return { id: Number(chosen.id), reason: "ok" };
  }

  function resetNavigationAndDraw(keepHistory = false) {
    stopTimer(true);
    state.revealed = false;
    state.exhausted = false;
    if (!keepHistory) {
      state.history = [];
      state.histPos = -1;
    }
    const picked = pickRandomUnseenId();
    if (picked.reason === "ok") {
      state.currentId = picked.id;
      markSeen(getSeenKey(), picked.id);
      state.history = [picked.id];
      state.histPos = 0;
    } else {
      state.currentId = null;
      state.exhausted = picked.reason === "exhausted";
    }
    renderControls();
    renderCard();
  }

  function switchMode(newMode) {
    if (newMode === "diff") {
      const pair = getActivePair();
      if (!pair || getDiffItemsForPair(pair).length === 0) return;
    }
    state.mode = newMode;
    resetNavigationAndDraw(false);
  }

  function nextCard() {
    stopTimer(true);
    state.revealed = false;
    if (state.histPos < state.history.length - 1) {
      state.histPos++;
      state.currentId = state.history[state.histPos];
      state.exhausted = false;
      renderControls();
      renderCard();
      return;
    }
    const picked = pickRandomUnseenId();
    if (picked.reason === "ok") {
      state.currentId = picked.id;
      state.exhausted = false;
      markSeen(getSeenKey(), picked.id);
      state.history.push(picked.id);
      state.histPos = state.history.length - 1;
    } else {
      state.currentId = null;
      state.exhausted = picked.reason === "exhausted";
    }
    renderControls();
    renderCard();
  }

  function prevCard() {
    if (state.histPos <= 0) return;
    stopTimer(true);
    state.revealed = false;
    state.exhausted = false;
    state.histPos--;
    state.currentId = state.history[state.histPos];
    renderControls();
    renderCard();
  }

  // ---------- Rendering ----------
  function renderControls() {
    const backdrop = document.getElementById("hs-cards-backdrop");
    if (!backdrop) return;

    const allBtn = backdrop.querySelector("#hs-cards-mode-all");
    const diffBtn = backdrop.querySelector("#hs-cards-mode-diff");
    const deckSel = backdrop.querySelector("#hs-cards-deck-select");
    const pairSel = backdrop.querySelector("#hs-cards-pair-select");
    const progEl = backdrop.querySelector("#hs-cards-progress-text");
    const pairNote = backdrop.querySelector("#hs-cards-pair-note");

    const totalAll = getQuestions().length;
    const activePair = getActivePair();
    const diffItems = activePair ? getDiffItemsForPair(activePair) : [];

    allBtn.textContent = `🎲 Acak Semua (${totalAll})`;
    allBtn.classList.toggle("active", state.mode === "all");

    diffBtn.classList.toggle("active", state.mode === "diff");
    if (!activePair) {
      diffBtn.textContent = "🚨 Beda & Red Line (0)";
      diffBtn.disabled = true;
      diffBtn.title = "Selesaikan 1 babak dulu untuk membuka kartu dari rapor";
    } else if (diffItems.length === 0) {
      diffBtn.textContent = "🚨 Beda & Red Line (0)";
      diffBtn.disabled = true;
      diffBtn.title = "Belum ada jawaban yang berbeda di riwayat pasangan ini";
    } else {
      diffBtn.textContent = `🚨 Beda & Red Line (${diffItems.length})`;
      diffBtn.disabled = false;
      diffBtn.title = "Tampilkan khusus kartu yang berbeda, kompromi, atau Red Line";
    }

    const decks = getDecks();
    const qs = getQuestions();
    deckSel.innerHTML =
      `<option value="0">Pilih per Babak...</option>` +
      decks.map((d) => {
        const cnt = qs.filter((q) => Number(q.deck) === Number(d.id)).length;
        const shortTitle = d.title.split(":")[0] + (d.title.includes(":") ? ": " + d.title.split(":").slice(1).join(":").trim().slice(0, 26) : "");
        return `<option value="${d.id}" ${state.mode === "deck" && Number(state.deckId) === Number(d.id) ? "selected" : ""}>${esc(d.icon)} ${esc(shortTitle)} (${cnt})</option>`;
      }).join("");
    deckSel.value = state.mode === "deck" ? String(state.deckId) : "0";

    if (state.pairs.length > 1) {
      pairSel.style.display = "";
      pairSel.innerHTML = state.pairs.map((p) => (
        `<option value="${esc(p.key)}" ${p.key === activePair?.key ? "selected" : ""}>${esc(p.p1)} &amp; ${esc(p.p2)} (${p.answeredBoth} soal)</option>`
      )).join("");
    } else {
      pairSel.style.display = "none";
    }

    const pool = getPoolQuestions();
    const poolIds = new Set(pool.map((q) => Number(q.id)));
    const seenInPool = getSeenIds(getSeenKey()).filter((id) => poolIds.has(Number(id))).length;
    const remaining = Math.max(0, pool.length - seenInPool);
    progEl.textContent = pool.length
      ? `${seenInPool} / ${pool.length} kartu dibahas · tersisa ${remaining}`
      : "Belum ada kartu di tumpukan ini";

    if (activePair) {
      pairNote.textContent = `Riwayat: ${activePair.p1} & ${activePair.p2}`;
    } else {
      pairNote.textContent = "Selesaikan 1 babak untuk fitur Intip Jawaban";
    }

    const prevBtn = backdrop.querySelector("#hs-cards-prev-btn");
    prevBtn.disabled = state.histPos <= 0;
  }

  function renderPromptSection(q) {
    if (q.type === "dilemma") {
      return `
        <div class="hs-cards-prompts">
          <div class="hs-cards-prompts-title">Dua Pilihan Dilema — Mana yang Kalian Pilih &amp; Kenapa?</div>
          <div class="hs-cards-dilemma-grid">
            <div class="hs-cards-dilemma-box"><strong>Opsi A:</strong> ${esc(q.optionA)}</div>
            <div class="hs-cards-dilemma-box"><strong>Opsi B:</strong> ${esc(q.optionB)}</div>
          </div>
        </div>
      `;
    }
    if (q.type === "ranking" && Array.isArray(q.items)) {
      return `
        <div class="hs-cards-prompts">
          <div class="hs-cards-prompts-title">Urutkan Bareng — Mana yang #1 &amp; Mana yang Paling Akhir?</div>
          <div class="hs-cards-chip-list">
            ${q.items.map((it) => `<span class="hs-cards-chip">${esc(it.label)}</span>`).join("")}
          </div>
        </div>
      `;
    }
    if (q.type === "slider100" && Array.isArray(q.buckets)) {
      return `
        <div class="hs-cards-prompts">
          <div class="hs-cards-prompts-title">Bagi Total 100% — Porsi Ideal Versi Kalian Sekarang?</div>
          <div class="hs-cards-chip-list">
            ${q.buckets.map((b) => `<span class="hs-cards-chip"><span class="hs-cards-dot" style="background:${esc(b.color || "#e11d48")}"></span>${esc(b.label)}</span>`).join("")}
          </div>
        </div>
      `;
    }
    if (q.type === "mental_load") {
      return `
        <div class="hs-cards-prompts">
          <div class="hs-cards-prompts-title">Sudut Pandang Obrolan</div>
          Pilih yang paling realistis buat kalian: <strong>Pegang Penuh Kamu</strong>, <strong>Bagi Rata</strong>, atau <strong>Pegang Penuh Pasangan</strong> — dan kenapa?
        </div>
      `;
    }
    if (q.type === "dealbreaker") {
      return `
        <div class="hs-cards-prompts">
          <div class="hs-cards-prompts-title">Uji Batasan</div>
          Menurut kalian sekarang: ini masih <strong>bisa dikompromikan</strong> atau benar-benar <strong>harga mati (mutlak)</strong>?
        </div>
      `;
    }
    return `
      <div class="hs-cards-prompts">
        <div class="hs-cards-prompts-title">Pemantik Cerita</div>
        <strong>Setuju Banget · Ragu/Netral · Tidak Setuju</strong> — ceritain pengalaman atau alasan di balik pilihan kalian.
      </div>
    `;
  }

  function renderTimerUI() {
    const btn = document.getElementById("hs-cards-timer-btn");
    const resetBtn = document.getElementById("hs-cards-timer-reset");
    const note = document.getElementById("hs-cards-timer-note");
    if (!btn) return;
    btn.classList.toggle("running", state.timerRunning);
    btn.classList.toggle("done", state.timerDone);
    btn.textContent = state.timerRunning
      ? `⏸ ${formatTimer(state.timerSec)}`
      : (state.timerDone ? "⏱ 00:00" : `⏱ ${formatTimer(state.timerSec)}`);
    if (resetBtn) {
      resetBtn.style.display = (state.timerSec !== DEFAULT_TIMER_SEC || state.timerDone) ? "" : "none";
    }
    if (note) {
      note.textContent = state.timerDone ? "Waktunya tukar cerita / lanjut kartu!" : "";
    }
  }

  function renderCard() {
    const stage = document.getElementById("hs-cards-stage");
    if (!stage) return;

    const q = state.currentId !== null ? getQuestionById(state.currentId) : null;
    if (!q) {
      if (state.exhausted) {
        stage.innerHTML = `
          <div class="hs-cards-empty">
            <div class="hs-cards-empty-emoji">🎉</div>
            <h4>Semua kartu di tumpukan ini sudah dibahas!</h4>
            <p>Kalian bisa kocok ulang tumpukan ini untuk ngobrol dari awal, atau pindah ke babak lain.</p>
            <button type="button" class="btn btn-primary btn-sm" id="hs-cards-empty-reshuffle">🔀 Kocok Ulang Tumpukan</button>
          </div>
        `;
        const btn = stage.querySelector("#hs-cards-empty-reshuffle");
        if (btn) btn.addEventListener("click", () => {
          clearSeen(getSeenKey());
          resetNavigationAndDraw(false);
        });
      } else {
        stage.innerHTML = `
          <div class="hs-cards-empty">
            <div class="hs-cards-empty-emoji">💬</div>
            <h4>Belum ada kartu tersedia</h4>
            <p>Selesaikan minimal 1 babak dulu untuk membuka mode Khusus Beda &amp; Red Line, atau pilih mode Acak Semua.</p>
            <button type="button" class="btn btn-primary btn-sm" id="hs-cards-empty-all">🎲 Buka Acak Semua</button>
          </div>
        `;
        const btn = stage.querySelector("#hs-cards-empty-all");
        if (btn) btn.addEventListener("click", () => switchMode("all"));
      }
      return;
    }

    const deck = getDeckMeta(q.deck);
    const nuance = getNuanceLabel(q);
    const activePair = getActivePair();
    const k = String(q.id);
    const v1 = activePair ? activePair.p1Answers[k] : undefined;
    const v2 = activePair ? activePair.p2Answers[k] : undefined;
    const hasHistoryForCard = activePair && (hasVal(v1) || hasVal(v2));
    const cmp = hasHistoryForCard ? classifyPair(q, v1, v2) : null;

    let peekHtml = "";
    if (hasHistoryForCard) {
      const p1Text = formatAnswerText(q, v1, activePair.p1, activePair.p2);
      const p2Text = formatAnswerText(q, v2, activePair.p2, activePair.p1);
      peekHtml = `
        <div class="hs-cards-peek-wrap">
          <button type="button" class="hs-cards-peek-btn" id="hs-cards-peek-btn">
            ${state.revealed
              ? "🙈 Sembunyikan Jawaban Lama"
              : `👁️ Intip Jawaban Dulu (${esc(activePair.p1)} &amp; ${esc(activePair.p2)})`}
          </button>
          <div class="hs-cards-peek-panel ${state.revealed ? "" : "hidden"}" id="hs-cards-peek-panel">
            <span class="hs-cards-status-pill ${esc(cmp.cls)}">${esc(cmp.label)}</span>
            <div class="hs-cards-ans-grid">
              <div class="hs-cards-ans-box">
                <span>${esc(activePair.p1)}</span>
                <strong>${esc(p1Text)}</strong>
              </div>
              <div class="hs-cards-ans-box">
                <span>${esc(activePair.p2)}</span>
                <strong>${esc(p2Text)}</strong>
              </div>
            </div>
          </div>
        </div>
      `;
    }

    stage.classList.add("anim-in");
    stage.innerHTML = `
      <div class="hs-cards-card-top">
        <span class="hs-cards-tag">${esc(deck.icon)} Babak ${esc(q.deck)} · #${esc(q.id)}</span>
        <span class="hs-cards-tag is-type">${esc(getTypeBadge(q.type))}</span>
        ${nuance ? `<span class="hs-cards-tag is-nuance">${esc(nuance)}</span>` : ""}
      </div>
      <p class="hs-cards-q">${esc(q.question)}</p>
      ${renderPromptSection(q)}
      <div class="hs-cards-timer-row">
        <button type="button" class="hs-cards-timer-btn" id="hs-cards-timer-btn">⏱ ${formatTimer(state.timerSec)}</button>
        <button type="button" class="hs-cards-timer-btn" id="hs-cards-timer-reset" style="display:none;">↻ Reset</button>
        <span class="hs-cards-timer-note" id="hs-cards-timer-note"></span>
      </div>
      ${peekHtml}
    `;

    requestAnimationFrame(() => stage.classList.remove("anim-in"));

    stage.querySelector("#hs-cards-timer-btn").addEventListener("click", toggleTimer);
    stage.querySelector("#hs-cards-timer-reset").addEventListener("click", () => {
      stopTimer(true);
      renderTimerUI();
    });
    renderTimerUI();

    const peekBtn = stage.querySelector("#hs-cards-peek-btn");
    if (peekBtn) {
      peekBtn.addEventListener("click", () => {
        state.revealed = !state.revealed;
        const panel = stage.querySelector("#hs-cards-peek-panel");
        if (panel) panel.classList.toggle("hidden", !state.revealed);
        peekBtn.innerHTML = state.revealed
          ? "🙈 Sembunyikan Jawaban Lama"
          : `👁️ Intip Jawaban Dulu (${esc(activePair.p1)} &amp; ${esc(activePair.p2)})`;
      });
    }
  }

  // ---------- Entry Badges ----------
  function refreshHomeBadge() {
    const pill = document.getElementById("hs-cards-home-diff-pill");
    if (!pill) return;
    const pairs = readMasterPairs();
    if (!pairs.length) {
      pill.textContent = "254 Kartu Siap Kocok";
      return;
    }
    const diffs = getDiffItemsForPair(pairs[0]).length;
    pill.textContent = diffs > 0
      ? `${diffs} Kartu Beda & Red Line`
      : "Semua Jawaban Selaras · 254 Kartu";
  }

  // ---------- Public API ----------
  function open(preferredMode = "all") {
    injectStyles();
    const backdrop = ensureModal();
    state.pairs = readMasterPairs();
    if (!state.pairs.some((p) => p.key === state.pairKey)) {
      state.pairKey = state.pairs[0]?.key || "";
    }

    const activePair = getActivePair();
    const diffCount = activePair ? getDiffItemsForPair(activePair).length : 0;
    if (preferredMode === "diff" && diffCount > 0) {
      state.mode = "diff";
    } else if (preferredMode === "deck") {
      state.mode = "deck";
    } else {
      state.mode = "all";
    }

    if (backdrop.classList.contains("hidden")) {
      state.prevOverflow = document.body.style.overflow;
      document.body.classList.add("hs-cards-open");
      backdrop.classList.remove("hidden");
    }
    resetNavigationAndDraw(false);
  }

  function close() {
    stopTimer(false);
    const backdrop = document.getElementById("hs-cards-backdrop");
    if (backdrop) backdrop.classList.add("hidden");
    document.body.classList.remove("hs-cards-open");
    document.body.style.overflow = state.prevOverflow || "";
    refreshHomeBadge();
  }

  function getDiffCount() {
    const pairs = readMasterPairs();
    return pairs.length ? getDiffItemsForPair(pairs[0]).length : 0;
  }

  window.hsCards = { open, close, getDiffCount, refreshHomeBadge };

  function init() {
    injectStyles();
    refreshHomeBadge();
    const homeScreen = document.getElementById("screen-home");
    if (homeScreen && typeof MutationObserver !== "undefined") {
      const obs = new MutationObserver(() => {
        if (homeScreen.classList.contains("active")) refreshHomeBadge();
      });
      obs.observe(homeScreen, { attributes: true, attributeFilter: ["class"] });
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();