(() => {
  'use strict';

  const { storage, catalog, audio } = window.MatryoshkaApp;

  const brandLogo = document.getElementById('brand-logo');
  const summaryBanner = document.getElementById('summary-banner');
  const tbody = document.getElementById('rating-tbody');
  const flappyTbody = document.getElementById('flappy-rating-tbody');
  const playAgainBtn = document.getElementById('play-again-btn');
  const clearBtn = document.getElementById('clear-ratings-btn');
  const clearFlappyBtn = document.getElementById('clear-flappy-btn');
  const paletteBtns = Array.from(document.querySelectorAll('[data-palette-choice]'));

  function escapeHtml(str) {
    return String(str)
      .replaceAll('&', '&amp;')
      .replaceAll('<', '&lt;')
      .replaceAll('>', '&gt;')
      .replaceAll('"', '&quot;');
  }

  function formatDate(iso) {
    try {
      return new Intl.DateTimeFormat('ru-RU', {
        day: '2-digit',
        month: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
      }).format(new Date(iso));
    } catch {
      return iso;
    }
  }

  function getBadgeClass(outcome) {
    if (outcome === 'victory') return 'badge--win';
    if (outcome === 'test_complete' || outcome === 'completed_partial') return 'badge--test';
    return 'badge--loss';
  }

  function formatLevelsText(row) {
    const done = Array.isArray(row.completedLevels) ? row.completedLevels : [];
    if (done.length === 0) {
      return `0 / 3 (ур. ${row.maxLevel})`;
    }
    return `${done.length} / 3 (ур. ${done.join(', ')})`;
  }

  function renderPaletteButtons() {
    const current = storage.getPalette();
    paletteBtns.forEach((btn) => {
      btn.classList.toggle('is-active', btn.dataset.paletteChoice === current);
    });
  }

  function renderSummary() {
    const last = storage.getLastResult();
    if (!last || !summaryBanner) {
      if (summaryBanner) {
        summaryBanner.hidden = true;
      }
      return;
    }

    summaryBanner.hidden = false;
    summaryBanner.innerHTML = `
      <div>
        <span class="badge ${getBadgeClass(last.outcome)}">${escapeHtml(last.outcomeText)}</span>
        <h2 style="margin-top: 0.45rem; margin-bottom: 0.25rem">
          Игрок: ${escapeHtml(last.playerName)} · Итог: ${last.score} баллов
        </h2>
        <p style="margin: 0; color: var(--ink-muted); font-size: 0.9rem">
          Пройдено уровней: ${escapeHtml(formatLevelsText(last))}
        </p>
      </div>
      <div style="display: flex; flex-wrap: wrap; gap: 0.5rem">
        <button type="button" id="banner-replay-btn" class="btn btn--primary">Сыграть ещё раз</button>
        <a href="index.html" class="btn">Новое имя</a>
      </div>
    `;

    const bannerReplay = document.getElementById('banner-replay-btn');
    if (bannerReplay) {
      bannerReplay.addEventListener('click', startNewGame);
    }
  }

  function renderTable() {
    if (!tbody) {
      return;
    }

    const ratings = storage.getRatings();
    const last = storage.getLastResult();

    if (ratings.length === 0) {
      tbody.innerHTML = `
        <tr>
          <td colspan="6" style="text-align: center; color: var(--ink-muted); padding: 1.5rem">
            Пока нет сохранённых партий. Начните игру на заставке!
          </td>
        </tr>
      `;
      return;
    }

    tbody.innerHTML = ratings
      .map((row, idx) => {
        const isCurrent =
          last && row.playerName.trim().toLowerCase() === String(last.playerName || '').trim().toLowerCase();
        return `
          <tr class="${isCurrent ? 'is-current-player' : ''}">
            <td>${idx + 1}</td>
            <td>${escapeHtml(row.playerName)}${isCurrent ? ' (текущий)' : ''}</td>
            <td><strong>${row.score}</strong></td>
            <td>${escapeHtml(formatLevelsText(row))}</td>
            <td><span class="badge ${getBadgeClass(row.outcome)}">${escapeHtml(row.outcomeText)}</span></td>
            <td>${formatDate(row.createdAt)}</td>
          </tr>
        `;
      })
      .join('');
  }

  function renderFlappyTable() {
    if (!flappyTbody) {
      return;
    }

    const rows = storage.getFlappyRatings();
    const last = storage.getLastFlappyResult();

    if (rows.length === 0) {
      flappyTbody.innerHTML = `
        <tr>
          <td colspan="5" style="text-align: center; color: var(--ink-muted); padding: 1.25rem">
            Пока нет рекордов в свободном режиме.
          </td>
        </tr>
      `;
      return;
    }

    flappyTbody.innerHTML = rows
      .map((row, idx) => {
        const isCurrent =
          last && row.playerName.trim().toLowerCase() === String(last.playerName || '').trim().toLowerCase();
        return `
          <tr class="${isCurrent ? 'is-current-player' : ''}">
            <td>${idx + 1}</td>
            <td>${escapeHtml(row.playerName)}${isCurrent ? ' (вы)' : ''}</td>
            <td><strong>${row.score}</strong></td>
            <td>${row.gates}</td>
            <td>${formatDate(row.createdAt)}</td>
          </tr>
        `;
      })
      .join('');
  }

  function startNewGame() {
    storage.resetSession();
    const currentName = storage.getPlayerName();
    audio.playGood();
    window.location.href = currentName.length >= 2 ? 'game.html' : 'index.html';
  }

  if (brandLogo) {
    brandLogo.innerHTML = catalog.renderMatryoshkaSvg(catalog.CATALOG[0], { width: 38, height: 52 });
  }

  paletteBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      storage.setPalette(btn.dataset.paletteChoice);
      audio.playWoodTap();
      renderPaletteButtons();
    });
  });

  if (playAgainBtn) {
    playAgainBtn.addEventListener('click', startNewGame);
  }

  if (clearBtn) {
    clearBtn.addEventListener('click', () => {
      if (confirm('Очистить всю таблицу рейтинга?')) {
        storage.clearRatings();
        audio.playWoodTap();
        renderSummary();
        renderTable();
      }
    });
  }

  if (clearFlappyBtn) {
    clearFlappyBtn.addEventListener('click', () => {
      if (confirm('Очистить рейтинг свободного режима?')) {
        storage.clearFlappyRatings();
        audio.playWoodTap();
        renderFlappyTable();
      }
    });
  }

  renderPaletteButtons();
  renderSummary();
  renderTable();
  renderFlappyTable();
})();
