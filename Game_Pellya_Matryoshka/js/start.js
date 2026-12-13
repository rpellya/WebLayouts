(() => {
  'use strict';

  const { storage, catalog, audio } = window.MatryoshkaApp;

  const form = document.getElementById('auth-form');
  const nameInput = document.getElementById('player-name');
  const errorEl = document.getElementById('auth-error');
  const testModeCheckbox = document.getElementById('test-mode-checkbox');
  const soundToggle = document.getElementById('sound-toggle');
  const paletteBtns = Array.from(document.querySelectorAll('[data-palette-choice]'));
  const brandLogo = document.getElementById('brand-logo');
  const showcaseRow = document.getElementById('showcase-dolls');
  const goFlappyBtn = document.getElementById('go-flappy-btn');

  function syncUiSettings() {
    const activePalette = storage.getPalette();
    paletteBtns.forEach((btn) => {
      btn.classList.toggle('is-active', btn.dataset.paletteChoice === activePalette);
    });
    if (soundToggle) {
      soundToggle.textContent = `Звук: ${storage.isSoundEnabled() ? 'Вкл' : 'Выкл'}`;
    }
  }

  function renderVisuals() {
    if (brandLogo) {
      brandLogo.innerHTML = catalog.renderMatryoshkaSvg(catalog.CATALOG[0], { width: 38, height: 52 });
    }
    if (showcaseRow) {
      // Три показательные матрёшки S, M, L с разными цветами и росписью
      const sample = [
        catalog.CATALOG[1], // S синий
        catalog.CATALOG[4], // M алый
        catalog.CATALOG[10], // L изумрудный
      ];
      showcaseRow.innerHTML = sample
        .map(
          (spec) =>
            `<div class="showcase-doll">${catalog.renderMatryoshkaSvg(spec, {
              width: Math.round(spec.size.width * 0.85),
              height: Math.round(spec.size.height * 0.85),
            })}</div>`
        )
        .join('');
    }
  }

  if (nameInput) {
    nameInput.value = storage.getPlayerName();
    nameInput.addEventListener('input', () => {
      if (errorEl) {
        errorEl.textContent = '';
      }
    });
  }

  if (testModeCheckbox) {
    testModeCheckbox.checked = storage.isTestMode();
    testModeCheckbox.addEventListener('change', () => {
      storage.setTestMode(testModeCheckbox.checked);
      audio.playWoodTap();
    });
  }

  paletteBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      storage.setPalette(btn.dataset.paletteChoice);
      audio.playWoodTap();
      syncUiSettings();
    });
  });

  if (soundToggle) {
    soundToggle.addEventListener('click', () => {
      storage.setSoundEnabled(!storage.isSoundEnabled());
      syncUiSettings();
      audio.playWoodTap();
    });
  }

  if (form) {
    form.addEventListener('submit', (event) => {
      event.preventDefault();
      const rawName = (nameInput?.value || '').trim();
      if (rawName.length < 2) {
        if (errorEl) {
          errorEl.textContent = 'Введите имя игрока (минимум 2 символа).';
        }
        nameInput?.focus();
        audio.playBad();
        return;
      }

      storage.setPlayerName(rawName);
      storage.setTestMode(Boolean(testModeCheckbox?.checked));
      storage.resetSession();
      audio.playGood();
      window.location.href = 'game.html';
    });
  }

  if (goFlappyBtn) {
    goFlappyBtn.addEventListener('click', () => {
      const typed = (nameInput?.value || '').trim();
      if (typed.length >= 2) {
        storage.setPlayerName(typed);
      }
      audio.playGood();
      window.location.href = 'flappy.html';
    });
  }

  syncUiSettings();
  renderVisuals();
})();
