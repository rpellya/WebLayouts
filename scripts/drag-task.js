(() => {
  'use strict';

  const boardWrap = document.getElementById('puzzle-board-wrap');
  const board = document.getElementById('puzzle-board');
  const selectedLabel = document.getElementById('puzzle-selected-label');
  const rotateLeftBtn = document.getElementById('puzzle-rotate-left');
  const rotateRightBtn = document.getElementById('puzzle-rotate-right');
  const shuffleBtn = document.getElementById('puzzle-shuffle');
  const houseBadge = document.getElementById('puzzle-house-badge');
  const treeBadge = document.getElementById('puzzle-tree-badge');
  const stateText = document.getElementById('puzzle-state-text');

  if (!board || !boardWrap) {
    return;
  }

  // Собственные векторные фигуры (Вариант 1: домик + ёлочка)
  const PIECES = [
    {
      id: 'wall',
      name: 'Стена домика',
      width: 70,
      height: 70,
      zIndex: 10,
      startFx: 0.06,
      startFy: 0.22,
      startAngle: 45,
      validMod: 90,
      svg: `
        <svg viewBox="0 0 70 70" aria-hidden="true">
          <rect x="2" y="2" width="66" height="66" fill="#c73905" stroke="#df1c00" stroke-width="3" />
        </svg>
      `,
    },
    {
      id: 'roof',
      name: 'Крыша домика',
      width: 96,
      height: 48,
      zIndex: 12,
      startFx: 0.34,
      startFy: 0.42,
      startAngle: 315,
      validMod: 360,
      svg: `
        <svg viewBox="0 0 96 48" aria-hidden="true">
          <polygon points="48,3 93,45 3,45" fill="#aa7252" stroke="#780800" stroke-width="3" stroke-linejoin="round" />
        </svg>
      `,
    },
    {
      id: 'window',
      name: 'Окно',
      width: 28,
      height: 28,
      zIndex: 15,
      startFx: 0.85,
      startFy: 0.14,
      startAngle: 90,
      validMod: 360,
      className: 'puzzle-piece--window',
      svg: `
        <svg viewBox="0 0 28 28" aria-hidden="true">
          <rect class="window-pane" x="2" y="2" width="24" height="24" fill="#cbeeff" stroke="#008dd6" stroke-width="2.5" />
          <line x1="2" y1="10" x2="26" y2="10" stroke="#008dd6" stroke-width="2.5" />
          <line x1="14" y1="10" x2="14" y2="26" stroke="#008dd6" stroke-width="2.5" />
        </svg>
      `,
    },
    {
      id: 'tree-bottom',
      name: 'Нижний ярус ёлки',
      width: 104,
      height: 56,
      zIndex: 11,
      startFx: 0.14,
      startFy: 0.76,
      startAngle: 270,
      validMod: 360,
      svg: `
        <svg viewBox="0 0 104 56" aria-hidden="true">
          <polygon points="52,3 101,53 3,53" fill="#098c3a" stroke="#06732f" stroke-width="2" stroke-linejoin="round" />
        </svg>
      `,
    },
    {
      id: 'tree-mid',
      name: 'Средний ярус ёлки',
      width: 76,
      height: 46,
      zIndex: 12,
      startFx: 0.68,
      startFy: 0.18,
      startAngle: 90,
      validMod: 360,
      svg: `
        <svg viewBox="0 0 76 46" aria-hidden="true">
          <polygon points="38,3 73,43 3,43" fill="#3ce40a" stroke="#2ec405" stroke-width="2" stroke-linejoin="round" />
        </svg>
      `,
    },
    {
      id: 'tree-top',
      name: 'Верхний ярус ёлки',
      width: 52,
      height: 40,
      zIndex: 13,
      startFx: 0.48,
      startFy: 0.24,
      startAngle: 90,
      validMod: 360,
      svg: `
        <svg viewBox="0 0 52 40" aria-hidden="true">
          <polygon points="26,3 49,37 3,37" fill="#a5e40c" stroke="#8ec706" stroke-width="2" stroke-linejoin="round" />
        </svg>
      `,
    },
    {
      id: 'trunk',
      name: 'Ствол ёлки',
      width: 18,
      height: 30,
      zIndex: 10,
      startFx: 0.72,
      startFy: 0.7,
      startAngle: 90,
      validMod: 180,
      svg: `
        <svg viewBox="0 0 18 30" aria-hidden="true">
          <rect x="1" y="1" width="16" height="28" fill="#7a0014" rx="1" />
        </svg>
      `,
    },
  ];

  const state = new Map();
  let selectedId = 'wall';
  let wasSolved = false;

  function normalizeAngle(deg) {
    return ((deg % 360) + 360) % 360;
  }

  function isAngleValid(item) {
    return normalizeAngle(item.angle) % item.spec.validMod === 0;
  }

  function clampPosition(item) {
    const maxX = Math.max(0, board.clientWidth - item.spec.width - 8);
    const maxY = Math.max(44, board.clientHeight - item.spec.height - 8);
    item.x = Math.min(Math.max(8, item.x), maxX);
    item.y = Math.min(Math.max(40, item.y), maxY);
  }

  function renderPiece(item) {
    clampPosition(item);
    item.el.style.transform = `translate3d(${item.x}px, ${item.y}px, 0) rotate(${item.angle}deg)`;
  }

  function updateToolbar() {
    const selected = state.get(selectedId);
    state.forEach((item, id) => {
      item.el.classList.toggle('is-selected', id === selectedId);
    });
    if (selectedLabel && selected) {
      selectedLabel.textContent = `Фигура: ${selected.spec.name} (${normalizeAngle(selected.angle)}°)`;
    }
  }

  function centerOf(item) {
    return {
      x: item.x + item.spec.width / 2,
      y: item.y + item.spec.height / 2,
    };
  }

  function evaluateAssembly() {
    const wall = state.get('wall');
    const roof = state.get('roof');
    const win = state.get('window');
    const bottom = state.get('tree-bottom');
    const mid = state.get('tree-mid');
    const top = state.get('tree-top');
    const trunk = state.get('trunk');

    const wC = centerOf(wall);
    const rC = centerOf(roof);
    const winC = centerOf(win);
    const bC = centerOf(bottom);
    const mC = centerOf(mid);
    const tC = centerOf(top);
    const trC = centerOf(trunk);

    // Проверка домика в любом месте доски
    const wallTop = wall.y;
    const roofBottom = roof.y + roof.spec.height;
    const roofGap = wallTop - roofBottom;

    const wallOk = isAngleValid(wall);
    const roofOk =
      isAngleValid(roof) && Math.abs(rC.x - wC.x) <= 26 && roofGap >= -22 && roofGap <= 20;
    const windowOk =
      isAngleValid(win) && Math.abs(winC.x - wC.x) <= 24 && Math.abs(winC.y - wC.y) <= 26;

    const houseReady = wallOk && roofOk && windowOk;
    const houseScore = [wallOk, roofOk, windowOk].filter(Boolean).length;

    // Проверка ёлочки рядом (или в любом месте без наложения на дом)
    const bottomOk = isAngleValid(bottom);
    const midGapY = bC.y - mC.y;
    const midOk =
      isAngleValid(mid) && Math.abs(mC.x - bC.x) <= 26 && midGapY >= 20 && midGapY <= 62;
    const topGapY = mC.y - tC.y;
    const topOk =
      isAngleValid(top) && Math.abs(tC.x - mC.x) <= 22 && topGapY >= 16 && topGapY <= 56;
    const trunkOffsetY = trC.y - bC.y;
    const trunkOk =
      isAngleValid(trunk) &&
      Math.abs(trC.x - bC.x) <= 24 &&
      trunkOffsetY >= 22 &&
      trunkOffsetY <= 58;

    const treeReady = bottomOk && midOk && topOk && trunkOk;
    const treeScore = [bottomOk, midOk, topOk, trunkOk].filter(Boolean).length;

    const notOverlapping = Math.abs(bC.x - wC.x) >= 75 || Math.abs(bC.y - wC.y) >= 95;
    const isSolved = houseReady && treeReady && notOverlapping;

    if (houseBadge) {
      houseBadge.textContent = `Домик: ${houseScore}/3`;
      houseBadge.classList.toggle('is-ready', houseReady);
    }
    if (treeBadge) {
      treeBadge.textContent = `Ёлочка: ${treeScore}/4`;
      treeBadge.classList.toggle('is-ready', treeReady);
    }
    if (stateText) {
      if (isSolved) {
        stateText.textContent = 'Картинка собрана правильно!';
      } else if (houseReady && treeReady && !notOverlapping) {
        stateText.textContent = 'Раздвиньте домик и ёлочку чуть дальше друг от друга';
      } else {
        stateText.textContent = 'Клик или колесо мыши поворачивают фигуру на 45°';
      }
    }

    if (isSolved && !wasSolved) {
      boardWrap.classList.remove('is-solved');
      void boardWrap.offsetWidth;
      boardWrap.classList.add('is-solved');
    } else if (!isSolved) {
      boardWrap.classList.remove('is-solved');
    }
    wasSolved = isSolved;
  }

  function rotateSelected(deltaDeg) {
    const item = state.get(selectedId);
    if (!item) {
      return;
    }
    item.angle += deltaDeg;
    renderPiece(item);
    updateToolbar();
    evaluateAssembly();
  }

  function resetLayout() {
    const bw = Math.max(board.clientWidth, 300);
    const bh = Math.max(board.clientHeight, 360);

    state.forEach((item) => {
      const availW = Math.max(10, bw - item.spec.width - 16);
      const availH = Math.max(10, bh - item.spec.height - 52);
      item.x = 8 + Math.round(availW * item.spec.startFx);
      item.y = 40 + Math.round(availH * item.spec.startFy);
      item.angle = item.spec.startAngle;
      renderPiece(item);
    });

    wasSolved = false;
    boardWrap.classList.remove('is-solved');
    updateToolbar();
    evaluateAssembly();
  }

  // Создаём DOM-элементы фигур и подключаем Pointer Events + поворот
  PIECES.forEach((spec) => {
    const el = document.createElement('div');
    el.className = `puzzle-piece${spec.className ? ` ${spec.className}` : ''}`;
    el.style.width = `${spec.width}px`;
    el.style.height = `${spec.height}px`;
    el.style.zIndex = String(spec.zIndex);
    el.title = `${spec.name} — перетащите или кликните для поворота на 45°`;
    el.innerHTML = spec.svg;

    const item = {
      spec,
      el,
      x: 0,
      y: 0,
      angle: spec.startAngle,
    };
    state.set(spec.id, item);
    board.appendChild(el);

    let dragStartPointerX = 0;
    let dragStartPointerY = 0;
    let dragStartItemX = 0;
    let dragStartItemY = 0;
    let moved = false;
    let activePointerId = null;

    el.addEventListener('pointerdown', (event) => {
      if (event.button !== 0) {
        return;
      }
      event.preventDefault();
      selectedId = spec.id;
      updateToolbar();

      activePointerId = event.pointerId;
      el.setPointerCapture(activePointerId);
      el.classList.add('is-dragging');

      dragStartPointerX = event.clientX;
      dragStartPointerY = event.clientY;
      dragStartItemX = item.x;
      dragStartItemY = item.y;
      moved = false;
    });

    el.addEventListener('pointermove', (event) => {
      if (event.pointerId !== activePointerId) {
        return;
      }
      const dx = event.clientX - dragStartPointerX;
      const dy = event.clientY - dragStartPointerY;
      if (!moved && Math.hypot(dx, dy) >= 5) {
        moved = true;
      }
      if (moved) {
        item.x = dragStartItemX + dx;
        item.y = dragStartItemY + dy;
        renderPiece(item);
        evaluateAssembly();
      }
    });

    const finishDrag = (event) => {
      if (event.pointerId !== activePointerId) {
        return;
      }
      if (el.hasPointerCapture(activePointerId)) {
        el.releasePointerCapture(activePointerId);
      }
      el.classList.remove('is-dragging');
      activePointerId = null;

      // Обычный клик без перетаскивания поворачивает фигуру на 45°
      if (!moved) {
        rotateSelected(45);
      }
    };

    el.addEventListener('pointerup', finishDrag);
    el.addEventListener('pointercancel', finishDrag);

    // Колесо мыши над фигурой также поворачивает её
    el.addEventListener(
      'wheel',
      (event) => {
        event.preventDefault();
        selectedId = spec.id;
        rotateSelected(event.deltaY > 0 ? 45 : -45);
      },
      { passive: false }
    );
  });

  if (rotateLeftBtn) {
    rotateLeftBtn.addEventListener('click', () => rotateSelected(-45));
  }
  if (rotateRightBtn) {
    rotateRightBtn.addEventListener('click', () => rotateSelected(45));
  }
  if (shuffleBtn) {
    shuffleBtn.addEventListener('click', resetLayout);
  }

  document.addEventListener('keydown', (event) => {
    const tag = document.activeElement?.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA') {
      return;
    }
    if (event.key === 'r' || event.key === 'R' || event.key === 'к' || event.key === 'К') {
      rotateSelected(45);
    }
  });

  window.addEventListener('resize', () => {
    state.forEach((item) => renderPiece(item));
    evaluateAssembly();
  });

  resetLayout();
})();
