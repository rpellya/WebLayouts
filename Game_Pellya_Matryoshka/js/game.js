(() => {
  'use strict';

  const { storage, catalog, audio, questions } = window.MatryoshkaApp;

  const LEVEL_CONFIG = {
    1: {
      title: 'Ярмарочная витрина',
      durationSec: 50,
      plus: 15,
      minus: 5,
      rounds: 4,
      timeBonusMultiplier: 1,
      hint: 'Наведите курсор на матрёшку для подсказки и выберите ответ двойным кликом (dblclick).',
    },
    2: {
      title: 'Собери по росту',
      durationSec: 45,
      plus: 25,
      minus: 10,
      rounds: 2,
      timeBonusMultiplier: 2,
      hint: 'Выровняйте нужные матрёшки колесом мыши (или клавишей R) до 0° и перетащите в слоты S → M → L.',
    },
    3: {
      title: 'Быстрая карусель',
      durationSec: 40,
      plus: 40,
      minus: 15,
      rounds: 4,
      timeBonusMultiplier: 3,
      hint: 'Управляйте шкатулкой-ловцом клавишами ← ↑ ↓ → (или WASD) и жмите Пробел / Enter на цели!',
    },
  };

  const playerName = storage.getPlayerName();
  if (!playerName || playerName.length < 2) {
    window.location.href = 'index.html';
    return;
  }

  const brandLogo = document.getElementById('brand-logo');
  const levelSubtitle = document.getElementById('level-subtitle');
  const hudPlayer = document.getElementById('hud-player');
  const hudLevel = document.getElementById('hud-level');
  const hudRound = document.getElementById('hud-round');
  const roundDots = document.getElementById('round-dots');
  const hudScore = document.getElementById('hud-score');
  const scoreDeltaEl = document.getElementById('score-delta');
  const hudTimer = document.getElementById('hud-timer');
  const timerFill = document.getElementById('timer-fill');
  const questionTextEl = document.getElementById('question-text');
  const questionHintEl = document.getElementById('question-hint');
  const speedBadge = document.getElementById('speed-badge');
  const scoringRuleEl = document.getElementById('scoring-rule');
  const stage = document.getElementById('stage');
  const stageToast = document.getElementById('stage-toast');
  const l2Controls = document.getElementById('l2-controls');
  const l2SelectedLabel = document.getElementById('l2-selected-label');
  const l2RotLeft = document.getElementById('l2-rot-left');
  const l2RotRight = document.getElementById('l2-rot-right');
  const l3TouchPad = document.getElementById('l3-touch-pad');
  const l3TouchCatch = document.getElementById('l3-touch-catch');
  const l3TouchDirBtns = Array.from(document.querySelectorAll('[data-touch-dir]'));
  const finishBtn = document.getElementById('finish-btn');
  const soundToggle = document.getElementById('sound-toggle');
  const paletteBtns = Array.from(document.querySelectorAll('[data-palette-choice]'));
  const testBar = document.getElementById('test-bar');
  const jumpButtons = Array.from(document.querySelectorAll('[data-jump-level]'));
  const modal = document.getElementById('level-modal');
  const modalTitle = document.getElementById('modal-title');
  const modalBody = document.getElementById('modal-body');
  const modalActions = document.getElementById('modal-actions');

  let session = storage.getSession();
  const isTestMode = storage.isTestMode();

  let currentLevel = 1;
  let currentRoundIdx = 0;
  let roundList = [];
  let score = session.totalScore || 0;
  let levelTimeLeft = 50;
  let timerInterval = null;
  let deltaTimeout = null;
  let toastTimeout = null;
  let gameEnded = false;
  let cleanupRound = () => {};

  function showToast(text, tone = '') {
    if (!stageToast) {
      return;
    }
    stageToast.textContent = text;
    stageToast.className = `stage-toast is-open${tone ? ` stage-toast--${tone}` : ''}`;
    clearTimeout(toastTimeout);
    toastTimeout = setTimeout(() => {
      stageToast.classList.remove('is-open');
    }, 1450);
  }

  function spawnFloatDelta(x, y, delta) {
    const el = document.createElement('span');
    el.className = `float-delta ${delta > 0 ? 'float-delta--good' : 'float-delta--bad'}`;
    el.textContent = delta > 0 ? `+${delta}` : String(delta);
    el.style.left = `${x}px`;
    el.style.top = `${y}px`;
    stage.appendChild(el);
    setTimeout(() => el.remove(), 900);
  }

  function updateScore(delta) {
    score += delta;
    if (hudScore) {
      hudScore.textContent = String(score);
    }
    if (scoreDeltaEl && delta !== 0) {
      scoreDeltaEl.textContent = delta > 0 ? `+${delta}` : String(delta);
      scoreDeltaEl.className = `score-delta is-visible ${delta > 0 ? 'score-delta--pos' : 'score-delta--neg'}`;
      clearTimeout(deltaTimeout);
      deltaTimeout = setTimeout(() => {
        scoreDeltaEl.classList.remove('is-visible');
      }, 950);
    }

    session.totalScore = score;
    storage.saveSession(session);

    if (score < 0 && !gameEnded) {
      endGame('penalty_limit', 'Счёт опустился ниже нуля');
    }
  }

  function formatSeconds(sec) {
    const clamped = Math.max(0, sec);
    const m = Math.floor(clamped / 60);
    const s = clamped % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  }

  function syncTimerUi() {
    const cfg = LEVEL_CONFIG[currentLevel];
    if (hudTimer) {
      hudTimer.textContent = formatSeconds(levelTimeLeft);
      hudTimer.classList.toggle('hud-stat__value--warn', levelTimeLeft <= 10);
    }
    if (timerFill) {
      const pct = Math.max(0, (levelTimeLeft / cfg.durationSec) * 100);
      timerFill.style.width = `${pct}%`;
    }
  }

  function stopTimer() {
    if (timerInterval) {
      clearInterval(timerInterval);
      timerInterval = null;
    }
  }

  function startTimer() {
    stopTimer();
    syncTimerUi();
    timerInterval = setInterval(() => {
      if (gameEnded) {
        stopTimer();
        return;
      }
      levelTimeLeft -= 1;
      syncTimerUi();

      if (levelTimeLeft <= 0) {
        stopTimer();
        endGame('timeout', 'Время на уровень вышло');
      }
    }, 1000);
  }

  function spawnConfetti() {
    const layer = document.createElement('div');
    layer.className = 'confetti-layer';
    const colors = ['#c91e23', '#1e54b7', '#147a4c', '#df9d16', '#ffffff'];
    for (let i = 0; i < 32; i += 1) {
      const piece = document.createElement('span');
      piece.className = 'confetti-piece';
      piece.style.left = `${Math.random() * 100}%`;
      piece.style.backgroundColor = colors[i % colors.length];
      piece.style.animationDelay = `${Math.random() * 0.35}s`;
      layer.appendChild(piece);
    }
    stage.appendChild(layer);
    setTimeout(() => layer.remove(), 1600);
  }

  function endGame(outcome, outcomeText) {
    if (gameEnded) {
      return;
    }
    gameEnded = true;
    stopTimer();
    cleanupRound();

    if (outcome === 'victory') {
      audio.playVictory();
    } else if (outcome === 'test_complete' || outcome === 'completed_partial') {
      audio.playGood();
    } else {
      audio.playBad();
    }

    storage.saveGameResult({
      playerName,
      score,
      maxLevel: currentLevel,
      completedLevels: session.completedLevels || [],
      outcome,
      outcomeText,
    });

    if (modal && modalTitle && modalBody && modalActions) {
      modalTitle.textContent = outcome === 'victory' ? 'Победа! Все 3 уровня пройдены' : outcomeText;
      modalBody.textContent = `Итоговый счёт игрока ${playerName}: ${score} баллов. Запись добавлена в рейтинг.`;
      modalActions.innerHTML = `
        <a href="rating.html" class="btn btn--primary">Открыть рейтинг и итоги</a>
        <a href="index.html" class="btn">На заставку</a>
      `;
      modal.classList.add('is-open');
    } else {
      window.location.href = 'rating.html';
    }
  }

  function completeCurrentLevel() {
    stopTimer();
    cleanupRound();
    audio.playVictory();
    spawnConfetti();

    const cfg = LEVEL_CONFIG[currentLevel];
    const timeBonus = Math.max(0, levelTimeLeft * cfg.timeBonusMultiplier);
    if (timeBonus > 0) {
      score += timeBonus;
      if (hudScore) {
        hudScore.textContent = String(score);
      }
      session.totalScore = score;
    }

    if (!session.completedLevels.includes(currentLevel)) {
      session.completedLevels.push(currentLevel);
    }
    if (currentLevel < 3 && session.unlockedLevel < currentLevel + 1) {
      session.unlockedLevel = currentLevel + 1;
    }
    storage.saveSession(session);
    syncTestBar();

    // Победа засчитывается ТОЛЬКО если реально пройдены все 3 уровня (1, 2 и 3)
    const allThreeDone = [1, 2, 3].every((lvl) => session.completedLevels.includes(lvl));

    if (currentLevel >= 3) {
      if (allThreeDone) {
        endGame('victory', 'Победа! Все 3 уровня пройдены');
      } else {
        endGame('test_complete', `Пройден ур. 3 (проверка: ${session.completedLevels.length}/3)`);
      }
      return;
    }

    if (modal && modalTitle && modalBody && modalActions) {
      modalTitle.textContent = `Уровень ${currentLevel} пройден!`;
      modalBody.textContent = `Бонус за оставшееся время: +${timeBonus} баллов. Текущий счёт: ${score}.`;
      modalActions.innerHTML = `
        <button type="button" id="modal-next-btn" class="btn btn--primary">Перейти на Уровень ${currentLevel + 1}</button>
        <button type="button" id="modal-finish-btn" class="btn">Завершить и в рейтинг</button>
      `;
      modal.classList.add('is-open');

      document.getElementById('modal-next-btn')?.addEventListener('click', () => {
        modal.classList.remove('is-open');
        startLevel(currentLevel + 1);
      });
      document.getElementById('modal-finish-btn')?.addEventListener('click', () => {
        modal.classList.remove('is-open');
        endGame('completed_partial', `Пройден уровень ${currentLevel}`);
      });
    }
  }

  function advanceRound() {
    currentRoundIdx += 1;
    if (currentRoundIdx >= roundList.length) {
      completeCurrentLevel();
    } else {
      renderRound();
    }
  }

  // ---------- УРОВЕНЬ 1: Ярмарочная витрина (Наведение + Двойной клик) ----------
  function renderLevel1(round, cfg) {
    const items = round.items;
    const stageW = Math.max(stage.clientWidth, 300);
    const stageH = Math.max(stage.clientHeight, 440);
    const isNarrow = stageW < 540;
    const cols = isNarrow ? 2 : 3;
    const dollScale = isNarrow ? 0.68 : 1;
    const cellW = stageW / cols;

    // Полки под матрёшки (2 на десктопе, 3 на узком телефоне)
    const shelfYs = isNarrow
      ? [Math.round(stageH * 0.31), Math.round(stageH * 0.61), Math.round(stageH * 0.92)]
      : [Math.round(stageH * 0.44), Math.round(stageH * 0.91)];

    shelfYs.forEach((sy) => {
      const shelf = document.createElement('div');
      shelf.className = 'stage-shelf';
      shelf.style.top = `${sy}px`;
      stage.appendChild(shelf);
    });

    const slots = questions.shuffle([0, 1, 2, 3, 4, 5]);
    let roundLocked = false;

    items.forEach((spec, idx) => {
      const slot = slots[idx];
      const col = slot % cols;
      const row = Math.floor(slot / cols);
      const w = Math.round(spec.size.width * dollScale);
      const h = Math.round(spec.size.height * dollScale);

      const node = document.createElement('div');
      node.className = 'doll-node doll-node--hoverable doll-node--sway';
      const delay = `${(idx * 0.35).toFixed(2)}s`;

      const body = document.createElement('div');
      body.className = 'doll-node__body';
      body.style.animationDelay = delay;
      body.innerHTML = catalog.renderMatryoshkaSvg(spec, { width: w, height: h });

      const tag = document.createElement('span');
      tag.className = 'doll-tag';
      tag.textContent = `${spec.size.label} · ${spec.scarf.name} · ${spec.pattern.label} · ${spec.item.label}`;

      node.append(body, tag);

      const maxJx = Math.max(4, cellW - w - 16);
      const left = Math.round(col * cellW + 8 + Math.random() * maxJx);
      const top = Math.max(8, shelfYs[row] - h - Math.round(Math.random() * (isNarrow ? 6 : 14)));
      node.style.left = `${left}px`;
      node.style.top = `${top}px`;

      let lastTapTime = 0;

      function submitChoice() {
        if (gameEnded || roundLocked) {
          return;
        }
        const cx = left + w / 2;
        const cy = Math.max(24, top + 12);
        if (round.matches(spec)) {
          roundLocked = true;
          audio.playGood();
          spawnFloatDelta(cx, cy, cfg.plus);
          showToast(`Верно! +${cfg.plus}`, 'good');
          updateScore(cfg.plus);
          if (!gameEnded) {
            setTimeout(advanceRound, 280);
          }
        } else {
          audio.playBad();
          node.classList.remove('is-shake');
          void node.offsetWidth;
          node.classList.add('is-shake');
          spawnFloatDelta(cx, cy, -cfg.minus);
          showToast(`Не та матрёшка! −${cfg.minus}`, 'bad');
          updateScore(-cfg.minus);
        }
      }

      node.addEventListener('mouseenter', () => {
        audio.playWoodTap();
      });

      // На телефоне первый тап открывает бирку (как hover), второй быстрый тап (≤ 450 мс) засчитывает ответ
      node.addEventListener('pointerup', (event) => {
        if (event.pointerType === 'mouse' && event.button !== 0) {
          return;
        }
        if (gameEnded || roundLocked) {
          return;
        }
        const now = performance.now();
        const delta = lastTapTime > 0 ? now - lastTapTime : Infinity;

        stage.querySelectorAll('.doll-node.is-selected').forEach((el) => {
          if (el !== node) el.classList.remove('is-selected');
        });
        node.classList.add('is-selected');

        if (delta <= 450) {
          lastTapTime = 0;
          submitChoice();
        } else {
          lastTapTime = now;
          audio.playWoodTap();
          showToast('Для выбора дважды нажмите по матрёшке!');
        }
      });

      node.addEventListener('dblclick', (event) => {
        event.preventDefault();
        if (lastTapTime === 0) {
          return;
        }
        lastTapTime = 0;
        submitChoice();
      });

      stage.appendChild(node);
    });
  }

  // ---------- УРОВЕНЬ 2: Сборка по росту (Перетаскивание + Поворот) ----------
  function renderLevel2(round, cfg) {
    if (l2Controls) {
      l2Controls.hidden = false;
    }

    const layout = document.createElement('div');
    layout.className = 'l2-layout';

    const slotsBar = document.createElement('div');
    slotsBar.className = 'l2-slots-bar';

    const workbench = document.createElement('div');
    workbench.className = 'l2-workbench';

    const expectedSizes = ['S', 'M', 'L'];
    const slotTitles = ['1. Малая (S)', '2. Средняя (M)', '3. Большая (L)'];
    const filledSlots = [false, false, false];
    const slotElements = [];

    expectedSizes.forEach((sizeId, idx) => {
      const slot = document.createElement('div');
      slot.className = 'l2-slot';
      slot.dataset.expectedSize = sizeId;
      slot.innerHTML = `<span class="l2-slot__title">${slotTitles[idx]}</span>`;
      slotsBar.appendChild(slot);
      slotElements.push(slot);
    });

    layout.append(slotsBar, workbench);
    stage.appendChild(layout);

    const pieces = [];
    let selectedPiece = null;
    const wbW = Math.max(stage.clientWidth, 300);
    const isNarrow = wbW < 540;
    const wbH = Math.max(stage.clientHeight - (isNarrow ? 140 : 194), 240);
    const cols = 4;
    const rows = 2;
    const cellW = wbW / cols;
    const cellH = wbH / rows;
    const pieceScale = isNarrow ? 0.54 : 0.72;
    const slotScale = isNarrow ? 0.48 : 0.65;
    const orderSlots = questions.shuffle([0, 1, 2, 3, 4, 5, 6, 7]);
    let roundLocked = false;

    function selectPiece(pieceObj) {
      selectedPiece = pieceObj;
      pieces.forEach((p) => p.el.classList.toggle('is-selected', p === pieceObj));
      if (l2SelectedLabel && pieceObj) {
        const s = pieceObj.spec;
        l2SelectedLabel.textContent = `Выбрана: ${s.size.label}, ${s.scarf.name} платок, ${s.pattern.label} (${pieceObj.angle}°)`;
      }
    }

    function rotatePiece(pieceObj, delta) {
      if (!pieceObj || pieceObj.placed) {
        return;
      }
      pieceObj.angle = ((pieceObj.angle + delta) % 360 + 360) % 360;
      pieceObj.svgWrap.style.transform = `rotate(${pieceObj.angle}deg)`;
      pieceObj.angleBadge.textContent = `${pieceObj.angle}°`;
      pieceObj.angleBadge.classList.toggle('is-upright', pieceObj.angle === 0);
      audio.playWoodTap();
      selectPiece(pieceObj);
    }

    round.items.forEach((spec, idx) => {
      const slot = orderSlots[idx];
      const col = slot % cols;
      const row = Math.floor(slot / cols);

      const pieceEl = document.createElement('div');
      pieceEl.className = 'l2-piece';

      const svgWrap = document.createElement('div');
      svgWrap.className = 'l2-piece__svg-wrap';
      const w = Math.round(spec.size.width * pieceScale);
      const h = Math.round(spec.size.height * pieceScale);
      svgWrap.innerHTML = catalog.renderMatryoshkaSvg(spec, { width: w, height: h });

      const startAngle = [90, 180, 270][idx % 3];
      svgWrap.style.transform = `rotate(${startAngle}deg)`;

      const angleBadge = document.createElement('span');
      angleBadge.className = 'l2-piece__angle';
      angleBadge.textContent = `${startAngle}°`;

      pieceEl.append(svgWrap, angleBadge);

      const maxJx = Math.max(4, cellW - w - 18);
      const maxJy = Math.max(4, cellH - h - 22);
      const startX = Math.round(col * cellW + 10 + Math.random() * maxJx);
      const startY = Math.round(8 + row * cellH + Math.random() * maxJy);
      pieceEl.style.left = `${startX}px`;
      pieceEl.style.top = `${startY}px`;

      const pieceObj = {
        spec,
        el: pieceEl,
        svgWrap,
        angleBadge,
        x: startX,
        y: startY,
        w,
        h,
        angle: startAngle,
        placed: false,
      };
      pieces.push(pieceObj);
      workbench.appendChild(pieceEl);

      pieceEl.addEventListener(
        'wheel',
        (event) => {
          event.preventDefault();
          rotatePiece(pieceObj, event.deltaY > 0 ? 90 : -90);
        },
        { passive: false }
      );

      let dragging = false;
      let startClientX = 0;
      let startClientY = 0;
      let baseX = 0;
      let baseY = 0;

      pieceEl.addEventListener('pointerdown', (event) => {
        if (event.button !== 0 || pieceObj.placed) {
          return;
        }
        event.preventDefault();
        selectPiece(pieceObj);
        dragging = true;
        pieceEl.setPointerCapture(event.pointerId);
        pieceEl.classList.add('is-dragging');
        startClientX = event.clientX;
        startClientY = event.clientY;
        baseX = pieceObj.x;
        baseY = pieceObj.y;
      });

      pieceEl.addEventListener('pointermove', (event) => {
        if (!dragging) {
          return;
        }
        pieceObj.x = baseX + (event.clientX - startClientX);
        pieceObj.y = baseY + (event.clientY - startClientY);
        pieceEl.style.left = `${pieceObj.x}px`;
        pieceEl.style.top = `${pieceObj.y}px`;

        const rect = pieceEl.getBoundingClientRect();
        const cx = rect.left + rect.width / 2;
        const cy = rect.top + rect.height / 2;
        slotElements.forEach((slotEl) => {
          const sRect = slotEl.getBoundingClientRect();
          const inside = cx >= sRect.left && cx <= sRect.right && cy >= sRect.top && cy <= sRect.bottom;
          slotEl.classList.toggle('is-over', inside);
        });
      });

      const stopDrag = (event) => {
        if (!dragging) {
          return;
        }
        dragging = false;
        if (pieceEl.hasPointerCapture(event.pointerId)) {
          pieceEl.releasePointerCapture(event.pointerId);
        }
        pieceEl.classList.remove('is-dragging');

        const rect = pieceEl.getBoundingClientRect();
        const cx = rect.left + rect.width / 2;
        const cy = rect.top + rect.height / 2;
        let hitIndex = -1;

        slotElements.forEach((slotEl, sIdx) => {
          slotEl.classList.remove('is-over');
          const sRect = slotEl.getBoundingClientRect();
          if (cx >= sRect.left && cx <= sRect.right && cy >= sRect.top && cy <= sRect.bottom) {
            hitIndex = sIdx;
          }
        });

        if (hitIndex === -1) {
          const wbRect = workbench.getBoundingClientRect();
          pieceObj.x = Math.min(Math.max(4, pieceObj.x), wbRect.width - pieceObj.w - 4);
          pieceObj.y = Math.min(Math.max(4, pieceObj.y), wbRect.height - pieceObj.h - 14);
          pieceEl.style.left = `${pieceObj.x}px`;
          pieceEl.style.top = `${pieceObj.y}px`;
          return;
        }

        const targetSlot = slotElements[hitIndex];
        if (filledSlots[hitIndex]) {
          showToast('Этот слот уже занят!');
          pieceObj.x = baseX;
          pieceObj.y = baseY;
          pieceEl.style.left = `${pieceObj.x}px`;
          pieceEl.style.top = `${pieceObj.y}px`;
          return;
        }

        if (pieceObj.angle !== 0) {
          audio.playBad();
          showToast('Сначала выровняйте матрёшку (0°) колесом мыши или клавишей R!', 'bad');
          pieceObj.x = baseX;
          pieceObj.y = baseY;
          pieceEl.style.left = `${pieceObj.x}px`;
          pieceEl.style.top = `${pieceObj.y}px`;
          return;
        }

        const matchesQuestion = round.matches(spec);
        const matchesSize = spec.size.id === expectedSizes[hitIndex];

        if (matchesQuestion && matchesSize) {
          filledSlots[hitIndex] = true;
          pieceObj.placed = true;
          pieceEl.remove();
          targetSlot.classList.add('is-filled');
          const preview = document.createElement('div');
          preview.innerHTML = catalog.renderMatryoshkaSvg(spec, {
            width: Math.round(spec.size.width * slotScale),
            height: Math.round(spec.size.height * slotScale),
          });
          targetSlot.prepend(preview);
          audio.playWoodTap();

          if (filledSlots.every(Boolean) && !roundLocked) {
            roundLocked = true;
            audio.playGood();
            spawnFloatDelta(stage.clientWidth / 2, 120, cfg.plus);
            showToast(`Тройка собрана! +${cfg.plus}`, 'good');
            updateScore(cfg.plus);
            if (!gameEnded) {
              setTimeout(advanceRound, 360);
            }
          }
        } else {
          audio.playBad();
          targetSlot.classList.remove('is-wrong');
          void targetSlot.offsetWidth;
          targetSlot.classList.add('is-wrong');
          pieceObj.x = baseX;
          pieceObj.y = baseY;
          pieceEl.style.left = `${pieceObj.x}px`;
          pieceEl.style.top = `${pieceObj.y}px`;
          spawnFloatDelta(stage.clientWidth / 2, 120, -cfg.minus);
          showToast(`Неподходящий признак или размер! −${cfg.minus}`, 'bad');
          updateScore(-cfg.minus);
        }
      };

      pieceEl.addEventListener('pointerup', stopDrag);
      pieceEl.addEventListener('pointercancel', stopDrag);
    });

    selectPiece(pieces[0]);

    const onKeyDown = (event) => {
      if (event.key === 'r' || event.key === 'R' || event.key === 'к' || event.key === 'К') {
        rotatePiece(selectedPiece, 90);
      }
    };
    const onLeftClick = () => rotatePiece(selectedPiece, -90);
    const onRightClick = () => rotatePiece(selectedPiece, 90);

    document.addEventListener('keydown', onKeyDown);
    l2RotLeft?.addEventListener('click', onLeftClick);
    l2RotRight?.addEventListener('click', onRightClick);

    return () => {
      document.removeEventListener('keydown', onKeyDown);
      l2RotLeft?.removeEventListener('click', onLeftClick);
      l2RotRight?.removeEventListener('click', onRightClick);
      if (l2Controls) {
        l2Controls.hidden = true;
      }
    };
  }

  // ---------- УРОВЕНЬ 3: Быстрая карусель (Ускорение + Клавиатура) ----------
  function renderLevel3(round, cfg) {
    if (l3TouchPad) {
      l3TouchPad.hidden = false;
    }

    const stageW = Math.max(stage.clientWidth, 300);
    const stageH = Math.max(stage.clientHeight, 440);
    const isNarrow = stageW < 540;
    const flyerScale = isNarrow ? 0.68 : 0.88;

    const catcher = document.createElement('div');
    catcher.className = 'l3-catcher';
    catcher.innerHTML = '<span class="l3-catcher__label">Пробел — поймать</span>';
    stage.appendChild(catcher);

    const catcherSize = 128;
    const catcherPos = {
      x: Math.round((stageW - catcherSize) / 2),
      y: Math.round((stageH - catcherSize) / 2),
    };

    const speedMultiplier = 1 + currentRoundIdx * 0.3;
    if (speedBadge) {
      speedBadge.hidden = false;
      speedBadge.textContent = `Скорость: ${speedMultiplier.toFixed(1)}×`;
    }

    const baseSpeed = (isNarrow ? 110 : 135) * speedMultiplier;

    const flyers = round.items.map((spec, idx) => {
      const w = Math.round(spec.size.width * flyerScale);
      const h = Math.round(spec.size.height * flyerScale);
      const el = document.createElement('div');
      el.className = 'doll-node l3-flyer';
      el.innerHTML = `
        <div class="doll-node__body">${catalog.renderMatryoshkaSvg(spec, { width: w, height: h })}</div>
        <span class="doll-tag" style="opacity: 1; transform: none">${spec.size.label} · ${spec.pattern.label}</span>
      `;
      stage.appendChild(el);

      const angle = ((idx * 62 + 25 + Math.random() * 35) * Math.PI) / 180;
      return {
        spec,
        el,
        w,
        h,
        x: Math.round(16 + Math.random() * Math.max(20, stageW - w - 32)),
        y: Math.round(36 + Math.random() * Math.max(20, stageH - h - 56)),
        vx: Math.cos(angle) * baseSpeed,
        vy: Math.sin(angle) * baseSpeed,
        caught: false,
      };
    });

    const pressedKeys = new Set();
    let rafId = null;
    let lastTs = performance.now();
    let roundDone = false;

    function getClosestInCatcher() {
      const cCenterX = catcherPos.x + catcherSize / 2;
      const cCenterY = catcherPos.y + catcherSize / 2;
      let best = null;
      let bestDist = Infinity;

      for (const f of flyers) {
        if (f.caught) {
          continue;
        }
        const fx = f.x + f.w / 2;
        const fy = f.y + f.h / 2;
        const d = Math.hypot(fx - cCenterX, fy - cCenterY);
        if (d <= 84 && d < bestDist) {
          best = f;
          bestDist = d;
        }
      }
      return best;
    }

    function attemptCatch() {
      if (gameEnded || roundDone) {
        return;
      }
      const target = getClosestInCatcher();
      if (!target) {
        audio.playWoodTap();
        showToast('Подведите шкатулку ближе к матрёшке и нажмите Пробел!');
        return;
      }

      const tx = target.x + target.w / 2;
      const ty = Math.max(24, target.y + 10);

      if (round.matches(target.spec)) {
        roundDone = true;
        target.caught = true;
        target.el.classList.add('is-caught');
        audio.playGood();
        spawnFloatDelta(tx, ty, cfg.plus);
        showToast(`Поймана! +${cfg.plus}`, 'good');
        updateScore(cfg.plus);
        if (!gameEnded) {
          setTimeout(advanceRound, 290);
        }
      } else {
        audio.playBad();
        catcher.classList.remove('is-shake');
        void catcher.offsetWidth;
        catcher.classList.add('is-shake');
        spawnFloatDelta(tx, ty, -cfg.minus);
        showToast(`Не та матрёшка! −${cfg.minus}`, 'bad');
        updateScore(-cfg.minus);
      }
    }

    function onKeyDown(event) {
      const code = event.code;
      const moveKeys = ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'KeyA', 'KeyD', 'KeyW', 'KeyS'];
      if (moveKeys.includes(code) || code === 'Space' || code === 'Enter') {
        event.preventDefault();
      }
      if (moveKeys.includes(code)) {
        pressedKeys.add(code);
      }
      if ((code === 'Space' || code === 'Enter') && !event.repeat) {
        attemptCatch();
      }
    }

    function onKeyUp(event) {
      pressedKeys.delete(event.code);
    }

    function onStageClick(event) {
      if (event.target.closest('.l3-flyer')) {
        showToast('Управляйте шкатулкой клавишами WASD / Стрелки и ловите на Пробел!');
      }
    }

    document.addEventListener('keydown', onKeyDown);
    document.addEventListener('keyup', onKeyUp);
    stage.addEventListener('click', onStageClick);

    const touchCleanup = [];
    l3TouchDirBtns.forEach((btn) => {
      const dir = btn.dataset.touchDir;
      const onDown = (e) => {
        e.preventDefault();
        pressedKeys.add(dir);
      };
      const onUp = () => pressedKeys.delete(dir);
      btn.addEventListener('pointerdown', onDown);
      btn.addEventListener('pointerup', onUp);
      btn.addEventListener('pointercancel', onUp);
      btn.addEventListener('pointerleave', onUp);
      touchCleanup.push(() => {
        btn.removeEventListener('pointerdown', onDown);
        btn.removeEventListener('pointerup', onUp);
        btn.removeEventListener('pointercancel', onUp);
        btn.removeEventListener('pointerleave', onUp);
      });
    });

    if (l3TouchCatch) {
      l3TouchCatch.addEventListener('click', attemptCatch);
      touchCleanup.push(() => l3TouchCatch.removeEventListener('click', attemptCatch));
    }

    function tick(now) {
      if (gameEnded || roundDone) {
        return;
      }
      const dt = Math.min(0.05, (now - lastTs) / 1000);
      lastTs = now;

      const curW = stage.clientWidth;
      const curH = stage.clientHeight;

      const catcherSpeed = 380;
      let moveX = 0;
      let moveY = 0;
      if (pressedKeys.has('ArrowLeft') || pressedKeys.has('KeyA')) moveX -= 1;
      if (pressedKeys.has('ArrowRight') || pressedKeys.has('KeyD')) moveX += 1;
      if (pressedKeys.has('ArrowUp') || pressedKeys.has('KeyW')) moveY -= 1;
      if (pressedKeys.has('ArrowDown') || pressedKeys.has('KeyS')) moveY += 1;

      if (moveX !== 0 || moveY !== 0) {
        const norm = Math.hypot(moveX, moveY);
        catcherPos.x += (moveX / norm) * catcherSpeed * dt;
        catcherPos.y += (moveY / norm) * catcherSpeed * dt;
        catcherPos.x = Math.min(Math.max(4, catcherPos.x), curW - catcherSize - 4);
        catcherPos.y = Math.min(Math.max(4, catcherPos.y), curH - catcherSize - 4);
      }

      catcher.style.left = `${catcherPos.x}px`;
      catcher.style.top = `${catcherPos.y}px`;

      for (const f of flyers) {
        if (f.caught) {
          continue;
        }
        f.x += f.vx * dt;
        f.y += f.vy * dt;

        if (f.x <= 6) {
          f.x = 6;
          f.vx = Math.abs(f.vx);
        } else if (f.x >= curW - f.w - 6) {
          f.x = curW - f.w - 6;
          f.vx = -Math.abs(f.vx);
        }

        if (f.y <= 34) {
          f.y = 34;
          f.vy = Math.abs(f.vy);
        } else if (f.y >= curH - f.h - 28) {
          f.y = curH - f.h - 28;
          f.vy = -Math.abs(f.vy);
        }

        f.el.style.transform = `translate3d(${f.x}px, ${f.y}px, 0)`;
      }

      const hoveredFlyer = getClosestInCatcher();
      catcher.classList.toggle('is-locked', Boolean(hoveredFlyer));

      rafId = requestAnimationFrame(tick);
    }

    rafId = requestAnimationFrame(tick);

    return () => {
      if (rafId) {
        cancelAnimationFrame(rafId);
      }
      document.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('keyup', onKeyUp);
      stage.removeEventListener('click', onStageClick);
      touchCleanup.forEach((fn) => fn());
      if (speedBadge) {
        speedBadge.hidden = true;
      }
      if (l3TouchPad) {
        l3TouchPad.hidden = true;
      }
    };
  }

  function renderRoundDots() {
    if (!roundDots) {
      return;
    }
    roundDots.innerHTML = roundList
      .map((_, idx) => {
        const cls = idx < currentRoundIdx ? 'is-done' : idx === currentRoundIdx ? 'is-current' : '';
        return `<span class="round-dot ${cls}"></span>`;
      })
      .join('');
  }

  function renderRound() {
    cleanupRound();
    stage.innerHTML = '';

    // Явно сбрасываем вспомогательные панели уровней перед отрисовкой текущего
    if (l2Controls) {
      l2Controls.hidden = currentLevel !== 2;
    }
    if (l3TouchPad) {
      l3TouchPad.hidden = currentLevel !== 3;
    }
    if (speedBadge) {
      speedBadge.hidden = currentLevel !== 3;
    }

    const cfg = LEVEL_CONFIG[currentLevel];
    const round = roundList[currentRoundIdx];

    if (hudRound) {
      hudRound.textContent = `${currentRoundIdx + 1} / ${roundList.length}`;
    }
    renderRoundDots();

    if (questionTextEl) {
      questionTextEl.innerHTML = round.promptHtml;
    }
    if (questionHintEl) {
      questionHintEl.textContent = cfg.hint;
    }

    if (currentLevel === 1) {
      renderLevel1(round, cfg);
    } else if (currentLevel === 2) {
      cleanupRound = renderLevel2(round, cfg);
    } else {
      cleanupRound = renderLevel3(round, cfg);
    }
  }

  function startLevel(level) {
    if (!isTestMode && level > session.unlockedLevel) {
      showToast('Сначала пройдите предыдущий уровень!', 'bad');
      return;
    }

    currentLevel = level;
    currentRoundIdx = 0;
    const cfg = LEVEL_CONFIG[level];
    levelTimeLeft = cfg.durationSec;
    roundList = questions.generateLevelRounds(level, cfg.rounds);

    if (levelSubtitle) {
      levelSubtitle.textContent = `Уровень ${level} · ${cfg.title}`;
    }
    if (hudLevel) {
      hudLevel.textContent = `${level} / 3`;
    }
    if (scoringRuleEl) {
      scoringRuleEl.textContent = `+${cfg.plus} / −${cfg.minus}`;
    }

    syncTestBar();
    renderRound();
    startTimer();
  }

  function syncTestBar() {
    if (!testBar) {
      return;
    }
    testBar.hidden = !isTestMode;
    jumpButtons.forEach((btn) => {
      const lvl = Number(btn.dataset.jumpLevel);
      btn.classList.toggle('is-active', lvl === currentLevel);
    });
  }

  function syncSettingsUi() {
    const activePalette = storage.getPalette();
    paletteBtns.forEach((btn) => {
      btn.classList.toggle('is-active', btn.dataset.paletteChoice === activePalette);
    });
    if (soundToggle) {
      soundToggle.textContent = `Звук: ${storage.isSoundEnabled() ? 'Вкл' : 'Выкл'}`;
    }
  }

  if (brandLogo) {
    brandLogo.innerHTML = catalog.renderMatryoshkaSvg(catalog.CATALOG[0], { width: 38, height: 52 });
  }
  if (hudPlayer) {
    hudPlayer.textContent = playerName;
  }
  if (hudScore) {
    hudScore.textContent = String(score);
  }

  paletteBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      storage.setPalette(btn.dataset.paletteChoice);
      audio.playWoodTap();
      syncSettingsUi();
    });
  });

  if (soundToggle) {
    soundToggle.addEventListener('click', () => {
      storage.setSoundEnabled(!storage.isSoundEnabled());
      syncSettingsUi();
      audio.playWoodTap();
    });
  }

  if (finishBtn) {
    finishBtn.addEventListener('click', () => {
      endGame('early_exit', 'Уровень завершён игроком');
    });
  }

  jumpButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      const targetLevel = Number(btn.dataset.jumpLevel);
      if (targetLevel >= 1 && targetLevel <= 3 && !gameEnded) {
        audio.playWoodTap();
        startLevel(targetLevel);
      }
    });
  });

  syncSettingsUi();
  startLevel(1);
})();
