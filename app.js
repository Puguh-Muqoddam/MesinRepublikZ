/* Mesin RepublikZ Editorial Hub - Interactive Controller
 * Handles theme persistence, mobile navigation drawer, Lab Warga filtering,
 * and the Liquid Glass submission draft composer modal.
 */

(function () {
  'use strict';

  var THEME_KEY = 'mrz-theme';
  var prefersReducedMotion =
    window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ------------------------------------------------------------------------
   * 1. Theme Switcher (Light: Arsip Krem / Dark: Tinta Arang)
   * ------------------------------------------------------------------------ */
  var root = document.documentElement;
  var themeToggle = document.getElementById('theme-toggle');
  var themeLabel = document.getElementById('theme-toggle-label');

  function syncThemeUI(theme) {
    var isDark = theme === 'dark';
    root.setAttribute('data-theme', theme);
    if (themeToggle) {
      themeToggle.setAttribute('aria-pressed', String(isDark));
      themeToggle.setAttribute(
        'aria-label',
        isDark ? 'Ganti ke tema Terang (Arsip)' : 'Ganti ke tema Gelap (Malam)'
      );
    }
    if (themeLabel) {
      themeLabel.textContent = isDark ? 'Arsip' : 'Malam';
    }
  }

  var initialTheme = root.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';
  syncThemeUI(initialTheme);

  if (themeToggle) {
    themeToggle.addEventListener('click', function () {
      var nextTheme = root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
      syncThemeUI(nextTheme);
      try {
        localStorage.setItem(THEME_KEY, nextTheme);
      } catch (err) {
        /* Storage may be restricted in private browsing */
      }
    });
  }

  /* ------------------------------------------------------------------------
   * 2. Mobile Navigation Drawer (R-03, R-26, R-32)
   * ------------------------------------------------------------------------ */
  var menuBtn = document.getElementById('mobile-menu-toggle');
  var mobileDrawer = document.getElementById('mobile-nav-drawer');

  function setDrawerOpen(open) {
    if (!menuBtn || !mobileDrawer) return;
    menuBtn.setAttribute('aria-expanded', String(open));
    mobileDrawer.hidden = !open;
  }

  if (menuBtn && mobileDrawer) {
    menuBtn.addEventListener('click', function () {
      var isOpen = menuBtn.getAttribute('aria-expanded') === 'true';
      setDrawerOpen(!isOpen);
    });

    mobileDrawer.addEventListener('click', function (event) {
      if (event.target.closest('a[href], button[data-open-modal]')) {
        setDrawerOpen(false);
      }
    });

    document.addEventListener('keydown', function (event) {
      if (event.key === 'Escape' && !mobileDrawer.hidden) {
        setDrawerOpen(false);
        menuBtn.focus();
      }
    });
  }

  /* ------------------------------------------------------------------------
   * 3. Lab Warga Filter & Search with Honest Empty State (R-27)
   * ------------------------------------------------------------------------ */
  var filterButtons = Array.prototype.slice.call(document.querySelectorAll('[data-lab-filter]'));
  var labItems = Array.prototype.slice.call(document.querySelectorAll('[data-lab-item]'));
  var labUpcomingGrid = document.querySelector('.lab-upcoming-grid');
  var labSearchInput = document.getElementById('lab-search-input');
  var labEmptyState = document.getElementById('lab-empty-state');
  var labResetBtn = document.getElementById('lab-reset-btn');
  var labLiveStatus = document.getElementById('lab-live-status');
  var activeLabFilter = 'all';

  function applyLabFilter() {
    var query = labSearchInput ? labSearchInput.value.trim().toLowerCase() : '';
    var visibleCount = 0;
    var visibleUpcoming = 0;

    labItems.forEach(function (item) {
      var status = item.getAttribute('data-status') || '';
      var keywords = (item.getAttribute('data-keywords') || '').toLowerCase();
      var text = (item.textContent || '').toLowerCase();

      var matchStatus = activeLabFilter === 'all' || status === activeLabFilter;
      var matchQuery = !query || keywords.indexOf(query) !== -1 || text.indexOf(query) !== -1;
      var show = matchStatus && matchQuery;

      item.hidden = !show;
      if (show) {
        visibleCount += 1;
        if (status === 'upcoming') {
          visibleUpcoming += 1;
        }
      }
    });

    if (labUpcomingGrid) {
      labUpcomingGrid.hidden = visibleUpcoming === 0;
    }

    if (labEmptyState) {
      labEmptyState.hidden = visibleCount > 0;
    }

    if (labLiveStatus) {
      labLiveStatus.textContent =
        visibleCount === 0
          ? 'Tidak ada alat Lab Warga yang cocok dengan pencarian.'
          : 'Menampilkan ' + visibleCount + ' alat di Lab Warga.';
    }
  }

  filterButtons.forEach(function (btn) {
    btn.addEventListener('click', function () {
      activeLabFilter = btn.getAttribute('data-lab-filter') || 'all';
      filterButtons.forEach(function (b) {
        var active = b === btn;
        b.classList.toggle('is-active', active);
        b.setAttribute('aria-pressed', String(active));
      });
      applyLabFilter();
    });
  });

  if (labSearchInput) {
    labSearchInput.addEventListener('input', applyLabFilter);
  }

  if (labResetBtn) {
    labResetBtn.addEventListener('click', function () {
      activeLabFilter = 'all';
      if (labSearchInput) {
        labSearchInput.value = '';
      }
      filterButtons.forEach(function (b) {
        var active = b.getAttribute('data-lab-filter') === 'all';
        b.classList.toggle('is-active', active);
        b.setAttribute('aria-pressed', String(active));
      });
      applyLabFilter();
      if (labSearchInput) {
        labSearchInput.focus();
      }
    });
  }

  /* ------------------------------------------------------------------------
   * 4. Liquid Glass Submission Modal, ARIA Tabs & Draft Composer
   * ------------------------------------------------------------------------ */
  var modal = document.getElementById('submission-modal');
  var closeModalBtn = document.getElementById('modal-close-btn');
  var openModalTriggers = Array.prototype.slice.call(document.querySelectorAll('[data-open-modal]'));
  var tabButtons = Array.prototype.slice.call(document.querySelectorAll('[role="tab"][data-tab]'));
  var panelTulisan = document.getElementById('panel-tulisan');
  var panelMedpar = document.getElementById('panel-medpar');

  var formTulisan = document.getElementById('form-tulisan');
  var formMedpar = document.getElementById('form-medpar');
  var jalurSelect = document.getElementById('tulisan-jalur');

  var draftStateLabel = document.getElementById('draft-state-label');
  var draftEmptyBox = document.getElementById('draft-empty-box');
  var draftLoadingBox = document.getElementById('draft-loading-box');
  var draftReadyBox = document.getElementById('draft-ready-box');
  var draftPreviewText = document.getElementById('draft-preview-text');
  var copyDraftBtn = document.getElementById('copy-draft-btn');
  var copyFeedback = document.getElementById('copy-feedback');

  var lastTrigger = null;
  var draftTimer = null;

  function setDraftState(state, content) {
    if (draftTimer) {
      window.clearTimeout(draftTimer);
      draftTimer = null;
    }
    if (copyFeedback) {
      copyFeedback.textContent = '';
      copyFeedback.classList.remove('is-error');
    }

    if (state === 'empty') {
      if (draftStateLabel) draftStateLabel.textContent = 'Belum disusun';
      if (draftEmptyBox) draftEmptyBox.hidden = false;
      if (draftLoadingBox) draftLoadingBox.hidden = true;
      if (draftReadyBox) draftReadyBox.hidden = true;
      if (draftPreviewText) draftPreviewText.value = '';
      return;
    }

    if (state === 'loading') {
      if (draftStateLabel) draftStateLabel.textContent = 'Menyusun...';
      if (draftEmptyBox) draftEmptyBox.hidden = true;
      if (draftLoadingBox) draftLoadingBox.hidden = false;
      if (draftReadyBox) draftReadyBox.hidden = true;
      return;
    }

    if (state === 'ready') {
      if (draftStateLabel) draftStateLabel.textContent = 'Siap disalin';
      if (draftEmptyBox) draftEmptyBox.hidden = true;
      if (draftLoadingBox) draftLoadingBox.hidden = true;
      if (draftReadyBox) draftReadyBox.hidden = false;
      if (draftPreviewText) draftPreviewText.value = content || '';
    }
  }

  function selectTab(tabName, moveFocus) {
    tabButtons.forEach(function (btn) {
      var isSelected = btn.getAttribute('data-tab') === tabName;
      btn.setAttribute('aria-selected', String(isSelected));
      btn.tabIndex = isSelected ? 0 : -1;
      if (isSelected && moveFocus) {
        btn.focus();
      }
    });

    if (panelTulisan) panelTulisan.hidden = tabName !== 'tulisan';
    if (panelMedpar) panelMedpar.hidden = tabName !== 'medpar';
    setDraftState('empty');
  }

  tabButtons.forEach(function (btn, index) {
    btn.addEventListener('click', function () {
      selectTab(btn.getAttribute('data-tab'), false);
    });

    btn.addEventListener('keydown', function (event) {
      if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') {
        event.preventDefault();
        var nextIndex = (index + 1) % tabButtons.length;
        selectTab(tabButtons[nextIndex].getAttribute('data-tab'), true);
      }
    });
  });

  function openModal(tabName, jalurPreset, triggerEl) {
    if (!modal) return;
    lastTrigger = triggerEl || document.activeElement;
    selectTab(tabName || 'tulisan', false);

    if (jalurPreset && jalurSelect) {
      jalurSelect.value = jalurPreset;
    }

    if (typeof modal.showModal === 'function') {
      modal.showModal();
    } else {
      modal.setAttribute('open', '');
    }

    if (closeModalBtn) {
      closeModalBtn.focus();
    }
  }

  function closeModal() {
    if (!modal) return;
    if (typeof modal.close === 'function' && modal.open) {
      modal.close();
    } else {
      modal.removeAttribute('open');
    }
  }

  if (modal) {
    modal.addEventListener('close', function () {
      if (lastTrigger && typeof lastTrigger.focus === 'function') {
        lastTrigger.focus();
      }
    });

    /* Close when clicking outside the modal shell */
    modal.addEventListener('click', function (event) {
      if (event.target === modal) {
        closeModal();
      }
    });

    /* Subtle pointer-reactive specular sheen on modal (disabled in reduced-motion) */
    if (!prefersReducedMotion) {
      modal.addEventListener(
        'pointermove',
        function (event) {
          var rect = modal.getBoundingClientRect();
          var x = event.clientX - rect.left;
          var y = event.clientY - rect.top;
          modal.style.setProperty('--lg-x', x + 'px');
          modal.style.setProperty('--lg-y', y + 'px');
          modal.style.setProperty('--lg-active', '1');
        },
        { passive: true }
      );

      modal.addEventListener(
        'pointerleave',
        function () {
          modal.style.setProperty('--lg-active', '0');
        },
        { passive: true }
      );
    }
  }

  if (closeModalBtn) {
    closeModalBtn.addEventListener('click', closeModal);
  }

  openModalTriggers.forEach(function (trigger) {
    trigger.addEventListener('click', function () {
      var tab = trigger.getAttribute('data-open-modal') || 'tulisan';
      var jalur = trigger.getAttribute('data-jalur') || '';
      openModal(tab, jalur, trigger);
    });
  });

  /* ------------------------------------------------------------------------
   * 5. Accessible Validation & Formatted Draft Generation
   * ------------------------------------------------------------------------ */
  function clearFormErrors(form, summaryEl) {
    if (summaryEl) {
      summaryEl.hidden = true;
      summaryEl.textContent = '';
    }
    var fields = form.querySelectorAll('[aria-invalid="true"]');
    fields.forEach(function (field) {
      field.removeAttribute('aria-invalid');
      field.removeAttribute('aria-describedby');
    });
    var errors = form.querySelectorAll('.field-error');
    errors.forEach(function (el) {
      el.hidden = true;
      el.textContent = '';
    });
  }

  function markFieldError(field, errorId, message) {
    var errorEl = document.getElementById(errorId);
    if (field) {
      field.setAttribute('aria-invalid', 'true');
      field.setAttribute('aria-describedby', errorId);
    }
    if (errorEl) {
      errorEl.textContent = message;
      errorEl.hidden = false;
    }
  }

  function isValidHttpUrl(value) {
    try {
      var parsed = new URL(value);
      return parsed.protocol === 'https:' || parsed.protocol === 'http:';
    } catch (e) {
      return false;
    }
  }

  function emitDraft(text) {
    if (prefersReducedMotion) {
      setDraftState('ready', text);
      return;
    }
    setDraftState('loading');
    draftTimer = window.setTimeout(function () {
      setDraftState('ready', text);
      if (draftReadyBox && typeof draftReadyBox.scrollIntoView === 'function') {
        draftReadyBox.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      }
    }, 180);
  }

  if (formTulisan) {
    var tulisanSummary = document.getElementById('tulisan-error-summary');

    formTulisan.addEventListener('reset', function () {
      clearFormErrors(formTulisan, tulisanSummary);
      setDraftState('empty');
    });

    formTulisan.addEventListener('submit', function (event) {
      event.preventDefault();
      clearFormErrors(formTulisan, tulisanSummary);

      var namaEl = document.getElementById('tulisan-nama');
      var igEl = document.getElementById('tulisan-ig');
      var jalurEl = document.getElementById('tulisan-jalur');
      var urlEl = document.getElementById('tulisan-url');
      var ringkasanEl = document.getElementById('tulisan-ringkasan');
      var izinEl = document.getElementById('tulisan-izin');

      var invalidFields = [];

      if (!namaEl.value.trim()) {
        markFieldError(namaEl, 'tulisan-nama-error', 'Isi nama penulis atau nama pena Anda.');
        invalidFields.push(namaEl);
      }

      if (!igEl.value.trim()) {
        markFieldError(igEl, 'tulisan-ig-error', 'Isi handle Instagram Anda untuk pencantuman kredit.');
        invalidFields.push(igEl);
      }

      if (!isValidHttpUrl(urlEl.value.trim())) {
        markFieldError(
          urlEl,
          'tulisan-url-error',
          'Masukkan tautan valid yang diawali https:// (Medium, Substack, atau Google Docs).'
        );
        invalidFields.push(urlEl);
      }

      if (ringkasanEl.value.trim().length < 20) {
        markFieldError(
          ringkasanEl,
          'tulisan-ringkasan-error',
          'Tulis ringkasan singkat minimal 20 karakter beserta sumber data utama.'
        );
        invalidFields.push(ringkasanEl);
      }

      if (!izinEl.checked) {
        markFieldError(
          izinEl,
          'tulisan-izin-error',
          'Centang pernyataan hak cipta dan izin adaptasi non-eksklusif terlebih dahulu.'
        );
        invalidFields.push(izinEl);
      }

      if (invalidFields.length > 0) {
        tulisanSummary.textContent =
          'Ada ' + invalidFields.length + ' bagian yang perlu dilengkapi sebelum format disusun.';
        tulisanSummary.hidden = false;
        invalidFields[0].focus();
        setDraftState('empty');
        return;
      }

      var handle = igEl.value.trim();
      if (handle.charAt(0) !== '@') {
        handle = '@' + handle;
      }

      var draftText = [
        'Halo Tim Mesin RepublikZ, saya ingin mengajukan tulisan untuk kurasi:',
        '',
        '1. Nama Penulis: ' + namaEl.value.trim(),
        '2. Handle Instagram: ' + handle,
        '3. Pilihan Jalur: ' + jalurEl.value,
        '4. Tautan Tulisan: ' + urlEl.value.trim(),
        '5. Ringkasan & Sumber Utama: ' + ringkasanEl.value.trim(),
        '6. Pernyataan Hak Cipta: Saya pemilik asli tulisan ini, hak cipta tetap 100% milik saya, dan saya mengizinkan Mesin RepublikZ mengadaptasinya secara non-eksklusif dengan pencantuman kredit penuh serta pratinjau sebelum tayang.'
      ].join('\n');

      emitDraft(draftText);
    });
  }

  if (formMedpar) {
    var medparSummary = document.getElementById('medpar-error-summary');

    formMedpar.addEventListener('reset', function () {
      clearFormErrors(formMedpar, medparSummary);
      setDraftState('empty');
    });

    formMedpar.addEventListener('submit', function (event) {
      event.preventDefault();
      clearFormErrors(formMedpar, medparSummary);

      var acaraEl = document.getElementById('medpar-acara');
      var penyelenggaraEl = document.getElementById('medpar-penyelenggara');
      var kategoriEl = document.getElementById('medpar-kategori');
      var paketEl = document.getElementById('medpar-paket');
      var driveEl = document.getElementById('medpar-drive');
      var setujuEl = document.getElementById('medpar-setuju');

      var invalidFields = [];

      if (!acaraEl.value.trim()) {
        markFieldError(acaraEl, 'medpar-acara-error', 'Isi nama acara atau kompetisi.');
        invalidFields.push(acaraEl);
      }

      if (!penyelenggaraEl.value.trim()) {
        markFieldError(penyelenggaraEl, 'medpar-penyelenggara-error', 'Isi nama kampus atau organisasi penyelenggara.');
        invalidFields.push(penyelenggaraEl);
      }

      if (!kategoriEl.value.trim()) {
        markFieldError(kategoriEl, 'medpar-kategori-error', 'Isi kategori acara dan tenggat pendaftaran.');
        invalidFields.push(kategoriEl);
      }

      if (!isValidHttpUrl(driveEl.value.trim())) {
        markFieldError(
          driveEl,
          'medpar-drive-error',
          'Masukkan tautan Google Drive valid yang diawali https://.'
        );
        invalidFields.push(driveEl);
      }

      if (!setujuEl.checked) {
        markFieldError(
          setujuEl,
          'medpar-setuju-error',
          'Centang persetujuan ketentuan penayangan Stories dan timbal balik organik.'
        );
        invalidFields.push(setujuEl);
      }

      if (invalidFields.length > 0) {
        medparSummary.textContent =
          'Ada ' + invalidFields.length + ' bagian yang perlu dilengkapi sebelum format disusun.';
        medparSummary.hidden = false;
        invalidFields[0].focus();
        setDraftState('empty');
        return;
      }

      var draftText = [
        'Halo Tim Mesin RepublikZ, kami ingin mengajukan kerja sama Media Partner:',
        '',
        '1. Nama Acara: ' + acaraEl.value.trim(),
        '2. Penyelenggara: ' + penyelenggaraEl.value.trim(),
        '3. Kategori & Tenggat Pendaftaran: ' + kategoriEl.value.trim(),
        '4. Pilihan Paket: ' + paketEl.value,
        '5. Tautan Google Drive Materi (9:16, 4:5, teks, link daftar): ' + driveEl.value.trim(),
        '6. Konfirmasi: Kami memahami publikasi Media Partner standar tayang di Instagram Stories dan Highlight Media Partner serta menyetujui timbal balik organik.'
      ].join('\n');

      emitDraft(draftText);
    });
  }

  /* ------------------------------------------------------------------------
   * 6. Copy Draft with Explicit Fallback Error State
   * ------------------------------------------------------------------------ */
  if (copyDraftBtn && draftPreviewText) {
    copyDraftBtn.addEventListener('click', function () {
      var text = draftPreviewText.value;
      if (!text) return;

      if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
        navigator.clipboard
          .writeText(text)
          .then(function () {
            if (copyFeedback) {
              copyFeedback.classList.remove('is-error');
              copyFeedback.textContent = 'Format pengajuan berhasil disalin. Silakan tempel di DM @mesinrepublikz.';
            }
          })
          .catch(function () {
            draftPreviewText.focus();
            draftPreviewText.select();
            if (copyFeedback) {
              copyFeedback.classList.add('is-error');
              copyFeedback.textContent =
                'Browser membatasi salin otomatis. Teks sudah dipilih, silakan tekan Ctrl+C (atau salin manual).';
            }
          });
      } else {
        draftPreviewText.focus();
        draftPreviewText.select();
        if (copyFeedback) {
          copyFeedback.classList.add('is-error');
          copyFeedback.textContent =
            'Salin otomatis tidak tersedia di peramban ini. Teks sudah dipilih, silakan tekan Ctrl+C.';
        }
      }
    });
  }
})();
