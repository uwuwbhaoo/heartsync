(() => {
  'use strict';

  // ===========================================================================
  // ESTAFET OTOMATIS 1-KLIK UNTUK TEBAK BALIK (REVERSE GUESS HANDOFF)
  // ===========================================================================
  let autoPromptShownForUrl = '';

  function findReverseGuessButton() {
    return [...document.querySelectorAll('button')].find(
      (b) => b.offsetParent !== null && /giliran\s+.+?\s+tebak\s+.+/i.test(b.innerText || '')
    ) || null;
  }

  function findShareReportButton() {
    return [...document.querySelectorAll('button')].find(
      (b) => b.offsetParent !== null && /salin\s*link\s*rapor|bagikan\s*rapor|salin\s*tautan/i.test(b.innerText || '')
    ) || null;
  }

  async function triggerOneTapWhatsAppHandoff(info, reverseBtn) {
    // Pastikan tombol salin link rapor ditekan sekali agar URL terbaru tersalin/terbentuk
    const shareBtn = findShareReportButton();
    if (shareBtn) {
      shareBtn.click();
      await new Promise((r) => setTimeout(r, 120));
    }

    let shareUrl = window.location.href;
    try {
      const clipText = await navigator.clipboard.readText();
      if (clipText && /https?:\/\/.+heartsync/i.test(clipText)) {
        const match = clipText.match(/https?:\/\/[^\s]+/);
        if (match) shareUrl = match[0];
      }
    } catch {}

    // Tambahkan penanda ?turn=p1 agar saat dibuka Pemain 1 langsung muncul pop-up tebak balik
    try {
      const u = new URL(shareUrl);
      u.searchParams.set('turn', 'p1');
      shareUrl = u.toString();
    } catch {}

    const msg = `Aku udah selesai jawab & nebak jawabanmu di HeartSync (${info.chapterTitle})! 💖\n\nSekarang giliran kamu nebak jawaban aku di link ini ya:\n${shareUrl}`;

    if (navigator.clipboard && navigator.clipboard.writeText) {
      await navigator.clipboard.writeText(msg).catch(() => {});
    }

    const waUrl = `https://wa.me/?text=${encodeURIComponent(msg)}`;
    window.open(waUrl, '_blank', 'noopener');
  }

  function showDirectReverseGuessPopup(info, reverseBtn) {
    if (document.getElementById('hs-ext-reverse-modal')) return;

    const backdrop = document.createElement('div');
    backdrop.id = 'hs-ext-reverse-modal';
    backdrop.className = 'hs-ext-modal-backdrop';
    backdrop.innerHTML = `
      <div class="hs-ext-name-modal" role="dialog" aria-modal="true">
        <div style="font-size:2.2rem;margin-bottom:6px;">🎯</div>
        <div style="font-size:1.15rem;font-weight:800;color:#fbcfe8;">
          Giliran ${escapeHtml(info.p1)} Tebak Jawaban ${escapeHtml(info.p2)}!
        </div>
        <div style="font-size:0.86rem;color:#e2e8f0;margin:10px 0 18px;line-height:1.5;">
          ${escapeHtml(info.p2)} sudah selesai menebak jawabanmu. Sekarang giliranmu menebak pilihan ${escapeHtml(info.p2)} untuk membuka skor akhir 2 arah!
        </div>
        <div style="display:flex;gap:10px;justify-content:center;">
          <button type="button" class="hs-ext-nav-btn" id="hs-rev-later">Lihat Rapor Dulu</button>
          <button type="button" class="hs-ext-guess-now-btn" id="hs-rev-start">Mulai Tebak Sekarang →</button>
        </div>
      </div>
    `;

    document.body.appendChild(backdrop);

    backdrop.querySelector('#hs-rev-later').addEventListener('click', () => backdrop.remove());
    backdrop.querySelector('#hs-rev-start').addEventListener('click', () => {
      backdrop.remove();
      reverseBtn.scrollIntoView({ behavior: 'smooth', block: 'center' });
      reverseBtn.click();
    });
  }

  function renderHandoffBanner(anchorParent) {
    const reverseBtn = findReverseGuessButton();
    const existing = document.getElementById('hs-ext-handoff-card');

    // Jika tombol "Giliran P1 Tebak P2" sudah tidak ada (berarti kedua arah sudah selesai)
    if (!reverseBtn) {
      if (existing) existing.remove();
      return;
    }

    const info = parseReportOverview();
    const isP1TurnLink = /[?&]turn=p1\b/.test(window.location.href);

    // Jika dibuka dari tautan balasan (?turn=p1), langsung tampilkan pop-up Mulai Tebak
    if (isP1TurnLink && autoPromptShownForUrl !== window.location.href) {
      autoPromptShownForUrl = window.location.href;
      setTimeout(() => showDirectReverseGuessPopup(info, reverseBtn), 250);
    }

    const card = existing || document.createElement('div');
    card.id = 'hs-ext-handoff-card';
    card.className = 'hs-ext-handoff-card';

    if (isP1TurnLink) {
      card.innerHTML = `
        <div class="hs-ext-handoff-title">🎯 Giliran Kamu (${escapeHtml(info.p1)}) Menebak Jawaban ${escapeHtml(info.p2)}!</div>
        <div class="hs-ext-handoff-desc">
          Klik tombol di bawah untuk langsung menebak pilihan ${escapeHtml(info.p2)} dan melihat hasil akhir 2 arah.
        </div>
        <div class="hs-ext-handoff-actions">
          <button type="button" class="hs-ext-guess-now-btn" id="hs-handoff-guess">🎯 Mulai Tebak Jawaban ${escapeHtml(info.p2)} →</button>
        </div>
      `;
      card.querySelector('#hs-handoff-guess').addEventListener('click', () => reverseBtn.click());
    } else {
      card.innerHTML = `
        <div class="hs-ext-handoff-title">💌 Langkah Terakhir: Giliran ${escapeHtml(info.p1)} Tebak Balik!</div>
        <div class="hs-ext-handoff-desc">
          Jawabanmu sudah tersimpan di link rapor. Kirim balik ke <b>${escapeHtml(info.p1)}</b> lewat WhatsApp dalam 1 klik supaya dia bisa menebak jawabanmu!
        </div>
        <div class="hs-ext-handoff-actions">
          <button type="button" class="hs-ext-wa-btn" id="hs-handoff-wa">📲 Kirim Link Tebak Balik ke WhatsApp</button>
          <button type="button" class="hs-ext-nav-btn" style="flex:0 1 auto;padding:12px 16px;" id="hs-handoff-local">Main Bergantian di HP Ini</button>
        </div>
      `;
      card.querySelector('#hs-handoff-wa').addEventListener('click', () => triggerOneTapWhatsAppHandoff(info, reverseBtn));
      card.querySelector('#hs-handoff-local').addEventListener('click', () => reverseBtn.click());
    }

    if (!existing && anchorParent) {
      anchorParent.prepend(card);
    }
  }

  // ===========================================================================
  // WAJIB ISI NAMA SEBELUM MEMILIH BABAK / MEMULAI SESI
  // ===========================================================================
  function findVisibleNameInput() {
    const inputs = [...document.querySelectorAll('input[type="text"], input:not([type])')].filter(
      (el) => el.offsetParent !== null && !el.readOnly && !el.disabled && !el.closest('.hs-ext-modal-backdrop')
    );
    return inputs.find((el) => /nama|name|panggilan|kamu|pasangan/i.test((el.placeholder || '') + ' ' + (el.id || '') + ' ' + (el.name || ''))) || inputs[0] || null;
  }

  function setNativeInputValue(inputEl, value) {
    const setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value')?.set;
    if (setter) {
      setter.call(inputEl, value);
    } else {
      inputEl.value = value;
    }
    inputEl.dispatchEvent(new Event('input', { bubbles: true }));
    inputEl.dispatchEvent(new Event('change', { bubbles: true }));
  }

  function openMandatoryNameModal(triggerTarget) {
    if (document.getElementById('hs-ext-name-backdrop')) return;

    const isInvite = /[?#]s=/.test(window.location.href);
    const roleLabel = isInvite ? 'Masukkan Nama Panggilanmu (Pemain 2)' : 'Masukkan Nama Panggilanmu Dulu Yuk 💖';

    const backdrop = document.createElement('div');
    backdrop.id = 'hs-ext-name-backdrop';
    backdrop.className = 'hs-ext-modal-backdrop';
    backdrop.innerHTML = `
      <div class="hs-ext-name-modal" role="dialog" aria-modal="true">
        <div style="font-size:2rem;margin-bottom:6px;">💌</div>
        <div style="font-size:1.12rem;font-weight:800;color:#fbcfe8;">${roleLabel}</div>
        <div style="font-size:0.84rem;color:#cbd5e1;margin-top:6px;">
          Nama ini akan tampil di tautan undangan, rapor kecocokan, dan kartu skor kalian.
        </div>
        <input type="text" id="hs-modal-name-field" class="hs-ext-name-input" maxlength="24" placeholder="Contoh: Raka / Ara..." autocomplete="off" />
        <div id="hs-modal-name-err" class="hs-ext-name-err"></div>
        <div style="display:flex;gap:10px;">
          <button type="button" class="hs-ext-nav-btn" id="hs-modal-name-cancel">Batal</button>
          <button type="button" class="hs-ext-btn hs-ext-btn-datenight" style="flex:1.4;" id="hs-modal-name-submit">Lanjut Mulai →</button>
        </div>
      </div>
    `;

    document.body.appendChild(backdrop);
    const field = backdrop.querySelector('#hs-modal-name-field');
    const errEl = backdrop.querySelector('#hs-modal-name-err');
    setTimeout(() => field.focus(), 50);

    const submitName = () => {
      const cleanName = (field.value || '').trim();
      if (cleanName.length < 2) {
        errEl.textContent = '⚠️ Isi nama minimal 2 huruf dulu ya.';
        field.focus();
        return;
      }

      sessionStorage.setItem(isInvite ? 'hs_p2_name' : 'hs_p1_name', cleanName);
      const existingInput = findVisibleNameInput();
      if (existingInput) {
        setNativeInputValue(existingInput, cleanName);
      }

      backdrop.remove();

      // Lanjutkan klik babak/tombol yang tadi tertahan
      if (triggerTarget && typeof triggerTarget.click === 'function') {
        triggerTarget.dataset.hsBypassNameGate = '1';
        triggerTarget.click();
      }
    };

    backdrop.querySelector('#hs-modal-name-submit').addEventListener('click', submitName);
    field.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        submitName();
      }
    });
    backdrop.querySelector('#hs-modal-name-cancel').addEventListener('click', () => backdrop.remove());
    backdrop.addEventListener('click', (e) => {
      if (e.target === backdrop) backdrop.remove();
    });
  }

  document.addEventListener(
    'click',
    (e) => {
      if (isReportVisible() || isQuizActive()) return;

      const clickable = e.target.closest('button, [data-chapter], [data-mode], [data-test], .chapter-card, .mode-card, .test-card, .quiz-card');
      if (!clickable) return;

      if (clickable.dataset.hsBypassNameGate === '1') {
        delete clickable.dataset.hsBypassNameGate;
        return;
      }

      const txt = (clickable.innerText || '').trim();
      const isIgnored = /suara:|masukkan kode|hapus sesi|beranda|reset|tutup|batal|kembali|pasang/i.test(txt);
      if (isIgnored) return;

      const isChapterOrStart =
        clickable.matches('[data-chapter], [data-mode], [data-test], .chapter-card, .mode-card, .test-card, .quiz-card') ||
        /mulai|babak|marathon|lanjut/i.test(txt);

      if (!isChapterOrStart) return;

      const nameInput = findVisibleNameInput();
      const currentVal = nameInput ? (nameInput.value || '').trim() : '';

      if (currentVal.length < 2) {
        e.preventDefault();
        e.stopImmediatePropagation();

        if (nameInput) {
          nameInput.scrollIntoView({ behavior: 'smooth', block: 'center' });
          nameInput.classList.remove('hs-ext-input-required');
          void nameInput.offsetWidth;
          nameInput.classList.add('hs-ext-input-required');
          nameInput.focus();
        }
        openMandatoryNameModal(clickable);
      } else {
        const isInvite = /[?#]s=/.test(window.location.href);
        sessionStorage.setItem(isInvite ? 'hs_p2_name' : 'hs_p1_name', currentVal);
      }
    },
    true
  );

  const STORAGE_NOTES_KEY = 'heartsync_notes_v1';
  const STORAGE_CUMULATIVE_KEY = 'heartsync_cumulative_v1';
  let deferredInstallPrompt = null;
  let cachedReportItems = [];

  if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('./sw.js?v=2.3').then((reg) => {
        reg.update().catch(() => {});
      }).catch(() => {});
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
      const reportContainer = document.getElementById('hs-ext-report-bar')?.parentElement;
      if (reportContainer) renderHandoffBanner(reportContainer);
  }

  function hashText(str) {
    let h = 0;
    for (let i = 0; i < str.length; i++) {
      h = ((h << 5) - h + str.charCodeAt(i)) | 0;
    }
    return 'q_' + Math.abs(h).toString(36);
  }

  function getArchetypeByScore(score) {
    if (score >= 85) return '💖 Soulmate Satu Frekuensi';
    if (score >= 70) return '💕 Partner Saling Melengkapi';
    if (score >= 50) return '🌸 Dinamis & Penuh Warna';
    return '🔥 Beda Sudut, Seru Didiskusikan';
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

    // Hindari menangkap tagline header ("Seberapa Nyambung...")
    const forbiddenHeading = /heartsync|rapor|detail jawaban|filter|seberapa nyambung|kuis kecocokan/i;
    let archetype = '';
    const headings = [...document.querySelectorAll('h2, h3, .archetype, .result-title, .tier-badge')];
    for (const h of headings) {
      if (h.closest('header')) continue;
      const t = (h.innerText || '').trim();
      if (t.length >= 6 && t.length <= 44 && !forbiddenHeading.test(t) && !/\d+%/.test(t) && !/^babak\s+\d+/i.test(t)) {
        archetype = t;
        break;
      }
    }

    if (!archetype) {
      archetype = getArchetypeByScore(score);
    }

    return { p1, p2, score, chapterTitle, archetype };
  }

  function scrapeComparisonItems() {
    const allBlocks = [...document.querySelectorAll('div, article, section, li')];
    const items = [];
    const seen = new Set();

    for (const el of allBlocks) {
      const text = (el.innerText || '').trim();
      if (text.length < 30 || text.length > 1400) continue;
      // Pastikan ini blok soal individual, bukan container besar
      if (el.querySelectorAll('button').length > 2) continue;
      if (el.children.length > 12) continue;

      const hasStatus = /(sama|selaras|cocok|berbeda|beda|berlawanan|red\s*line)/i.test(text);
      const hasQuestionMark = /\?/.test(text) || /soal\s*#?\d+/i.test(text);
      if (!hasStatus || !hasQuestionMark) continue;

      const isRedLine = /red\s*line|berlawanan/i.test(text);
      const isDiff = !isRedLine && /\bberbeda\b|\bbeda\b/i.test(text);

      const lines = text.split('\n').map((l) => l.trim()).filter(Boolean);
      const questionLine =
        lines.find((l) => l.length > 16 && !/^(sama|selaras|berbeda|berlawanan|red line|tebakan|soal)/i.test(l)) || lines[0];

      if (!questionLine || seen.has(questionLine)) continue;
      seen.add(questionLine);

      const ansLines = lines.filter(
        (l) => l !== questionLine && l.length > 2 && !/^(sama|selaras|berbeda|berlawanan|red line)/i.test(l)
      );

      items.push({
        id: hashText(questionLine),
        question: questionLine,
        status: isRedLine ? 'redline' : isDiff ? 'diff' : 'same',
        ans1: ansLines[0] || 'Lihat detail pada rapor',
        ans2: ansLines[1] || 'Lihat detail pada rapor'
      });
    }

    if (items.length >= cachedReportItems.length) {
      cachedReportItems = items;
    }
    return cachedReportItems;
  }

  // ===========================================================================
  // KARTU SKOR VISUAL ROMANTIC PINK & LOVE (1080x1920 PNG)
  // ===========================================================================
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

  function drawSparkle(ctx, x, y, radius, color) {
    ctx.save();
    ctx.translate(x, y);
    ctx.fillStyle = color;
    ctx.beginPath();
    for (let i = 0; i < 4; i++) {
      ctx.rotate(Math.PI / 2);
      ctx.quadraticCurveTo(0, 0, radius, 0);
      ctx.quadraticCurveTo(0, 0, 0, radius);
    }
    ctx.fill();
    ctx.restore();
  }

  function downloadScoreCardPng() {
    const info = parseReportOverview();
    const items = scrapeComparisonItems();

    // Hitung statistik akurat (fallback ke parser teks tombol filter jika DOM tersembunyi)
    let sameCount = items.filter((i) => i.status === 'same').length;
    let diffCount = items.filter((i) => i.status === 'diff').length;
    let redCount = items.filter((i) => i.status === 'redline').length;

    if (sameCount === 0 && diffCount === 0 && redCount === 0) {
      const bodyTxt = document.body.innerText || '';
      const mSame = bodyTxt.match(/Sama\s*Saja\s*\((\d+)\)/i);
      const mDiff = bodyTxt.match(/Berbeda\s*Saja\s*\((\d+)\)/i);
      const mRed = bodyTxt.match(/Red\s*Line\s*\((\d+)\)/i);
      if (mSame) sameCount = parseInt(mSame[1], 10);
      if (mDiff) diffCount = parseInt(mDiff[1], 10);
      if (mRed) redCount = parseInt(mRed[1], 10);
    }

    const canvas = document.createElement('canvas');
    canvas.width = 1080;
    canvas.height = 1920;
    const ctx = canvas.getContext('2d');

    // 1. Latar Gradien Pastel Sakura -> Rose Pink -> Berry Magenta
    const bgGrad = ctx.createLinearGradient(0, 0, 1080, 1920);
    bgGrad.addColorStop(0, '#ffe4e6');    // Soft Sakura Blush
    bgGrad.addColorStop(0.28, '#fbcfe8'); // Sweet Pastel Pink
    bgGrad.addColorStop(0.65, '#f472b6'); // Vibrant Rose Pink
    bgGrad.addColorStop(1, '#be185d');    // Deep Romantic Berry
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, 1080, 1920);

    // 2. Bokeh Cahaya Hangat
    const bokehs = [
      { x: 160, y: 220, r: 340, c: 'rgba(255, 255, 255, 0.55)' },
      { x: 920, y: 420, r: 360, c: 'rgba(255, 241, 242, 0.45)' },
      { x: 200, y: 1480, r: 400, c: 'rgba(255, 228, 230, 0.30)' },
      { x: 900, y: 1750, r: 340, c: 'rgba(253, 164, 175, 0.38)' }
    ];
    bokehs.forEach((b) => {
      const rg = ctx.createRadialGradient(b.x, b.y, 10, b.x, b.y, b.r);
      rg.addColorStop(0, b.c);
      rg.addColorStop(1, 'rgba(255, 255, 255, 0)');
      ctx.fillStyle = rg;
      ctx.beginPath();
      ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
      ctx.fill();
    });

    // 3. Taburan Hati Melayang & Kilau Sparkle di Latar
    const floatingHearts = [
      { x: 120, y: 150, s: 54, c: 'rgba(225, 29, 72, 0.22)', r: -0.28 },
      { x: 950, y: 185, s: 64, c: 'rgba(255, 255, 255, 0.55)', r: 0.25 },
      { x: 95, y: 620, s: 38, c: 'rgba(219, 39, 119, 0.20)', r: -0.2 },
      { x: 975, y: 780, s: 48, c: 'rgba(255, 255, 255, 0.45)', r: 0.2 },
      { x: 130, y: 1250, s: 56, c: 'rgba(255, 255, 255, 0.32)', r: -0.25 },
      { x: 940, y: 1360, s: 42, c: 'rgba(255, 228, 230, 0.40)', r: 0.18 },
      { x: 175, y: 1785, s: 52, c: 'rgba(255, 241, 242, 0.35)', r: -0.2 },
      { x: 910, y: 1770, s: 60, c: 'rgba(255, 241, 242, 0.42)', r: 0.26 }
    ];
    floatingHearts.forEach((h) => drawHeart(ctx, h.x, h.y, h.s, h.c, h.r));

    drawSparkle(ctx, 210, 320, 22, 'rgba(255, 255, 255, 0.85)');
    drawSparkle(ctx, 875, 310, 26, 'rgba(255, 255, 255, 0.85)');
    drawSparkle(ctx, 845, 980, 20, 'rgba(255, 255, 255, 0.75)');
    drawSparkle(ctx, 235, 1020, 18, 'rgba(255, 255, 255, 0.75)');

    // 4. Kartu Utama Putih-Pink Glassmorphism dengan Shadow Lembut
    ctx.save();
    ctx.shadowColor = 'rgba(136, 19, 55, 0.22)';
    ctx.shadowBlur = 45;
    ctx.shadowOffsetY = 20;
    ctx.fillStyle = 'rgba(255, 255, 255, 0.86)';
    roundRect(ctx, 72, 125, 936, 1670, 60);
    ctx.fill();
    ctx.restore();

    // Bingkai Dalam Rose Gold / Pink
    ctx.strokeStyle = 'rgba(244, 114, 182, 0.55)';
    ctx.lineWidth = 4;
    roundRect(ctx, 94, 147, 892, 1626, 46);
    ctx.stroke();

    // 5. Mahkota Dua Hati Bertaut di Puncak Kartu
    drawHeart(ctx, 516, 175, 58, '#f43f5e', -0.18);
    drawHeart(ctx, 566, 182, 50, '#ec4899', 0.20);

    // Label Brand
    ctx.fillStyle = '#db2777';
    ctx.font = '800 28px system-ui, -apple-system, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('HEARTSYNC  •  LOVE REPORT CARD', 540, 282);

    // Nama Pasangan Besar & Kontras Tinggi
    ctx.fillStyle = '#881337';
    ctx.font = '800 64px system-ui, -apple-system, sans-serif';
    ctx.fillText(`${info.p1}  ♥  ${info.p2}`, 540, 380);

    // Garis Hias dengan 3 Hati Kecil
    ctx.strokeStyle = 'rgba(244, 114, 182, 0.45)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(220, 428);
    ctx.lineTo(465, 428);
    ctx.moveTo(615, 428);
    ctx.lineTo(860, 428);
    ctx.stroke();
    drawHeart(ctx, 505, 417, 20, '#f472b6', 0);
    drawHeart(ctx, 540, 413, 26, '#e11d48', 0);
    drawHeart(ctx, 575, 417, 20, '#f472b6', 0);

    // Pill Judul Babak
    const shortChapter = info.chapterTitle.length > 42 ? info.chapterTitle.slice(0, 42) + '…' : info.chapterTitle;
    ctx.fillStyle = '#fce7f3';
    roundRect(ctx, 160, 462, 760, 64, 32);
    ctx.fill();
    ctx.fillStyle = '#9d174d';
    ctx.font = '700 28px system-ui, -apple-system, sans-serif';
    ctx.fillText(shortChapter, 540, 503);

    // 6. Cincin Skor Kecocokan dengan Latar Hati Pink Besar
    const cx = 540;
    const cy = 805;
    const radius = 220;

    // Lingkaran Blush Lembut di Belakang Cincin
    ctx.fillStyle = '#fff1f2';
    ctx.beginPath();
    ctx.arc(cx, cy, radius + 34, 0, Math.PI * 2);
    ctx.fill();

    // Watermark Hati Pink di Tengah Cincin
    drawHeart(ctx, cx, cy - 135, 270, 'rgba(251, 207, 232, 0.55)', 0);

    // Track Cincin
    ctx.strokeStyle = '#fce7f3';
    ctx.lineWidth = 34;
    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, Math.PI * 2);
    ctx.stroke();

    // Progres Cincin Gradasi Rose -> Magenta
    const ringGrad = ctx.createLinearGradient(cx - radius, cy - radius, cx + radius, cy + radius);
    ringGrad.addColorStop(0, '#fb7185');
    ringGrad.addColorStop(0.5, '#e11d48');
    ringGrad.addColorStop(1, '#c026d3');
    ctx.strokeStyle = ringGrad;
    ctx.lineCap = 'round';
    ctx.lineWidth = 34;
    ctx.beginPath();
    const endAngle = -Math.PI / 2 + (Math.PI * 2 * Math.min(100, Math.max(0, info.score))) / 100;
    ctx.arc(cx, cy, radius, -Math.PI / 2, endAngle);
    ctx.stroke();

    // Angka Persentase Besar
    ctx.fillStyle = '#881337';
    ctx.font = '900 132px system-ui, -apple-system, sans-serif';
    ctx.fillText(`${info.score}%`, cx, cy + 34);

    ctx.fillStyle = '#be185d';
    ctx.font = '800 26px system-ui, -apple-system, sans-serif';
    ctx.fillText('SKOR KECOCOKAN', cx, cy + 94);

    // 7. Badge Gelar Pasangan (Archetype)
    const badgeGrad = ctx.createLinearGradient(170, 1095, 910, 1095);
    badgeGrad.addColorStop(0, '#f43f5e');
    badgeGrad.addColorStop(1, '#db2777');
    ctx.fillStyle = badgeGrad;
    roundRect(ctx, 170, 1095, 740, 92, 46);
    ctx.fill();

    ctx.fillStyle = '#ffffff';
    ctx.font = '800 35px system-ui, -apple-system, sans-serif';
    ctx.fillText(info.archetype, 540, 1152);

    // 8. Tiga Kotak Statistik Pastel Pink dengan Ikon Hati
    const stats = [
      { label: 'SEHATI', val: sameCount, bg: '#ffe4e6', border: '#fda4af', heart: '#e11d48', num: '#9f1239' },
      { label: 'BEDA SUDUT', val: diffCount, bg: '#fdf2f8', border: '#f9a8d4', heart: '#db2777', num: '#831843' },
      { label: 'RED LINE', val: redCount, bg: '#fff1f2', border: '#fecdd3', heart: '#be123c', num: '#881337' }
    ];

    stats.forEach((st, idx) => {
      const boxW = 264;
      const startX = 114 + idx * (boxW + 30);
      const boxY = 1250;

      ctx.fillStyle = st.bg;
      roundRect(ctx, startX, boxY, boxW, 224, 34);
      ctx.fill();

      ctx.strokeStyle = st.border;
      ctx.lineWidth = 3;
      roundRect(ctx, startX, boxY, boxW, 224, 34);
      ctx.stroke();

      drawHeart(ctx, startX + boxW / 2, boxY + 28, 28, st.heart, 0);

      ctx.fillStyle = st.num;
      ctx.font = '900 66px system-ui, -apple-system, sans-serif';
      ctx.fillText(String(st.val), startX + boxW / 2, boxY + 132);

      ctx.fillStyle = '#9d174d';
      ctx.font = '800 23px system-ui, -apple-system, sans-serif';
      ctx.fillText(st.label, startX + boxW / 2, boxY + 186);
    });

    // 9. Footer Romantis
    drawHeart(ctx, 540, 1545, 34, '#f43f5e', 0);
    ctx.fillStyle = '#9d174d';
    ctx.font = '700 27px system-ui, -apple-system, sans-serif';
    ctx.fillText('Made with Love • HeartSync Couple Quiz', 540, 1626);

    ctx.fillStyle = '#be185d';
    ctx.font = '800 29px system-ui, -apple-system, sans-serif';
    ctx.fillText('uwuwbhaoo.github.io/heartsync', 540, 1678);

    const safeP1 = info.p1.replace(/[^a-zA-Z0-9]/g, '') || 'P1';
    const safeP2 = info.p2.replace(/[^a-zA-Z0-9]/g, '') || 'P2';
    const link = document.createElement('a');
    link.download = `HeartSync-PinkLoveCard-${safeP1}-${safeP2}.png`;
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
              💖 Simpan Kartu Skor (PNG 9:16)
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
      const reportContainer = document.getElementById('hs-ext-report-bar')?.parentElement;
      if (reportContainer) renderHandoffBanner(reportContainer);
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