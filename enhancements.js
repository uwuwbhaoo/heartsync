(() => {
  'use strict';

  const STORAGE_NOTES_KEY = 'heartsync_notes_v1';
  const STORAGE_CUMULATIVE_KEY = 'heartsync_cumulative_v1';
  let deferredInstallPrompt = null;
  let cachedReportItems = [];

  if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('./sw.js').catch(() => {});
    });
  }

  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferredInstallPrompt = e;
    showInstallBanner();
  });

  function showInstallBanner() {
    if (!deferredInstallPrompt || document.getElementById('hs-ext-pwa-banner')) return;
    if (sessionStorage.getItem('hs_pwa_dismissed') === '1') return;

    const banner = document.createElement('div');
    banner.id = 'hs-ext-pwa-banner';
    banner.className = 'hs-ext-pwa-banner';
    banner.innerHTML = `
      <span>📲 Pasang HeartSync ke Layar Utama</span>
      <button type="button" class="hs-ext-pwa-install">Pasang</button>
      <button type="button" class="hs-ext-pwa-close" aria-label="Tutup">×</button>
    `;

    banner.querySelector('.hs-ext-pwa-install').addEventListener('click', async () => {
      if (!deferredInstallPrompt) return;
      deferredInstallPrompt.prompt();
      await deferredInstallPrompt.userChoice.catch(() => {});
      deferredInstallPrompt = null;
      banner.remove();
    });

    banner.querySelector('.hs-ext-pwa-close').addEventListener('click', () => {
      sessionStorage.setItem('hs_pwa_dismissed', '1');
      banner.remove();
    });

    document.body.appendChild(banner);
  }

  function isReportVisible() {
    return [...document.querySelectorAll('button')].some(
      (b) => b.offsetParent !== null && /salin link rapor|export pdf|backup json/i.test(b.innerText || '')
    );
  }

  function isQuizActive() {
    if (isReportVisible()) return false;
    const hasOptions = document.querySelectorAll('.opt-btn, .option-btn, .choice-btn').length > 0;
    const hasNav = [...document.querySelectorAll('button')].some(
      (b) => b.offsetParent !== null && /berikutnya|sebelumnya|kunci urutan|kunci alokasi/i.test(b.innerText || '')
    );
    return hasOptions || hasNav;
  }

  window.addEventListener('beforeunload', (e) => {
    if (isQuizActive()) {
      e.preventDefault();
      e.returnValue = '';
    }
  });

  function getNotesMap() {
    try {
      return JSON.parse(localStorage.getItem(STORAGE_NOTES_KEY) || '{}');
    } catch {
      return {};
    }
  }

  function saveNoteForKey(key, text) {
    const notes = getNotesMap();
    if (text && text.trim()) {
      notes[key] = text.trim();
    } else {
      delete notes[key];
    }
    localStorage.setItem(STORAGE_NOTES_KEY, JSON.stringify(notes));
    renderPrintableNotesSection();
  }

  function hashText(str) {
    let h = 0;
    for (let i = 0; i < str.length; i++) {
      h = ((h << 5) - h + str.charCodeAt(i)) | 0;
    }
    return 'q_' + Math.abs(h).toString(36);
  }

  function parseReportOverview() {
    const bodyText = document.body.innerText || '';
    let p1 = 'Pemain 1';
    let p2 = 'Pemain 2';

    const reverseBtn = [...document.querySelectorAll('button')].find((b) =>
      /giliran\s+(.+?)\s+tebak\s+(.+)/i.test(b.innerText || '')
    );
    if (reverseBtn) {
      const m = reverseBtn.innerText.match(/giliran\s+(.+?)\s+tebak\s+(.+)/i);
      if (m) {
        p1 = m[1].trim();
        p2 = m[2].trim();
      }
    }

    const pctMatch = bodyText.match(/\b(100|[1-9]?\d)\s*%/);
    const score = pctMatch ? parseInt(pctMatch[1], 10) : 0;

    let chapterTitle = 'Sesi Kecocokan Pasangan';
    const chapterMatch = bodyText.match(/(Babak\s+\d+\s*:[^\n]+|Mode\s+Marathon[^\n]*)/i);
    if (chapterMatch) {
      chapterTitle = chapterMatch[1].replace(/\s+/g, ' ').trim();
    }

    let archetype = 'Soulmate Sync';
    const headings = [...document.querySelectorAll('h1, h2, h3, .archetype, .badge')];
    for (const h of headings) {
      const t = (h.innerText || '').trim();
      if (t.length >= 5 && t.length <= 48 && !/heartsync|rapor|detail jawaban|filter/i.test(t) && !/\d+%/.test(t)) {
        archetype = t;
        break;
      }
    }

    return { p1, p2, score, chapterTitle, archetype };
  }

  function scrapeComparisonItems() {
    const candidates = [
      ...document.querySelectorAll('.review-item, .report-item, .answer-card, .q-review, [data-review-item], .card')
    ];
    const items = [];
    const seen = new Set();

    for (const el of candidates) {
      const text = (el.innerText || '').trim();
      if (text.length < 25 || text.length > 1600) continue;
      if (el.querySelectorAll('.review-item, .report-item, .answer-card, .q-review').length > 0) continue;

      const isRedLine = /red\s*line|berlawanan/i.test(text);
      const isDiff = !isRedLine && /\bberbeda\b|\bbeda\b/i.test(text);
      const isSame = !isRedLine && !isDiff && /\bsama\b|\bselaras\b|\bcocok\b/i.test(text);
      if (!isRedLine && !isDiff && !isSame) continue;

      const lines = text.split('\n').map((l) => l.trim()).filter(Boolean);
      const questionLine =
        lines.find((l) => l.length > 18 && !/^(sama|berbeda|berlawanan|red line|tebakan)/i.test(l)) || lines[0];

      if (!questionLine || seen.has(questionLine)) continue;
      seen.add(questionLine);

      const ansLines = lines.filter((l) => l !== questionLine && l.length > 2 && !/^(sama|berbeda|berlawanan|red line)/i.test(l));
      items.push({
        id: hashText(questionLine),
        question: questionLine,
        status: isRedLine ? 'redline' : isDiff ? 'diff' : 'same',
        ans1: ansLines[0] || 'Lihat detail pada daftar rapor',
        ans2: ansLines[1] || 'Lihat detail pada daftar rapor'
      });
    }

    if (items.length >= cachedReportItems.length) {
      cachedReportItems = items;
    }
    return cachedReportItems;
  }

  function drawHeart(ctx, x, y, size, color, rotation = 0) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rotation);
    ctx.beginPath();
    const topCurveHeight = size * 0.3;
    ctx.moveTo(0, topCurveHeight);
    ctx.bezierCurveTo(0, 0, -size / 2, 0, -size / 2, topCurveHeight);
    ctx.bezierCurveTo(-size / 2, (size + topCurveHeight) / 2, 0, (size + topCurveHeight) / 1.15, 0, size);
    ctx.bezierCurveTo(0, (size + topCurveHeight) / 1.15, size / 2, (size + topCurveHeight) / 2, size / 2, topCurveHeight);
    ctx.bezierCurveTo(size / 2, 0, 0, 0, 0, topCurveHeight);
    ctx.closePath();
    ctx.fillStyle = color;
    ctx.fill();
    ctx.restore();
  }

  function downloadScoreCardPng() {
    const info = parseReportOverview();
    const items = scrapeComparisonItems();
    const sameCount = items.filter((i) => i.status === 'same').length;
    const diffCount = items.filter((i) => i.status === 'diff').length;
    const redCount = items.filter((i) => i.status === 'redline').length;

    const canvas = document.createElement('canvas');
    canvas.width = 1080;
    canvas.height = 1920;
    const ctx = canvas.getContext('2d');

    // 1. Rich Romantic Pink Gradient Background
    const bgGrad = ctx.createLinearGradient(0, 0, 1080, 1920);
    bgGrad.addColorStop(0, '#4c0519');    // Deep Rose Wine
    bgGrad.addColorStop(0.32, '#9d174d'); // Rich Berry Pink
    bgGrad.addColorStop(0.68, '#db2777'); // Vibrant Romantic Pink
    bgGrad.addColorStop(1, '#f472b6');    // Soft Blush Pink
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, 1080, 1920);

    // 2. Soft Bokeh Glow Orbs
    const glows = [
      { x: 180, y: 260, r: 340, c: 'rgba(255, 228, 230, 0.22)' },
      { x: 920, y: 540, r: 380, c: 'rgba(251, 207, 232, 0.24)' },
      { x: 240, y: 1460, r: 420, c: 'rgba(131, 24, 67, 0.28)' },
      { x: 860, y: 1720, r: 320, c: 'rgba(255, 241, 242, 0.26)' }
    ];
    glows.forEach((g) => {
      const rg = ctx.createRadialGradient(g.x, g.y, 10, g.x, g.y, g.r);
      rg.addColorStop(0, g.c);
      rg.addColorStop(1, 'rgba(255, 255, 255, 0)');
      ctx.fillStyle = rg;
      ctx.beginPath();
      ctx.arc(g.x, g.y, g.r, 0, Math.PI * 2);
      ctx.fill();
    });

    // 3. Floating Decorative Hearts Pattern
    const bgHearts = [
      { x: 135, y: 175, s: 46, c: 'rgba(255, 241, 242, 0.24)', r: -0.25 },
      { x: 945, y: 210, s: 58, c: 'rgba(251, 207, 232, 0.26)', r: 0.28 },
      { x: 110, y: 690, s: 34, c: 'rgba(255, 255, 255, 0.20)', r: -0.18 },
      { x: 965, y: 840, s: 44, c: 'rgba(255, 228, 230, 0.24)', r: 0.22 },
      { x: 150, y: 1210, s: 52, c: 'rgba(255, 241, 242, 0.20)', r: -0.3 },
      { x: 930, y: 1320, s: 36, c: 'rgba(255, 255, 255, 0.22)', r: 0.15 },
      { x: 185, y: 1765, s: 48, c: 'rgba(255, 255, 255, 0.25)', r: -0.2 },
      { x: 895, y: 1750, s: 54, c: 'rgba(255, 228, 230, 0.28)', r: 0.24 }
    ];
    bgHearts.forEach((h) => drawHeart(ctx, h.x, h.y, h.s, h.c, h.r));

    // 4. Glassmorphism Main Card Container
    ctx.fillStyle = 'rgba(255, 241, 242, 0.13)';
    roundRect(ctx, 68, 110, 944, 1700, 56);
    ctx.fill();

    ctx.strokeStyle = 'rgba(255, 228, 230, 0.65)';
    ctx.lineWidth = 4;
    roundRect(ctx, 68, 110, 944, 1700, 56);
    ctx.stroke();

    // Inner Delicate Border
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.25)';
    ctx.lineWidth = 2;
    roundRect(ctx, 88, 130, 904, 1660, 44);
    ctx.stroke();

    // 5. Top Crown Heart Emblem
    drawHeart(ctx, 540, 158, 56, '#ffe4e6', 0);

    // Header Label
    ctx.fillStyle = '#ffe4e6';
    ctx.font = 'bold 30px system-ui, -apple-system, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('HEARTSYNC  •  LOVE COMPATIBILITY', 540, 265);

    // Couple Names with Center Heart Icon
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 62px system-ui, -apple-system, sans-serif';
    const pairText = `${info.p1}   ♥   ${info.p2}`;
    ctx.fillText(pairText, 540, 365);

    // Decorative Divider with Small Hearts
    ctx.strokeStyle = 'rgba(255, 228, 230, 0.45)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(230, 412);
    ctx.lineTo(485, 412);
    ctx.moveTo(595, 412);
    ctx.lineTo(850, 412);
    ctx.stroke();
    drawHeart(ctx, 540, 398, 26, '#fbcfe8', 0);

    // Chapter Subtitle Pill
    const shortChapter = info.chapterTitle.length > 42 ? info.chapterTitle.slice(0, 42) + '…' : info.chapterTitle;
    ctx.fillStyle = 'rgba(76, 5, 25, 0.35)';
    roundRect(ctx, 165, 445, 750, 62, 31);
    ctx.fill();
    ctx.fillStyle = '#fff1f2';
    ctx.font = '600 28px system-ui, -apple-system, sans-serif';
    ctx.fillText(shortChapter, 540, 485);

    // 6. Romantic Score Ring with Soft White-Pink Glow
    const cx = 540;
    const cy = 795;
    const radius = 225;

    // Outer Aura Ring
    ctx.strokeStyle = 'rgba(255, 241, 242, 0.18)';
    ctx.lineWidth = 52;
    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, Math.PI * 2);
    ctx.stroke();

    // Base Track
    ctx.strokeStyle = 'rgba(76, 5, 25, 0.32)';
    ctx.lineWidth = 34;
    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, Math.PI * 2);
    ctx.stroke();

    // Active Luminous Gradient Arc
    const ringGrad = ctx.createLinearGradient(cx - radius, cy - radius, cx + radius, cy + radius);
    ringGrad.addColorStop(0, '#fff1f2');
    ringGrad.addColorStop(0.5, '#fbcfe8');
    ringGrad.addColorStop(1, '#fde047');
    ctx.strokeStyle = ringGrad;
    ctx.lineCap = 'round';
    ctx.lineWidth = 34;
    ctx.beginPath();
    const endAngle = -Math.PI / 2 + (Math.PI * 2 * Math.min(100, Math.max(0, info.score))) / 100;
    ctx.arc(cx, cy, radius, -Math.PI / 2, endAngle);
    ctx.stroke();

    // Watermark Heart Behind Score Number
    drawHeart(ctx, cx, cy - 115, 230, 'rgba(255, 255, 255, 0.12)', 0);

    // Score Percentage Text
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 134px system-ui, -apple-system, sans-serif';
    ctx.fillText(`${info.score}%`, cx, cy + 36);

    ctx.fillStyle = '#ffe4e6';
    ctx.font = 'bold 28px system-ui, -apple-system, sans-serif';
    ctx.fillText('TINGKAT KECOCOKAN', cx, cy + 98);

    // 7. Archetype Ribbon Badge
    ctx.fillStyle = '#fff1f2';
    roundRect(ctx, 180, 1085, 720, 92, 46);
    ctx.fill();

    drawHeart(ctx, 235, 1116, 30, '#e11d48', -0.15);
    drawHeart(ctx, 845, 1116, 30, '#e11d48', 0.15);

    ctx.fillStyle = '#9d174d';
    ctx.font = 'bold 36px system-ui, -apple-system, sans-serif';
    ctx.fillText(info.archetype, 540, 1143);

    // 8. Three Romantic Stat Cards
    const stats = [
      { label: 'SEHATI', val: sameCount || '-', heartColor: '#fb7185', textColor: '#ffffff' },
      { label: 'BEDA SUDUT', val: diffCount || '0', heartColor: '#fde047', textColor: '#ffffff' },
      { label: 'RED LINE', val: redCount || '0', heartColor: '#fda4af', textColor: '#ffffff' }
    ];

    stats.forEach((st, idx) => {
      const boxW = 266;
      const startX = 112 + idx * (boxW + 29);
      const boxY = 1245;

      ctx.fillStyle = 'rgba(76, 5, 25, 0.36)';
      roundRect(ctx, startX, boxY, boxW, 225, 32);
      ctx.fill();

      ctx.strokeStyle = 'rgba(255, 228, 230, 0.35)';
      ctx.lineWidth = 2;
      roundRect(ctx, startX, boxY, boxW, 225, 32);
      ctx.stroke();

      drawHeart(ctx, startX + boxW / 2, boxY + 26, 26, st.heartColor, 0);

      ctx.fillStyle = st.textColor;
      ctx.font = 'bold 66px system-ui, -apple-system, sans-serif';
      ctx.fillText(String(st.val), startX + boxW / 2, boxY + 130);

      ctx.fillStyle = '#ffe4e6';
      ctx.font = 'bold 23px system-ui, -apple-system, sans-serif';
      ctx.fillText(st.label, startX + boxW / 2, boxY + 184);
    });

    // 9. Romantic Footer
    drawHeart(ctx, 540, 1555, 34, 'rgba(255, 241, 242, 0.85)', 0);
    ctx.fillStyle = '#ffe4e6';
    ctx.font = '600 28px system-ui, -apple-system, sans-serif';
    ctx.fillText('Created with Love • HeartSync Couple Quiz', 540, 1638);

    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 30px system-ui, -apple-system, sans-serif';
    ctx.fillText('uwuwbhaoo.github.io/heartsync', 540, 1692);

    const safeP1 = info.p1.replace(/[^a-zA-Z0-9]/g, '') || 'P1';
    const safeP2 = info.p2.replace(/[^a-zA-Z0-9]/g, '') || 'P2';
    const link = document.createElement('a');
    link.download = `HeartSync-LoveCard-${safeP1}-${safeP2}.png`;
    link.href = canvas.toDataURL('image/png');
    link.click();
  }

  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function generateNeutralPrompt(questionText) {
    const q = questionText.toLowerCase();
    if (/uang|gaji|tabung|utang|paylater|cicil|finansial|sandwich|ortu|orang tua/.test(q)) {
      return '💡 Pemantik Obrolan: Ceritakan pengalaman keluarga atau kekhawatiran finansial apa yang paling memengaruhi pilihanmu di topik ini. Fokus pahami rasa aman masing-masing, bukan mencari siapa yang paling hemat/boros.';
    }
    if (/mantan|masa lalu|cemburu|lawan jenis|circle|privasi|hp|chat/.test(q)) {
      return '💡 Pemantik Obrolan: Batas kepercayaan seperti apa yang membuatmu merasa paling tenang tanpa merasa dikekang? Jelaskan kebutuhan rasa amanmu secara spesifik.';
    }
    if (/marah|berantem|konflik|diam|silent|maaf|emosi/.test(q)) {
      return '💡 Pemantik Obrolan: Saat emosi sedang tinggi, tindakan kecil apa dari pasangan yang paling cepat meredakan keteganganmu, dan hal apa yang sebaiknya dihindari?';
    }
    if (/nikah|lamaran|resepsi|anak|parenting|rumah|tinggal|ibadah/.test(q)) {
      return '💡 Pemantik Obrolan: Bayangkan 3 tahun setelah menikah—skenario kompromi seperti apa yang paling realistis dan adil buat kita berdua di topik ini?';
    }
    return '💡 Pemantik Obrolan (Aturan 2 Menit): Masing-masing jelaskan alasan di balik pilihanmu selama 2 menit tanpa dipotong, lalu rangkum satu titik temu yang bisa disepakati bersama.';
  }

  function openDateNightModal() {
    const items = scrapeComparisonItems().filter((i) => i.status === 'redline' || i.status === 'diff');
    if (items.length === 0) {
      alert('Keren! Tidak ada jawaban berbeda atau Red Line yang ditemukan pada sesi ini.');
      return;
    }

    const info = parseReportOverview();
    let idx = 0;

    const backdrop = document.createElement('div');
    backdrop.className = 'hs-ext-modal-backdrop';

    const renderCard = () => {
      const item = items[idx];
      const notes = getNotesMap();
      const savedNote = notes[item.id] || '';
      const isRed = item.status === 'redline';

      backdrop.innerHTML = `
        <div class="hs-ext-modal" role="dialog" aria-modal="true">
          <div class="hs-ext-modal-top">
            <span class="hs-ext-status-tag ${isRed ? 'hs-ext-status-red' : 'hs-ext-status-diff'}">
              ${isRed ? '🚨 Red Line / Berlawanan' : '⚡ Beda Perspektif'} • Kartu ${idx + 1}/${items.length}
            </span>
            <button type="button" class="hs-ext-pwa-close" id="hs-dn-close">✕</button>
          </div>
          <div class="hs-ext-question-box">${escapeHtml(item.question)}</div>
          <div class="hs-ext-answers-grid">
            <div class="hs-ext-ans-card">
              <div class="hs-ext-ans-name">${escapeHtml(info.p1)}</div>
              <div>${escapeHtml(item.ans1)}</div>
            </div>
            <div class="hs-ext-ans-card">
              <div class="hs-ext-ans-name">${escapeHtml(info.p2)}</div>
              <div>${escapeHtml(item.ans2)}</div>
            </div>
          </div>
          <div class="hs-ext-prompt-box">${generateNeutralPrompt(item.question)}</div>
          <label class="hs-ext-note-label" for="hs-dn-note">📝 Catatan Kesepakatan Kita (Otomatis tersimpan di perangkat & ikut tercetak di PDF)</label>
          <textarea id="hs-dn-note" class="hs-ext-note-input" placeholder="Tulis hasil obrolan atau kompromi kalian di sini...">${escapeHtml(savedNote)}</textarea>
          <div class="hs-ext-modal-nav">
            <button type="button" class="hs-ext-nav-btn" id="hs-dn-prev" ${idx === 0 ? 'disabled' : ''}>← Sebelumnya</button>
            <button type="button" class="hs-ext-nav-btn" id="hs-dn-next">${idx === items.length - 1 ? 'Selesai ✓' : 'Kartu Berikutnya →'}</button>
          </div>
        </div>
      `;

      backdrop.querySelector('#hs-dn-close').addEventListener('click', () => backdrop.remove());
      backdrop.querySelector('#hs-dn-note').addEventListener('input', (e) => {
        saveNoteForKey(item.id, e.target.value);
      });
      backdrop.querySelector('#hs-dn-prev').addEventListener('click', () => {
        if (idx > 0) {
          idx--;
          renderCard();
        }
      });
      backdrop.querySelector('#hs-dn-next').addEventListener('click', () => {
        if (idx < items.length - 1) {
          idx++;
          renderCard();
        } else {
          backdrop.remove();
        }
      });
    };

    backdrop.addEventListener('click', (e) => {
      if (e.target === backdrop) backdrop.remove();
    });

    document.body.appendChild(backdrop);
    renderCard();
  }

  function renderPrintableNotesSection() {
    const items = scrapeComparisonItems();
    const notes = getNotesMap();
    const matched = items.filter((i) => notes[i.id]);

    let container = document.getElementById('hs-ext-print-notes');
    if (matched.length === 0) {
      if (container) container.remove();
      return;
    }

    if (!container) {
      container = document.createElement('div');
      container.id = 'hs-ext-print-notes';
      container.className = 'hs-ext-print-notes';
      const anchor = document.getElementById('hs-ext-report-bar') || document.body;
      anchor.parentNode.insertBefore(container, anchor.nextSibling);
    }

    container.innerHTML = `
      <div style="font-weight:700;margin-bottom:8px;font-size:0.95rem;">📝 Catatan Kesepakatan Date Night (${matched.length})</div>
      ${matched
        .map(
          (m) => `
        <div style="padding:8px 0;border-top:1px solid rgba(148,163,184,0.2);font-size:0.85rem;">
          <div style="font-weight:600;margin-bottom:3px;">${escapeHtml(m.question)}</div>
          <div style="color:#f472b6;">Kesepakatan: ${escapeHtml(notes[m.id])}</div>
        </div>`
        )
        .join('')}
    `;
  }

  function saveCurrentChapterToCumulative() {
    const info = parseReportOverview();
    if (!info.score && info.score !== 0) return;

    const pairKey = `${info.p1.toLowerCase()}|${info.p2.toLowerCase()}`;
    let store = {};
    try {
      store = JSON.parse(localStorage.getItem(STORAGE_CUMULATIVE_KEY) || '{}');
    } catch {
      store = {};
    }

    if (!store[pairKey]) {
      store[pairKey] = { p1: info.p1, p2: info.p2, chapters: {} };
    }

    store[pairKey].chapters[info.chapterTitle] = {
      title: info.chapterTitle,
      score: info.score,
      archetype: info.archetype,
      updatedAt: new Date().toISOString()
    };

    localStorage.setItem(STORAGE_CUMULATIVE_KEY, JSON.stringify(store));
  }

  function renderCumulativePanel(targetParent) {
    let store = {};
    try {
      store = JSON.parse(localStorage.getItem(STORAGE_CUMULATIVE_KEY) || '{}');
    } catch {
      store = {};
    }

    const pairs = Object.keys(store);
    const existing = document.getElementById('hs-ext-cumulative');
    if (pairs.length === 0) {
      if (existing) existing.remove();
      return;
    }

    const latestPair = store[pairs[pairs.length - 1]];
    const chapterList = Object.values(latestPair.chapters || {});
    if (chapterList.length === 0) return;

    const avgScore = Math.round(chapterList.reduce((acc, c) => acc + Number(c.score || 0), 0) / chapterList.length);

    const panel = existing || document.createElement('div');
    panel.id = 'hs-ext-cumulative';
    panel.className = 'hs-ext-cumulative';
    panel.innerHTML = `
      <div class="hs-ext-cum-header">
        <div class="hs-ext-cum-title">📊 Rapor Gabungan Lintas Babak (${escapeHtml(latestPair.p1)} & ${escapeHtml(latestPair.p2)})</div>
        <button type="button" class="hs-ext-cum-reset" id="hs-ext-cum-clear">Reset Riwayat Babak</button>
      </div>
      <div class="hs-ext-cum-stats">
        <span class="hs-ext-cum-pill">Rata-Rata Kumulatif: ${avgScore}%</span>
        <span class="hs-ext-cum-pill">${chapterList.length} Babak Tersimpan</span>
      </div>
      <div class="hs-ext-cum-list">
        ${chapterList
          .map(
            (c) => `
          <div class="hs-ext-cum-row">
            <div class="hs-ext-cum-row-top">
              <span>${escapeHtml(c.title)}</span>
              <span>${c.score}%</span>
            </div>
            <div class="hs-ext-cum-bar-bg">
              <div class="hs-ext-cum-bar-fill" style="width:${Math.min(100, Math.max(0, c.score))}%"></div>
            </div>
          </div>`
          )
          .join('')}
      </div>
    `;

    panel.querySelector('#hs-ext-cum-clear').addEventListener('click', () => {
      if (confirm('Hapus ringkasan Rapor Gabungan Lintas Babak dari perangkat ini?')) {
        localStorage.removeItem(STORAGE_CUMULATIVE_KEY);
        panel.remove();
      }
    });

    if (!existing && targetParent) {
      targetParent.prepend(panel);
    }
  }

  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function syncEnhancementsUI() {
    if (isReportVisible()) {
      const items = scrapeComparisonItems();
      const diffCount = items.filter((i) => i.status === 'redline' || i.status === 'diff').length;
      saveCurrentChapterToCumulative();

      if (!document.getElementById('hs-ext-report-bar')) {
        const exportBtn = [...document.querySelectorAll('button')].find(
          (b) => b.offsetParent !== null && /export pdf|backup json|salin link rapor/i.test(b.innerText || '')
        );

        if (exportBtn && exportBtn.parentElement) {
          const bar = document.createElement('div');
          bar.id = 'hs-ext-report-bar';
          bar.className = 'hs-ext-report-bar';
          bar.innerHTML = `
            <button type="button" class="hs-ext-btn hs-ext-btn-datenight" id="hs-btn-datenight">
              💬 Kartu Obrolan Date Night <span class="hs-ext-badge">${diffCount}</span>
            </button>
            <button type="button" class="hs-ext-btn hs-ext-btn-card" id="hs-btn-scorecard">
              🖼️ Simpan Kartu Skor (PNG 9:16)
            </button>
          `;
          exportBtn.parentElement.insertAdjacentElement('afterend', bar);
          bar.querySelector('#hs-btn-datenight').addEventListener('click', openDateNightModal);
          bar.querySelector('#hs-btn-scorecard').addEventListener('click', downloadScoreCardPng);
        }
      } else {
        const badge = document.querySelector('#hs-btn-datenight .hs-ext-badge');
        if (badge) badge.textContent = String(diffCount);
      }

      renderPrintableNotesSection();
      const reportBar = document.getElementById('hs-ext-report-bar');
      if (reportBar && reportBar.parentElement) {
        renderCumulativePanel(reportBar.parentElement);
      }
    } else {
      cachedReportItems = [];
      const isHome = [...document.querySelectorAll('button')].some((b) =>
        /mulai babak ini/i.test(b.innerText || '')
      );
      if (isHome) {
        const firstCard = [...document.querySelectorAll('button')].find((b) =>
          /mulai babak ini/i.test(b.innerText || '')
        );
        if (firstCard && firstCard.parentElement) {
          renderCumulativePanel(firstCard.parentElement);
        }
      }
    }
  }

  let debounceTimer = null;
  const observer = new MutationObserver(() => {
    clearTimeout(debounceTimer);
    debounceTimer = setTimeout(syncEnhancementsUI, 180);
  });

  window.addEventListener('DOMContentLoaded', () => {
    syncEnhancementsUI();
    observer.observe(document.body, { childList: true, subtree: true });
  });
})();