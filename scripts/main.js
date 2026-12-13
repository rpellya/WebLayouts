// Основной скрипт проекта «Атлас бонистики»

(function () {
  'use strict';

  function initNavigation() {
    const toggle = document.querySelector('.nav-toggle');
    const nav = document.querySelector('.site-nav');
    if (!toggle || !nav) return;

    const closeMenu = () => {
      nav.classList.remove('is-open');
      toggle.setAttribute('aria-expanded', 'false');
    };

    toggle.addEventListener('click', () => {
      const next = !nav.classList.contains('is-open');
      nav.classList.toggle('is-open', next);
      toggle.setAttribute('aria-expanded', String(next));
    });

    nav.querySelectorAll('a').forEach((link) => {
      link.addEventListener('click', closeMenu);
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') closeMenu();
    });
  }

  async function loadBanknotes() {
    if (window.location.protocol !== 'file:') {
      try {
        const res = await fetch('data/banknotes.json', { cache: 'no-store' });
        if (res.ok) {
          const data = await res.json();
          if (Array.isArray(data) && data.length > 0) return data;
        }
      } catch (_) {
        // Если fetch недоступен, используем локальный резервный массив
      }
    }
    return Array.isArray(window.ATLAS_BANKNOTES) ? window.ATLAS_BANKNOTES : [];
  }

  function normalizeAngle(deg) {
    return ((deg % 360) + 360) % 360;
  }

  function isBackVisible(rotY) {
    const norm = normalizeAngle(rotY);
    return norm > 90 && norm < 270;
  }

  function initCatalogApp(notes) {
    const filterBox = document.getElementById('country-filters');
    const catalogGrid = document.getElementById('catalog-grid');
    const selectEl = document.getElementById('inspector-select');
    const heroPreviewImg = document.getElementById('hero-preview-img');
    const heroPreviewTitle = document.getElementById('hero-preview-title');
    const heroPreviewMeta = document.getElementById('hero-preview-meta');
    const heroPreviewCountry = document.getElementById('hero-preview-country');
    const heroInspectBtn = document.getElementById('hero-inspect-btn');

    if (!catalogGrid || !selectEl || notes.length === 0) return;

    const state = {
      activeCountry: 'all',
      selectedId: notes[0].id,
      rotY: 0,
      rotX: 0,
      zoomEnabled: false,
      isDragging: false,
      startX: 0,
      startY: 0,
      startRotY: 0,
      startRotX: 0
    };

    // Элементы 3D-инспектора
    const viewport = document.getElementById('inspector-viewport');
    const card3d = document.getElementById('note-3d');
    const obverseImg = document.getElementById('inspector-obverse-img');
    const reverseImg = document.getElementById('inspector-reverse-img');
    const loupe = document.getElementById('inspector-loupe');
    const sideLabel = document.getElementById('inspector-side-label');
    const angleLabel = document.getElementById('inspector-angle-label');
    const angleSlider = document.getElementById('inspector-angle-slider');
    const angleValue = document.getElementById('inspector-angle-value');
    const flipBtn = document.getElementById('btn-flip-note');
    const zoomBtn = document.getElementById('btn-zoom-note');
    const resetBtn = document.getElementById('btn-reset-note');
    const prevBtn = document.getElementById('btn-prev-note');
    const nextBtn = document.getElementById('btn-next-note');

    // Элементы паспорта купюры
    const dCountry = document.getElementById('dossier-country');
    const dTitle = document.getElementById('dossier-title');
    const dSubtitle = document.getElementById('dossier-subtitle');
    const dYear = document.getElementById('dossier-year');
    const dDenom = document.getElementById('dossier-denomination');
    const dDims = document.getElementById('dossier-dimensions');
    const dArtist = document.getElementById('dossier-artist');
    const dIssuer = document.getElementById('dossier-issuer');
    const dStatus = document.getElementById('dossier-status');
    const dHistory = document.getElementById('dossier-history');
    const dObvText = document.getElementById('dossier-obverse-caption');
    const dRevText = document.getElementById('dossier-reverse-caption');
    const dSources = document.getElementById('dossier-sources');

    function getCurrentNote() {
      return notes.find((n) => n.id === state.selectedId) || notes[0];
    }

    function applyTransform() {
      if (!card3d) return;
      card3d.style.transform = `rotateX(${state.rotX.toFixed(1)}deg) rotateY(${state.rotY.toFixed(1)}deg)`;
      const normY = Math.round(normalizeAngle(state.rotY));
      const back = isBackVisible(state.rotY);

      if (sideLabel) {
        sideLabel.textContent = back ? 'Сторона: Оборот (Реверс)' : 'Сторона: Лицевая (Аверс)';
      }
      if (angleLabel) {
        angleLabel.textContent = `Угол: ${normY}°`;
      }
      if (angleSlider) {
        angleSlider.value = String(normY);
      }
      if (angleValue) {
        angleValue.textContent = `${normY}°`;
      }
    }

    function selectBanknote(id, shouldScroll) {
      const note = notes.find((n) => n.id === id);
      if (!note) return;

      state.selectedId = note.id;
      state.rotY = 0;
      state.rotX = 0;
      if (state.zoomEnabled) {
        setZoomMode(false);
      }

      if (selectEl.value !== note.id) {
        selectEl.value = note.id;
      }

      // Обновляем 3D-изображения
      obverseImg.src = note.obverseImg;
      obverseImg.alt = `${note.country}, ${note.denomination} (${note.year}) — лицевая сторона`;
      reverseImg.src = note.reverseImg;
      reverseImg.alt = `${note.country}, ${note.denomination} (${note.year}) — оборотная сторона`;

      // Обновляем паспорт
      dCountry.textContent = `№ ${String(note.rank).padStart(2, '0')} · ${note.country} (${note.region})`;
      dTitle.textContent = note.title;
      dSubtitle.textContent = note.summary;
      dYear.textContent = String(note.year);
      dDenom.textContent = note.denomination;
      dDims.textContent = note.dimensionsMm;
      dArtist.textContent = note.artist;
      dIssuer.textContent = note.issuer;
      dStatus.textContent = note.status;
      dHistory.textContent = note.history;
      dObvText.textContent = note.obverseCaption;
      dRevText.textContent = note.reverseCaption;

      dSources.innerHTML = '';
      note.sources.forEach((src) => {
        const li = document.createElement('li');
        const a = document.createElement('a');
        a.href = src.url;
        a.target = '_blank';
        a.rel = 'noopener noreferrer';
        a.textContent = src.label;
        li.appendChild(a);
        dSources.appendChild(li);
      });

      // Обновляем тизер в Hero
      if (heroPreviewImg) {
        heroPreviewImg.src = note.obverseImg;
        heroPreviewImg.alt = `${note.country} — ${note.denomination} (${note.year})`;
      }
      if (heroPreviewCountry) {
        heroPreviewCountry.textContent = `№ ${String(note.rank).padStart(2, '0')} · ${note.country}`;
      }
      if (heroPreviewMeta) {
        heroPreviewMeta.textContent = `${note.year} · ${note.dimensionsMm}`;
      }
      if (heroPreviewTitle) {
        heroPreviewTitle.textContent = `${note.denomination} — ${note.title}`;
      }

      // Подсветка выбранной карточки в сетке
      catalogGrid.querySelectorAll('.note-card').forEach((card) => {
        card.classList.toggle('is-selected', card.dataset.noteId === note.id);
      });

      applyTransform();

      if (shouldScroll) {
        const inspectorSection = document.getElementById('inspector');
        if (inspectorSection) {
          inspectorSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      }
    }

    function setZoomMode(enabled) {
      state.zoomEnabled = enabled;
      if (zoomBtn) {
        zoomBtn.classList.toggle('is-active', enabled);
        zoomBtn.setAttribute('aria-pressed', String(enabled));
        zoomBtn.textContent = enabled ? 'Выключить лупу' : 'Осмотр деталей 2.4×';
      }
      if (viewport) {
        viewport.classList.toggle('is-zoom-active', enabled);
      }
      if (enabled) {
        // Фиксируем строго фронтальную проекцию текущей стороны для точной работы лупы
        const back = isBackVisible(state.rotY);
        state.rotY = back ? 180 : 0;
        state.rotX = 0;
        applyTransform();
      } else if (loupe) {
        loupe.classList.remove('is-visible');
      }
    }

    function renderFilters() {
      const countries = ['all', ...notes.map((n) => n.country)];
      filterBox.innerHTML = '';

      countries.forEach((country) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'country-filter__btn';
        if (country === state.activeCountry) btn.classList.add('is-active');
        btn.textContent = country === 'all' ? `Все страны (${notes.length})` : country;
        btn.addEventListener('click', () => {
          state.activeCountry = country;
          renderFilters();
          renderCatalog();
          if (country !== 'all') {
            const match = notes.find((n) => n.country === country);
            if (match) selectBanknote(match.id, false);
          }
        });
        filterBox.appendChild(btn);
      });
    }

    function renderCatalog() {
      const filtered =
        state.activeCountry === 'all'
          ? notes
          : notes.filter((n) => n.country === state.activeCountry);

      catalogGrid.innerHTML = '';

      filtered.forEach((note) => {
        const article = document.createElement('article');
        article.className = 'note-card';
        article.dataset.noteId = note.id;
        if (note.id === state.selectedId) article.classList.add('is-selected');

        article.innerHTML = `
          <div class="note-card__media">
            <span class="note-card__rank">№ ${String(note.rank).padStart(2, '0')}</span>
            <img src="${note.obverseImg}" alt="${note.country}, ${note.denomination} (${note.year})" loading="lazy" />
          </div>
          <div class="note-card__body">
            <div class="note-card__country">
              <span>${note.country}</span>
              <span>${note.year}</span>
            </div>
            <h3 class="note-card__title">${note.denomination}</h3>
            <p class="note-card__summary">${note.summary}</p>
            <div class="note-card__footer">
              <span>${note.dimensionsMm}</span>
              <button type="button" class="btn btn--sm btn--primary">Осмотреть и крутить</button>
            </div>
          </div>
        `;

        const btn = article.querySelector('button');
        btn.addEventListener('click', () => selectBanknote(note.id, true));
        catalogGrid.appendChild(article);
      });
    }

    // Наполняем <select> инспектора
    selectEl.innerHTML = '';
    notes.forEach((note) => {
      const opt = document.createElement('option');
      opt.value = note.id;
      opt.textContent = `№ ${String(note.rank).padStart(2, '0')} · ${note.country} — ${note.denomination} (${note.year})`;
      selectEl.appendChild(opt);
    });

    selectEl.addEventListener('change', (e) => {
      selectBanknote(e.target.value, false);
    });

    if (heroInspectBtn) {
      heroInspectBtn.addEventListener('click', () => {
        selectBanknote(state.selectedId, true);
      });
    }

    if (prevBtn) {
      prevBtn.addEventListener('click', () => {
        const idx = notes.findIndex((n) => n.id === state.selectedId);
        const prevIdx = (idx - 1 + notes.length) % notes.length;
        selectBanknote(notes[prevIdx].id, false);
      });
    }

    if (nextBtn) {
      nextBtn.addEventListener('click', () => {
        const idx = notes.findIndex((n) => n.id === state.selectedId);
        const nextIdx = (idx + 1) % notes.length;
        selectBanknote(notes[nextIdx].id, false);
      });
    }

    if (flipBtn) {
      flipBtn.addEventListener('click', () => {
        const back = isBackVisible(state.rotY);
        state.rotY = back ? 0 : 180;
        state.rotX = 0;
        applyTransform();
      });
    }

    if (resetBtn) {
      resetBtn.addEventListener('click', () => {
        if (state.zoomEnabled) setZoomMode(false);
        state.rotY = 0;
        state.rotX = 0;
        applyTransform();
      });
    }

    if (zoomBtn) {
      zoomBtn.addEventListener('click', () => {
        setZoomMode(!state.zoomEnabled);
      });
    }

    if (angleSlider) {
      angleSlider.addEventListener('input', (e) => {
        if (state.zoomEnabled) setZoomMode(false);
        state.rotY = Number(e.target.value);
        applyTransform();
      });
    }

    // 3D-вращение перетаскиванием + оптическая лупа при включённом режиме деталей
    function updateLoupePosition(clientX, clientY) {
      if (!state.zoomEnabled || !loupe || !viewport) return;
      const activeImg = isBackVisible(state.rotY) ? reverseImg : obverseImg;
      if (!activeImg) return;

      const vpRect = viewport.getBoundingClientRect();
      const imgRect = activeImg.getBoundingClientRect();

      if (
        clientX < imgRect.left ||
        clientX > imgRect.right ||
        clientY < imgRect.top ||
        clientY > imgRect.bottom
      ) {
        loupe.classList.remove('is-visible');
        return;
      }

      const relX = (clientX - imgRect.left) / imgRect.width;
      const relY = (clientY - imgRect.top) / imgRect.height;
      const zoomFactor = 2.4;
      const lensSize = loupe.offsetWidth || 150;

      const bgW = imgRect.width * zoomFactor;
      const bgH = imgRect.height * zoomFactor;
      const bgPosX = -(relX * bgW - lensSize / 2);
      const bgPosY = -(relY * bgH - lensSize / 2);

      loupe.style.left = `${clientX - vpRect.left}px`;
      loupe.style.top = `${clientY - vpRect.top}px`;
      loupe.style.backgroundImage = `url("${activeImg.src}")`;
      loupe.style.backgroundSize = `${bgW}px ${bgH}px`;
      loupe.style.backgroundPosition = `${bgPosX}px ${bgPosY}px`;
      loupe.classList.add('is-visible');
    }

    if (viewport) {
      viewport.addEventListener('pointerdown', (e) => {
        if (state.zoomEnabled) {
          updateLoupePosition(e.clientX, e.clientY);
          return;
        }
        state.isDragging = true;
        state.startX = e.clientX;
        state.startY = e.clientY;
        state.startRotY = state.rotY;
        state.startRotX = state.rotX;
        card3d.classList.add('is-dragging');
        viewport.setPointerCapture(e.pointerId);
      });

      viewport.addEventListener('pointermove', (e) => {
        if (state.zoomEnabled) {
          updateLoupePosition(e.clientX, e.clientY);
          return;
        }
        if (!state.isDragging) return;
        const dx = e.clientX - state.startX;
        const dy = e.clientY - state.startY;
        state.rotY = state.startRotY + dx * 0.55;
        state.rotX = Math.max(-26, Math.min(26, state.startRotX - dy * 0.25));
        applyTransform();
      });

      const stopDrag = () => {
        if (!state.isDragging) return;
        state.isDragging = false;
        card3d.classList.remove('is-dragging');
      };

      viewport.addEventListener('pointerup', stopDrag);
      viewport.addEventListener('pointercancel', stopDrag);
      viewport.addEventListener('pointerleave', () => {
        if (loupe) loupe.classList.remove('is-visible');
      });
    }

    renderFilters();
    renderCatalog();
    selectBanknote(notes[0].id, false);
  }

  document.addEventListener('DOMContentLoaded', async () => {
    initNavigation();
    if (document.getElementById('catalog-grid')) {
      const notes = await loadBanknotes();
      initCatalogApp(notes);
    }
  });
})();
