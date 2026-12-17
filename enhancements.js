(() => {
  'use strict';

  const STORAGE_NOTES_KEY = 'heartsync_notes_v1';
  const MASTER_STORAGE_KEY = 'heartsync_master_v28';
  let deferredInstallPrompt = null;
  let autoPromptShownForUrl = '';

  if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('./sw.js?v=2.9').then((reg) => {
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

  function showIosSafariInstallGuide() {
    if (document.getElementById('hs-ext-ios-pwa-banner')) return;
    if (sessionStorage.getItem('hs_ios_pwa_dismissed') === '1') return;

    const ua = navigator.userAgent || '';
    const isIos = /iPad|iPhone|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    const isSafari = /Safari/.test(ua) && !/CriOS|FxiOS|OPiOS|EdgiOS/.test(ua);
    const isStandalone = window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true;

    if (!isIos || !isSafari || isStandalone) return;

    const banner = document.createElement('div');
    banner.id = 'hs-ext-ios-pwa-banner';
    banner.className = 'hs-ext-pwa-banner hs-ext-ios-banner';
    banner.innerHTML = `
      <span style="line-height:1.35;text-align:left;">
        📲 <strong>Pasang di iPhone:</strong> Tap ikon <strong>Share</strong> (kotak panah atas) di Safari → pilih <strong>Add to Home Screen</strong>
      </span>
      <button type="button" class="hs-ext-pwa-close" aria-label="Tutup">×</button>
    `;
    banner.querySelector('.hs-ext-pwa-close').addEventListener('click', () => {
      sessionStorage.setItem('hs_ios_pwa_dismissed', '1');
      banner.remove();
    });
    document.body.appendChild(banner);
  }

  function isReportVisible() {
    const repScreen = document.getElementById('screen-report');
    return !!(repScreen && repScreen.classList.contains('active'));
  }

  function isQuizActive() {
    const quizScreen = document.getElementById('screen-quiz');
    return !!(quizScreen && quizScreen.classList.contains('active'));
  }

  window.addEventListener('beforeunload', (e) => {
    if (isQuizActive()) {
      e.preventDefault();
      e.returnValue = '';
    }
  });

  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function showInlineToast(msg) {
    const el = document.getElementById('toast');
    if (!el) return;
    el.textContent = msg;
    el.classList.remove('hidden');
    clearTimeout(el._timer);
    el._timer = setTimeout(() => el.classList.add('hidden'), 2800);
  }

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
    const afterEl = document.getElementById('hs-ext-handoff-card') || document.getElementById('hs-ext-report-bar');
    renderPrintableNotesSection(afterEl);
    if (window.app && typeof window.app.refreshPrintDossier === 'function') {
      window.app.refreshPrintDossier();
    }
  }

  function getArchetypeByScore(score) {
    if (score >= 85) return '💖 Soulmate Satu Frekuensi';
    if (score >= 70) return '💕 Partner Saling Melengkapi';
    if (score >= 50) return '🌸 Dinamis & Penuh Warna';
    return '🔥 Beda Sudut, Seru Didiskusikan';
  }

  // ===========================================================================
  // DATA LANGSUNG DARI STATE APP
  // ===========================================================================
  function getStructuredReportData() {
    const state = window.app?.getState?.();
    const ev = window.app?.getEval?.();

    if (state && ev) {
      const deckMeta = (typeof DECKS_META !== 'undefined')
        ? DECKS_META.find((d) => d.id === Number(state.deckId))
        : null;
      const chapterTitle = state.isMasterView
        ? `Rapor Gabungan (${ev.scoredCount}/${typeof QUESTIONS_DB !== 'undefined' ? QUESTIONS_DB.length : 254} Soal)`
        : (deckMeta ? deckMeta.title : 'Sesi Kecocokan Pasangan');

      const items = (ev.evaluatedItems || []).map((it) => ({
        key: `q_${it.q.id}`,
        qId: it.q.id,
        category: it.q.category,
        question: it.q.question,
        status: it.status === 'redline'
          ? 'redline'
          : (it.status === 'aligned' ? 'same' : (it.status === 'skipped' ? 'skipped' : 'diff')),
        ans1: it.p1Text,
        ans2: it.p2Text
      }));

      return {
        p1: ev.p1Name || 'Pemain 1',
        p2: ev.p2Name || 'Pemain 2',
        score: ev.overallPct ?? 0,
        chapterTitle,
        archetype: getArchetypeByScore(ev.overallPct ?? 0),
        sameCount: ev.countPink ?? 0,
        diffCount: (ev.countPurple ?? 0) + (ev.countBlue ?? 0),
        redCount: ev.countRed ?? 0,
        items
      };
    }

    return {
      p1: 'Pemain 1',
      p2: 'Pemain 2',
      score: 0,
      chapterTitle: 'Sesi Kecocokan Pasangan',
      archetype: getArchetypeByScore(0),
      sameCount: 0,
      diffCount: 0,
      redCount: 0,
      items: []
    };
  }

  // ===========================================================================
  // ESTAFET OTOMATIS 1-KLIK WHATSAPP (SINKRON & AMAN SAFARI iOS)
  // ===========================================================================
  function findReverseGuessButton() {
    const btn = document.getElementById('p1-empathy-btn');
    if (btn && !btn.classList.contains('hidden')) return btn;
    return null;
  }

  function triggerOneTapWhatsAppHandoff(info) {
    const shareUrl = window.app?.getReportShareUrl
      ? window.app.getReportShareUrl(true)
      : window.location.href;

    const msg = `Aku udah selesai jawab & nebak jawabanmu di HeartSync (${info.chapterTitle})! 💖\n\nSekarang giliran kamu nebak jawaban aku di link ini ya:\n${shareUrl}`;
    const waUrl = `https://wa.me/?text=${encodeURIComponent(msg)}`;

    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(msg).catch(() => {});
      }
    } catch {}

    window.open(waUrl, '_blank', 'noopener');
    showInlineToast('📲 Membuka WhatsApp & menyalin pesan...');
  }

  function showDirectReverseGuessPopup(info, reverseBtn) {
    if (document.getElementById('hs-ext-reverse-modal')) return;

    const backdrop = document.createElement('div');
    backdrop.id = 'hs-ext-reverse-modal';
    backdrop.className = 'hs-ext-modal-backdrop';
    backdrop.innerHTML = `
      <div class="hs-ext-name-modal" role="dialog" aria-modal="true">
        <div style="font-size:2.3rem;margin-bottom:6px;">🎯</div>
        <div style="font-size:1.15rem;font-weight:800;color:#be1255;">
          Giliran ${escapeHtml(info.p1)} Tebak Jawaban ${escapeHtml(info.p2)}!
        </div>
        <div style="font-size:0.86rem;color:#5c4550;margin:10px 0 18px;line-height:1.5;">
          <strong>${escapeHtml(info.p2)}</strong> sudah selesai menebak jawabanmu. Sekarang giliranmu menebak pilihan ${escapeHtml(info.p2)} untuk membuka skor akhir 2 arah!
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
      const targetBtn = findReverseGuessButton() || reverseBtn;
      if (targetBtn) {
        targetBtn.scrollIntoView({ behavior: 'smooth', block: 'center' });
        targetBtn.click();
      }
    });
  }

  function renderHandoffBanner(anchorParent, afterEl) {
    const reverseBtn = findReverseGuessButton();
    const existing = document.getElementById('hs-ext-handoff-card');

    if (!reverseBtn) {
      if (existing) existing.remove();
      return null;
    }

    const info = getStructuredReportData();
    const isP1TurnLink = /[?&]turn=p1\b/.test(window.location.href);

    if (isP1TurnLink && autoPromptShownForUrl !== window.location.href) {
      autoPromptShownForUrl = window.location.href;
      setTimeout(() => showDirectReverseGuessPopup(info, reverseBtn), 250);
    }

    const sig = `${isP1TurnLink ? 'p1' : 'p2'}|${info.p1}|${info.p2}|${info.chapterTitle}`;
    if (existing && existing.dataset.hsSig === sig) {
      if (existing.parentElement !== anchorParent) {
        if (afterEl) afterEl.insertAdjacentElement('afterend', existing);
        else if (anchorParent) anchorParent.prepend(existing);
      }
      return existing;
    }

    const card = existing || document.createElement('div');
    card.id = 'hs-ext-handoff-card';
    card.className = 'hs-ext-handoff-card';
    card.dataset.hsSig = sig;

    if (isP1TurnLink) {
      card.innerHTML = `
        <div class="hs-ext-handoff-title">🎯 Giliran Kamu (${escapeHtml(info.p1)}) Menebak Jawaban ${escapeHtml(info.p2)}!</div>
        <div class="hs-ext-handoff-desc">
          Klik tombol di bawah untuk langsung menebak pilihan <b>${escapeHtml(info.p2)}</b> dan melihat hasil akhir 2 arah.
        </div>
        <div class="hs-ext-handoff-actions">
          <button type="button" class="hs-ext-guess-now-btn" id="hs-handoff-guess">🎯 Mulai Tebak Jawaban ${escapeHtml(info.p2)} →</button>
        </div>
      `;
      card.querySelector('#hs-handoff-guess').addEventListener('click', () => {
        const btn = findReverseGuessButton();
        if (btn) btn.click();
      });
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
      card.querySelector('#hs-handoff-wa').addEventListener('click', () => {
        triggerOneTapWhatsAppHandoff(getStructuredReportData());
      });
      card.querySelector('#hs-handoff-local').addEventListener('click', () => {
        const btn = findReverseGuessButton();
        if (btn) btn.click();
      });
    }

    if (!existing) {
      if (afterEl) afterEl.insertAdjacentElement('afterend', card);
      else if (anchorParent) anchorParent.prepend(card);
    }
    return card;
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
        <div style="font-size:1.12rem;font-weight:800;color:#be1255;">${roleLabel}</div>
        <div style="font-size:0.84rem;color:#5c4550;margin-top:6px;">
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

      const clickable = e.target.closest('button, [data-chapter], [data-mode], [data-test], .deck-card');
      if (!clickable) return;

      if (clickable.dataset.hsBypassNameGate === '1') {
        delete clickable.dataset.hsBypassNameGate;
        return;
      }

      const txt = (clickable.innerText || '').trim();
      const isIgnored = /suara:|masukkan kode|hapus sesi|beranda|reset|tutup|batal|kembali|pasang|buka rapor gabungan|sync|backup|gabungkan/i.test(txt);
      if (isIgnored) return;

      const isChapterOrStart =
        clickable.matches('.deck-card') ||
        /mulai jawab sekarang|mulai babak ini/i.test(txt);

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

  // ===========================================================================
  // MODAL CROSS-DEVICE SMART MERGE (BACKUP & GABUNG LINTAS BABAK)
  // ===========================================================================
  function openMasterSyncModal() {
    if (document.getElementById('hs-ext-sync-modal')) return;

    const store = window.app?.getMasterStore ? window.app.getMasterStore() : {};
    const hasData = Object.keys(store).length > 0;
    const syncToken = hasData && window.app?.exportMasterBackupCode
      ? window.app.exportMasterBackupCode()
      : '';

    const backdrop = document.createElement('div');
    backdrop.id = 'hs-ext-sync-modal';
    backdrop.className = 'hs-ext-modal-backdrop';
    backdrop.innerHTML = `
      <div class="hs-ext-modal" role="dialog" aria-modal="true">
        <div class="hs-ext-modal-top">
          <span class="hs-ext-status-tag" style="background:#fce7f3;color:#be1255;border:1px solid rgba(225,29,104,0.3);">
            🔄 Cross-Device Smart Merge
          </span>
          <button type="button" class="hs-ext-pwa-close" id="hs-sync-close">✕</button>
        </div>
        <h3 style="font-family:var(--font-serif);font-size:1.18rem;color:#1f1219;margin-bottom:6px;">
          Sinkronisasi &amp; Gabung Progres Antar HP
        </h3>
        <p style="font-size:0.84rem;color:#5c4550;margin-bottom:14px;line-height:1.45;">
          Mencicil Babak 1–10 di dua HP berbeda? Salin kode sync dari HP pertama lalu tempel di HP kedua untuk menggabungkan seluruh jawaban &amp; riwayat skor tanpa menimpa babak lain.
        </p>

        ${hasData ? `
          <div style="background:#fdf6f8;border:1px solid rgba(225,29,104,0.18);border-radius:14px;padding:12px;margin-bottom:14px;">
            <div style="font-size:0.82rem;font-weight:700;color:#be1255;margin-bottom:6px;">1. Ekspor dari HP Ini:</div>
            <div style="display:flex;gap:8px;flex-wrap:wrap;">
              <button type="button" class="hs-ext-wa-btn" style="padding:9px 14px;font-size:0.82rem;" id="hs-sync-copy-wa">📲 Kirim Kode Sync ke WhatsApp</button>
              <button type="button" class="hs-ext-nav-btn" style="padding:9px 12px;font-size:0.82rem;" id="hs-sync-copy-code">📋 Salin Kode</button>
              <button type="button" class="hs-ext-nav-btn" style="padding:9px 12px;font-size:0.82rem;" id="hs-sync-dl-json">📦 Unduh .JSON</button>
            </div>
          </div>
        ` : ''}

        <div style="background:#fff;border:1px solid rgba(92,69,80,0.18);border-radius:14px;padding:12px;">
          <div style="font-size:0.82rem;font-weight:700;color:#1f1219;margin-bottom:6px;">
            ${hasData ? '2. Gabungkan Kode / File dari HP Pasangan:' : 'Tempel Kode Sync / Pilih File Backup (.json):'}
          </div>
          <textarea id="hs-sync-import-input" class="hs-ext-note-input" style="min-height:72px;font-size:0.8rem;" placeholder="Tempel kode HSMASTER1:... atau isi JSON backup di sini..."></textarea>
          <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-top:8px;flex-wrap:wrap;">
            <label style="font-size:0.8rem;font-weight:700;color:#be1255;cursor:pointer;text-decoration:underline;">
              📂 Pilih File .JSON
              <input type="file" id="hs-sync-file-input" accept=".json,application/json" style="display:none;" />
            </label>
            <button type="button" class="hs-ext-btn hs-ext-btn-datenight" style="padding:9px 16px;font-size:0.84rem;" id="hs-sync-merge-btn">
              🔄 Gabungkan Sekarang
            </button>
          </div>
        </div>
      </div>
    `;

    document.body.appendChild(backdrop);

    backdrop.querySelector('#hs-sync-close').addEventListener('click', () => backdrop.remove());
    backdrop.addEventListener('click', (e) => {
      if (e.target === backdrop) backdrop.remove();
    });

    if (hasData) {
      backdrop.querySelector('#hs-sync-copy-wa').addEventListener('click', () => {
        const msg = `Ini kode sync progres HeartSync lintas babak kita 💖 Salin pesan ini lalu tempel di menu "Sync / Backup HP" ya:\n\n${syncToken}`;
        try { navigator.clipboard?.writeText(msg).catch(() => {}); } catch {}
        window.open(`https://wa.me/?text=${encodeURIComponent(msg)}`, '_blank', 'noopener');
      });

      backdrop.querySelector('#hs-sync-copy-code').addEventListener('click', () => {
        navigator.clipboard?.writeText(syncToken);
        showInlineToast('📋 Kode HSMASTER1 berhasil disalin!');
      });

      backdrop.querySelector('#hs-sync-dl-json').addEventListener('click', () => {
        window.app?.downloadMasterBackupFile?.();
      });
    }

    const fileInp = backdrop.querySelector('#hs-sync-file-input');
    const textInp = backdrop.querySelector('#hs-sync-import-input');

    fileInp.addEventListener('change', (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        textInp.value = String(reader.result || '');
        showInlineToast(`📄 File "${file.name}" siap digabungkan.`);
      };
      reader.readAsText(file);
    });

    backdrop.querySelector('#hs-sync-merge-btn').addEventListener('click', () => {
      const raw = textInp.value.trim();
      if (!raw) {
        showInlineToast('⚠️ Tempel kode sync atau pilih file .json dulu ya.');
        return;
      }
      const res = window.app?.importMasterBackup?.(raw);
      if (!res || !res.ok) {
        showInlineToast(`⚠️ ${res?.error || 'Gagal menggabungkan backup.'}`);
        return;
      }
      backdrop.remove();
      syncEnhancementsUI();
      showInlineToast(`✅ Smart Merge sukses! Total ${res.totalDecks} babak (${res.totalQuestions} soal) tergabung.`);
    });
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

  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function downloadScoreCardPng() {
    const info = getStructuredReportData();

    const canvas = document.createElement('canvas');
    canvas.width = 1080;
    canvas.height = 1920;
    const ctx = canvas.getContext('2d');

    const bgGrad = ctx.createLinearGradient(0, 0, 1080, 1920);
    bgGrad.addColorStop(0, '#ffe4e6');
    bgGrad.addColorStop(0.28, '#fbcfe8');
    bgGrad.addColorStop(0.65, '#f472b6');
    bgGrad.addColorStop(1, '#be185d');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, 1080, 1920);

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

    ctx.save();
    ctx.shadowColor = 'rgba(136, 19, 55, 0.22)';
    ctx.shadowBlur = 45;
    ctx.shadowOffsetY = 20;
    ctx.fillStyle = 'rgba(255, 255, 255, 0.88)';
    roundRect(ctx, 72, 125, 936, 1670, 60);
    ctx.fill();
    ctx.restore();

    ctx.strokeStyle = 'rgba(244, 114, 182, 0.55)';
    ctx.lineWidth = 4;
    roundRect(ctx, 94, 147, 892, 1626, 46);
    ctx.stroke();

    drawHeart(ctx, 516, 175, 58, '#f43f5e', -0.18);
    drawHeart(ctx, 566, 182, 50, '#ec4899', 0.20);

    ctx.fillStyle = '#db2777';
    ctx.font = '800 28px system-ui, -apple-system, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('HEARTSYNC  •  LOVE REPORT CARD', 540, 282);

    ctx.fillStyle = '#881337';
    ctx.font = '800 64px system-ui, -apple-system, sans-serif';
    ctx.fillText(`${info.p1}  ♥  ${info.p2}`, 540, 380);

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

    const shortChapter = info.chapterTitle.length > 42 ? info.chapterTitle.slice(0, 42) + '…' : info.chapterTitle;
    ctx.fillStyle = '#fce7f3';
    roundRect(ctx, 160, 462, 760, 64, 32);
    ctx.fill();
    ctx.fillStyle = '#9d174d';
    ctx.font = '700 28px system-ui, -apple-system, sans-serif';
    ctx.fillText(shortChapter, 540, 503);

    const cx = 540;
    const cy = 805;
    const radius = 220;

    ctx.fillStyle = '#fff1f2';
    ctx.beginPath();
    ctx.arc(cx, cy, radius + 34, 0, Math.PI * 2);
    ctx.fill();

    drawHeart(ctx, cx, cy - 135, 270, 'rgba(251, 207, 232, 0.55)', 0);

    ctx.strokeStyle = '#fce7f3';
    ctx.lineWidth = 34;
    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, Math.PI * 2);
    ctx.stroke();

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

    ctx.fillStyle = '#881337';
    ctx.font = '900 132px system-ui, -apple-system, sans-serif';
    ctx.fillText(`${info.score}%`, cx, cy + 34);

    ctx.fillStyle = '#be185d';
    ctx.font = '800 26px system-ui, -apple-system, sans-serif';
    ctx.fillText('SKOR KECOCOKAN', cx, cy + 94);

    const badgeGrad = ctx.createLinearGradient(170, 1095, 910, 1095);
    badgeGrad.addColorStop(0, '#f43f5e');
    badgeGrad.addColorStop(1, '#db2777');
    ctx.fillStyle = badgeGrad;
    roundRect(ctx, 170, 1095, 740, 92, 46);
    ctx.fill();

    ctx.fillStyle = '#ffffff';
    ctx.font = '800 35px system-ui, -apple-system, sans-serif';
    ctx.fillText(info.archetype, 540, 1152);

    const stats = [
      { label: 'SEHATI', val: info.sameCount, bg: '#ffe4e6', border: '#fda4af', heart: '#e11d48', num: '#9f1239' },
      { label: 'BEDA SUDUT', val: info.diffCount, bg: '#fdf2f8', border: '#f9a8d4', heart: '#db2777', num: '#831843' },
      { label: 'RED LINE', val: info.redCount, bg: '#fff1f2', border: '#fecdd3', heart: '#be123c', num: '#881337' }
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

  // ===========================================================================
  // KARTU OBROLAN DATE NIGHT
  // ===========================================================================
  function generateNeutralPrompt(questionText) {
    const q = questionText.toLowerCase();
    if (/uang|gaji|tabung|utang|paylater|cicil|finansial|sandwich|ortu|orang tua|aset|rekening/.test(q)) {
      return '💡 Pemantik Obrolan: Ceritakan pengalaman keluarga atau kekhawatiran finansial apa yang paling memengaruhi pilihanmu di topik ini. Fokus pahami rasa aman masing-masing, bukan mencari siapa yang paling hemat/boros.';
    }
    if (/mantan|masa lalu|cemburu|lawan jenis|circle|privasi|hp|chat|sharenting|story/.test(q)) {
      return '💡 Pemantik Obrolan: Batas kepercayaan seperti apa yang membuatmu merasa paling tenang tanpa merasa dikekang? Jelaskan kebutuhan rasa amanmu secara spesifik.';
    }
    if (/marah|berantem|konflik|diam|silent|maaf|emosi|deadlock/.test(q)) {
      return '💡 Pemantik Obrolan: Saat emosi atau kebuntuan terjadi, langkah kecil apa dari pasangan yang paling membantu meredakan suasana, dan hal apa yang sebaiknya dihindari?';
    }
    if (/nikah|lamaran|resepsi|anak|parenting|rumah|tinggal|ibadah|mertua|tidur|intim|kb/.test(q)) {
      return '💡 Pemantik Obrolan: Bayangkan kehidupan serumah nanti—aturan praktis seperti apa yang paling realistis dan nyaman buat kita berdua di topik ini?';
    }
    return '💡 Pemantik Obrolan (Aturan 2 Menit): Masing-masing jelaskan alasan di balik pilihanmu selama 2 menit tanpa dipotong, lalu rangkum satu titik temu yang bisa disepakati bersama.';
  }

  function openDateNightModal() {
    const info = getStructuredReportData();
    const items = info.items.filter((i) => i.status === 'redline' || i.status === 'diff');
    if (items.length === 0) {
      alert('Keren! Tidak ada jawaban berbeda atau Red Line yang ditemukan pada sesi ini.');
      return;
    }

    let idx = 0;
    const backdrop = document.createElement('div');
    backdrop.className = 'hs-ext-modal-backdrop';

    const renderCard = () => {
      const item = items[idx];
      const notes = getNotesMap();
      const savedNote = notes[item.key] || '';
      const isRed = item.status === 'redline';

      backdrop.innerHTML = `
        <div class="hs-ext-modal" role="dialog" aria-modal="true">
          <div class="hs-ext-modal-top">
            <span class="hs-ext-status-tag ${isRed ? 'hs-ext-status-red' : 'hs-ext-status-diff'}">
              ${isRed ? '🚨 Red Line / Berlawanan' : '⚡ Beda Perspektif'} • Soal #${item.qId} (${idx + 1}/${items.length})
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
          <label class="hs-ext-note-label" for="hs-dn-note">📝 Catatan Kesepakatan Kita (Otomatis tersimpan &amp; ikut tercetak di PDF)</label>
          <textarea id="hs-dn-note" class="hs-ext-note-input" placeholder="Tulis hasil obrolan atau kompromi kalian di sini...">${escapeHtml(savedNote)}</textarea>
          <div class="hs-ext-modal-nav">
            <button type="button" class="hs-ext-nav-btn" id="hs-dn-prev" ${idx === 0 ? 'disabled' : ''}>← Sebelumnya</button>
            <button type="button" class="hs-ext-nav-btn hs-ext-nav-primary" id="hs-dn-next">${idx === items.length - 1 ? 'Selesai ✓' : 'Kartu Berikutnya →'}</button>
          </div>
        </div>
      `;

      backdrop.querySelector('#hs-dn-close').addEventListener('click', () => backdrop.remove());
      backdrop.querySelector('#hs-dn-note').addEventListener('input', (e) => {
        saveNoteForKey(item.key, e.target.value);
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

  function renderPrintableNotesSection(afterEl) {
    const info = getStructuredReportData();
    const notes = getNotesMap();
    const matched = info.items.filter((i) => notes[i.key]);

    let container = document.getElementById('hs-ext-print-notes');
    if (matched.length === 0) {
      if (container) container.remove();
      return null;
    }

    const sig = matched.map((m) => `${m.qId}:${notes[m.key]}`).join('|');
    const anchor = afterEl || document.getElementById('hs-ext-handoff-card') || document.getElementById('hs-ext-report-bar');
    if (container && container.dataset.hsSig === sig) {
      return container;
    }

    const isNew = !container;
    if (!container) {
      container = document.createElement('div');
      container.id = 'hs-ext-print-notes';
      container.className = 'hs-ext-print-notes';
    }
    container.dataset.hsSig = sig;
    container.innerHTML = `
      <div style="font-weight:800;margin-bottom:8px;font-size:0.95rem;color:#be1255;">📝 Catatan Kesepakatan Date Night (${matched.length})</div>
      ${matched
        .map(
          (m) => `
        <div style="padding:8px 0;border-top:1px solid rgba(225,29,104,0.15);font-size:0.85rem;">
          <div style="font-weight:700;color:#1f1219;margin-bottom:3px;">#${m.qId} · ${escapeHtml(m.question)}</div>
          <div style="color:#be1255;font-weight:600;">Kesepakatan: ${escapeHtml(notes[m.key])}</div>
        </div>`
        )
        .join('')}
    `;

    if (isNew) {
      if (anchor) anchor.insertAdjacentElement('afterend', container);
      else document.body.appendChild(container);
    }
    return container;
  }

  // ===========================================================================
  // PANEL RAPOR GABUNGAN LINTAS BABAK + LONGITUDINAL PULSE CHECK
  // ===========================================================================
  function formatLongitudinalBadge(c) {
    const hist = Array.isArray(c.history) ? c.history : [];
    const dateLabel = c.updatedAt
      ? new Date(c.updatedAt).toLocaleDateString('id-ID', { day: 'numeric', month: 'short' })
      : '';

    if (hist.length >= 2) {
      const first = hist[0].score;
      const latest = hist[hist.length - 1].score;
      const delta = latest - first;
      const arrow = delta > 0 ? `📈 +${delta}%` : (delta < 0 ? `📉 ${delta}%` : '🔄 Stabil');
      const color = delta > 0 ? '#059669' : (delta < 0 ? '#d97706' : '#7c3aed');
      return `<span style="font-size:0.74rem;font-weight:700;color:${color};margin-left:6px;">(${arrow} · ${first}%→${latest}% · ${hist.length}x)</span>`;
    }
    return dateLabel
      ? `<span style="font-size:0.73rem;color:#8c737f;margin-left:6px;">(${dateLabel})</span>`
      : '';
  }

  function renderCumulativePanel(targetParent, placeAfterEl) {
    let store = {};
    try {
      store = JSON.parse(localStorage.getItem(MASTER_STORAGE_KEY) || '{}');
    } catch {
      store = {};
    }

    const pairs = Object.keys(store);
    const existing = document.getElementById('hs-ext-cumulative');

    // Jika belum ada progres di HP ini, tampilkan tombol ringan untuk import backup dari HP pasangan
    if (pairs.length === 0) {
      const sigEmpty = 'empty_sync_bar';
      if (existing && existing.dataset.hsSig === sigEmpty) {
        if (existing.parentElement !== targetParent && targetParent) {
          if (placeAfterEl) placeAfterEl.insertAdjacentElement('afterend', existing);
          else targetParent.prepend(existing);
        }
        return;
      }
      const emptyPanel = existing || document.createElement('div');
      emptyPanel.id = 'hs-ext-cumulative';
      emptyPanel.className = 'hs-ext-cumulative';
      emptyPanel.dataset.hsSig = sigEmpty;
      emptyPanel.style.padding = '12px 16px';
      emptyPanel.innerHTML = `
        <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;">
          <span style="font-size:0.84rem;color:#5c4550;">
            🔄 Punya progres babak tersimpan di HP lain?
          </span>
          <button type="button" class="hs-ext-nav-btn" style="flex:0 0 auto;padding:7px 14px;font-size:0.8rem;" id="hs-ext-open-sync-empty">
            📤 Sync / Gabungkan Backup HP
          </button>
        </div>
      `;
      emptyPanel.querySelector('#hs-ext-open-sync-empty').addEventListener('click', openMasterSyncModal);
      if (!existing || emptyPanel.parentElement !== targetParent) {
        if (placeAfterEl) placeAfterEl.insertAdjacentElement('afterend', emptyPanel);
        else if (targetParent) targetParent.prepend(emptyPanel);
      }
      return;
    }

    const latestKey = pairs[pairs.length - 1];
    const latestPair = store[latestKey];
    const deckList = Object.values(latestPair.decks || {}).sort((a, b) => a.id - b.id);
    const answeredCount = Object.keys(latestPair.p1Answers || {}).filter(
      (k) => latestPair.p2Answers && latestPair.p2Answers[k] !== undefined
    ).length;

    const totalQs = (typeof QUESTIONS_DB !== 'undefined') ? QUESTIONS_DB.length : 254;
    const avgScore = deckList.length > 0
      ? Math.round(deckList.reduce((acc, c) => acc + Number(c.score || 0), 0) / deckList.length)
      : 0;

    const sig = `${latestKey}|${latestPair.p1}|${latestPair.p2}|${answeredCount}|${totalQs}|${avgScore}|${deckList.map((c) => `${c.id}:${c.score}:${(c.history || []).length}`).join(',')}`;

    if (existing && existing.dataset.hsSig === sig) {
      if (existing.parentElement !== targetParent) {
        if (placeAfterEl) placeAfterEl.insertAdjacentElement('afterend', existing);
        else if (targetParent) targetParent.prepend(existing);
      }
      return;
    }

    const panel = existing || document.createElement('div');
    panel.id = 'hs-ext-cumulative';
    panel.className = 'hs-ext-cumulative';
    panel.style.padding = '18px 20px';
    panel.dataset.hsSig = sig;
    panel.dataset.hsLatestKey = latestKey;
    panel.innerHTML = `
      <div class="hs-ext-cum-header">
        <div class="hs-ext-cum-title">📊 Progres Lintas Babak (${escapeHtml(latestPair.p1)} &amp; ${escapeHtml(latestPair.p2)})</div>
        <div style="display:flex;gap:8px;flex-wrap:wrap;">
          ${answeredCount > 0 ? `<button type="button" class="hs-ext-btn hs-ext-btn-datenight" style="padding:6px 12px;font-size:0.8rem;" id="hs-ext-open-master">🏆 Buka Rapor Gabungan (${answeredCount}/${totalQs})</button>` : ''}
          <button type="button" class="hs-ext-nav-btn" style="flex:0 0 auto;padding:6px 11px;font-size:0.78rem;" id="hs-ext-open-sync">📤 Sync / Backup HP</button>
          <button type="button" class="hs-ext-cum-reset" id="hs-ext-cum-clear">Reset Riwayat</button>
        </div>
      </div>
      <div class="hs-ext-cum-stats">
        <span class="hs-ext-cum-pill">Rata-Rata Babak: ${avgScore}%</span>
        <span class="hs-ext-cum-pill">${deckList.length} Babak Selesai</span>
        <span class="hs-ext-cum-pill">${answeredCount} / ${totalQs} Soal Terjawab</span>
      </div>
      <div class="hs-ext-cum-list">
        ${deckList
          .map(
            (c) => `
          <div class="hs-ext-cum-row">
            <div class="hs-ext-cum-row-top">
              <span>${escapeHtml(c.title)}${formatLongitudinalBadge(c)}</span>
              <span style="color:#be1255;font-weight:800;">${c.score}%</span>
            </div>
            <div class="hs-ext-cum-bar-bg">
              <div class="hs-ext-cum-bar-fill" style="width:${Math.min(100, Math.max(0, c.score))}%"></div>
            </div>
          </div>`
          )
          .join('')}
      </div>
    `;

    const masterBtn = panel.querySelector('#hs-ext-open-master');
    if (masterBtn) {
      masterBtn.addEventListener('click', () => {
        if (window.app && typeof window.app.openMasterReport === 'function') {
          window.app.openMasterReport(panel.dataset.hsLatestKey);
        }
      });
    }

    panel.querySelector('#hs-ext-open-sync').addEventListener('click', openMasterSyncModal);

    panel.querySelector('#hs-ext-cum-clear').addEventListener('click', () => {
      if (confirm('Hapus ringkasan Rapor Gabungan Lintas Babak dari perangkat ini?')) {
        localStorage.removeItem(MASTER_STORAGE_KEY);
        localStorage.removeItem('heartsync_cumulative_v1');
        syncEnhancementsUI();
      }
    });

    if (!existing || panel.parentElement !== targetParent) {
      if (placeAfterEl) placeAfterEl.insertAdjacentElement('afterend', panel);
      else if (targetParent) targetParent.prepend(panel);
    }
  }

  function syncEnhancementsUI() {
    if (isReportVisible()) {
      const info = getStructuredReportData();
      const diffCount = info.items.filter((i) => i.status === 'redline' || i.status === 'diff').length;

      let reportBar = document.getElementById('hs-ext-report-bar');
      if (!reportBar) {
        const topbar = document.querySelector('#screen-report .report-topbar');
        if (topbar) {
          reportBar = document.createElement('div');
          reportBar.id = 'hs-ext-report-bar';
          reportBar.className = 'hs-ext-report-bar';
          reportBar.innerHTML = `
            <button type="button" class="hs-ext-btn hs-ext-btn-datenight" id="hs-btn-datenight">
              💬 Kartu Obrolan Date Night <span class="hs-ext-badge">${diffCount}</span>
            </button>
            <button type="button" class="hs-ext-btn hs-ext-btn-card" id="hs-btn-scorecard">
              💖 Simpan Kartu Skor (PNG 9:16)
            </button>
          `;
          topbar.insertAdjacentElement('afterend', reportBar);
          reportBar.querySelector('#hs-btn-datenight').addEventListener('click', openDateNightModal);
          reportBar.querySelector('#hs-btn-scorecard').addEventListener('click', downloadScoreCardPng);
        }
      } else {
        const badge = reportBar.querySelector('#hs-btn-datenight .hs-ext-badge');
        if (badge && badge.textContent !== String(diffCount)) {
          badge.textContent = String(diffCount);
        }
      }

      if (reportBar && reportBar.parentElement) {
        const handoffEl = renderHandoffBanner(reportBar.parentElement, reportBar);
        const notesEl = renderPrintableNotesSection(handoffEl || reportBar);
        renderCumulativePanel(reportBar.parentElement, notesEl || handoffEl || reportBar);
      }
    } else {
      const homeScreen = document.getElementById('screen-home');
      const decksGrid = document.getElementById('decks-grid');
      if (homeScreen && homeScreen.classList.contains('active') && decksGrid && decksGrid.parentElement) {
        renderCumulativePanel(decksGrid.parentElement, null);
      }
    }
  }

  function isExtNode(node) {
    return node instanceof Element && (
      (node.id && (node.id.startsWith('hs-ext-') || node.id === 'hs-selftest-modal')) ||
      node.id === 'toast' ||
      node.classList.contains('hs-ext-modal-backdrop')
    );
  }

  function isRelevantMutation(mutations) {
    return mutations.some((m) => {
      const el = m.target instanceof Element ? m.target : m.target?.parentElement;
      if (!el) return false;
      if (el.closest('#toast, #pdf-print-sheet, .hs-ext-modal-backdrop, #hs-ext-pwa-banner, #hs-ext-ios-pwa-banner')) return false;
      if (m.type === 'attributes') {
        return el.classList.contains('screen') || el.id === 'p1-empathy-btn';
      }
      if (el.closest('#hs-ext-handoff-card, #hs-ext-cumulative, #hs-ext-print-notes, #hs-ext-report-bar')) {
        return false;
      }
      const changedNodes = [...m.addedNodes, ...m.removedNodes];
      if (changedNodes.length > 0 && changedNodes.every(isExtNode)) {
        return false;
      }
      return true;
    });
  }

  let debounceTimer = null;
  const observer = new MutationObserver((mutations) => {
    if (!isRelevantMutation(mutations)) return;
    clearTimeout(debounceTimer);
    debounceTimer = setTimeout(syncEnhancementsUI, 160);
  });

  window.addEventListener('DOMContentLoaded', () => {
    syncEnhancementsUI();
    showIosSafariInstallGuide();
    observer.observe(document.body, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ['class']
    });
  });
})();