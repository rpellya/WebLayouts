(() => {
  'use strict';

  const { storage, catalog, audio } = window.MatryoshkaApp;

  const stageWrap = document.getElementById('flappy-stage-wrap');
  const fsBtn = document.getElementById('flappy-fs-btn');
  const canvas = document.getElementById('flappy-canvas');
  const ctx = canvas?.getContext('2d');
  const overlay = document.getElementById('flappy-overlay');
  const overlayTitle = document.getElementById('flappy-overlay-title');
  const overlayText = document.getElementById('flappy-overlay-text');
  const startBtn = document.getElementById('flappy-start-btn');
  const scoreEl = document.getElementById('flappy-score');
  const gatesEl = document.getElementById('flappy-gates');
  const bestEl = document.getElementById('flappy-best');
  const playerInput = document.getElementById('flappy-player-input');
  const ratingTbody = document.getElementById('flappy-rating-tbody');
  const clearBtn = document.getElementById('flappy-clear-btn');
  const soundToggle = document.getElementById('sound-toggle');
  const brandLogo = document.getElementById('brand-logo');
  const paletteBtns = Array.from(document.querySelectorAll('[data-palette-choice]'));
  const dollPickBtns = Array.from(document.querySelectorAll('[data-doll-color]'));

  if (!canvas || !ctx) {
    return;
  }

  let W = 720;
  let H = 460;
  const GROUND_H = 56;

  const SCENE_THEMES = {
    khokhloma: {
      skyTop: '#ffefc7',
      skyMid: '#ffd89b',
      skyBottom: '#f2b263',
      sun: '#fff7cc',
      sunGlow: 'rgba(255, 224, 130, 0.42)',
      hillFar: '#e0ad6b',
      hillBack: '#c98a47',
      hillFront: '#9c6028',
      birchLeaf: '#34803d',
      teremFill: '#8f3a1c',
      domeGold: '#f2be38',
      pillarLeft: '#61190f',
      pillarRight: '#9e2e1d',
      pillarBorder: '#3b0c06',
      pillarGold: '#ebb134',
      pillarAccent: '#cf2a24',
      groundTop: '#3e7329',
      groundFill: '#4a2610',
      stars: false,
    },
    gzhel: {
      skyTop: '#16356b',
      skyMid: '#3767b5',
      skyBottom: '#a7c8f5',
      sun: '#f7fbff',
      sunGlow: 'rgba(205, 228, 255, 0.35)',
      hillFar: '#7fa8e0',
      hillBack: '#5a87cc',
      hillFront: '#3864ad',
      birchLeaf: '#6aa1e8',
      teremFill: '#244b8f',
      domeGold: '#a6ccff',
      pillarLeft: '#dbe9fc',
      pillarRight: '#ffffff',
      pillarBorder: '#12397d',
      pillarGold: '#1e58c4',
      pillarAccent: '#5894f0',
      groundTop: '#d7e8ff',
      groundFill: '#12316b',
      stars: true,
    },
    emerald: {
      skyTop: '#e6f9ed',
      skyMid: '#c6edd5',
      skyBottom: '#8fd1a9',
      sun: '#fff6bd',
      sunGlow: 'rgba(255, 240, 155, 0.48)',
      hillFar: '#72bd8f',
      hillBack: '#4aa16e',
      hillFront: '#28784a',
      birchLeaf: '#236e3f',
      teremFill: '#1b5e3b',
      domeGold: '#f0bc38',
      pillarLeft: '#0b3d25',
      pillarRight: '#196943',
      pillarBorder: '#072b1a',
      pillarGold: '#ebb938',
      pillarAccent: '#d93232',
      groundTop: '#24824f',
      groundFill: '#0e3d26',
      stars: false,
    },
  };

  let chosenDollColor = 'red';
  let dollImage = null;
  let dollSpec = catalog.CATALOG[4];

  function loadDollImage(colorId) {
    chosenDollColor = colorId;
    const found = catalog.CATALOG.find((m) => m.scarf.id === colorId && m.size.id === 'M') || catalog.CATALOG[4];
    dollSpec = found;
    const svg = catalog.renderMatryoshkaSvg(found, { width: 52, height: 74 });
    const img = new Image();
    img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
    img.onload = () => {
      dollImage = img;
    };
  }

  let phase = 'idle'; // idle | running | gameover
  let score = 0;
  let gatesPassed = 0;
  let bestScore = 0;
  let doll = { x: 168, y: 195, vy: 0, rot: 0 };
  let pillars = [];
  let apples = [];
  let particles = [];
  let floats = [];
  let smokePuffs = [];
  let clouds = [
    { x: 90, y: 66, s: 1.0 },
    { x: 310, y: 46, s: 0.85 },
    { x: 560, y: 82, s: 1.1 },
  ];
  let birds = [
    { x: 180, y: 92, phase: 0 },
    { x: 205, y: 102, phase: 1.4 },
    { x: 470, y: 74, phase: 0.7 },
  ];
  const stars = Array.from({ length: 24 }, (_, idx) => ({
    fx: ((idx * 37) % 97) / 100,
    fy: ((idx * 53) % 52) / 100,
    r: 1 + (idx % 2),
    t: idx * 0.6,
  }));
  let hillOffset = 0;
  let groundOffset = 0;
  let lastTs = performance.now();
  let lastGameOverAt = 0;
  let isExpanded = false;

  function syncCanvasDimensions() {
    const portraitMobile = window.innerWidth <= 680 && window.innerHeight > window.innerWidth && !isExpanded;
    const targetW = portraitMobile ? 480 : 720;
    const targetH = portraitMobile ? 540 : 460;
    if (canvas.width !== targetW || canvas.height !== targetH) {
      canvas.width = targetW;
      canvas.height = targetH;
      W = targetW;
      H = targetH;
      if (phase !== 'running') {
        doll.x = Math.round(W * 0.25);
        doll.y = Math.round((H - GROUND_H) * 0.48);
      }
    }
  }

  function syncFullscreenButton() {
    const nativeFs = document.fullscreenElement === stageWrap;
    const active = nativeFs || isExpanded;
    if (fsBtn) {
      fsBtn.textContent = active ? '✕ Свернуть' : '⛶ На весь экран';
    }
    if (stageWrap) {
      stageWrap.classList.toggle('is-expanded', isExpanded);
    }
    syncCanvasDimensions();
  }

  async function toggleFullscreen() {
    const nativeFs = document.fullscreenElement === stageWrap;
    if (nativeFs) {
      isExpanded = false;
      await document.exitFullscreen().catch(() => {});
      syncFullscreenButton();
      return;
    }
    if (isExpanded) {
      isExpanded = false;
      syncFullscreenButton();
      return;
    }

    if (stageWrap?.requestFullscreen) {
      try {
        await stageWrap.requestFullscreen();
        syncFullscreenButton();
        return;
      } catch {
        // Fallback на полноэкранный режим через CSS (актуально для iOS/file://)
      }
    }
    isExpanded = true;
    syncFullscreenButton();
  }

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

  function refreshBestAndTable() {
    const rows = storage.getFlappyRatings();
    bestScore = rows.reduce((max, r) => Math.max(max, Number(r.score) || 0), 0);
    if (bestEl) {
      bestEl.textContent = String(bestScore);
    }

    if (!ratingTbody) {
      return;
    }
    const last = storage.getLastFlappyResult();

    if (rows.length === 0) {
      ratingTbody.innerHTML = `
        <tr>
          <td colspan="5" style="text-align: center; color: var(--ink-muted); padding: 1.25rem">
            Рекордов пока нет. Поставьте первый!
          </td>
        </tr>
      `;
      return;
    }

    ratingTbody.innerHTML = rows
      .map((r, idx) => {
        const isLast =
          last && r.playerName.trim().toLowerCase() === String(last.playerName || '').trim().toLowerCase();
        return `
          <tr class="${isLast ? 'is-current-player' : ''}">
            <td>${idx + 1}</td>
            <td>${escapeHtml(r.playerName)}${isLast ? ' (вы)' : ''}</td>
            <td><strong>${r.score}</strong></td>
            <td>${r.gates}</td>
            <td>${formatDate(r.createdAt)}</td>
          </tr>
        `;
      })
      .join('');
  }

  function syncHud() {
    if (scoreEl) scoreEl.textContent = String(score);
    if (gatesEl) gatesEl.textContent = String(gatesPassed);
    if (bestEl) bestEl.textContent = String(Math.max(bestScore, score));
  }

  function spawnPillar(xPos) {
    const gap = Math.max(140, 174 - Math.min(34, Math.floor(gatesPassed * 1.4)));
    const minTop = 62;
    const maxTop = H - GROUND_H - gap - 62;
    const topH = Math.round(minTop + Math.random() * Math.max(30, maxTop - minTop));
    pillars.push({
      x: xPos,
      w: 64,
      topH,
      gap,
      passed: false,
    });

    if (pillars.length % 2 === 1) {
      apples.push({
        x: xPos + 32,
        y: topH + gap * (0.35 + Math.random() * 0.3),
        r: 13,
        collected: false,
        bob: Math.random() * Math.PI * 2,
      });
    }
  }

  function resetRun() {
    score = 0;
    gatesPassed = 0;
    doll = { x: Math.round(W * 0.25), y: Math.round((H - GROUND_H) * 0.48), vy: 0, rot: 0 };
    pillars = [];
    apples = [];
    particles = [];
    floats = [];
    const spacing = W < 560 ? 245 : 275;
    spawnPillar(W + 80);
    spawnPillar(W + 80 + spacing);
    spawnPillar(W + 80 + spacing * 2);
    syncHud();
  }

  function startRunAndFlap() {
    if (phase === 'gameover' && performance.now() - lastGameOverAt < 380) {
      return;
    }
    if (phase !== 'running') {
      resetRun();
      phase = 'running';
      if (overlay) {
        overlay.hidden = true;
      }
    }
    doll.vy = -315;
    audio.playWoodTap();

    for (let i = 0; i < 6; i += 1) {
      particles.push({
        x: doll.x - 16,
        y: doll.y + 8 + (Math.random() - 0.5) * 12,
        vx: -55 - Math.random() * 60,
        vy: 30 + (Math.random() - 0.5) * 45,
        life: 0.48,
        color: '#f5c642',
      });
    }
  }

  function finishRun() {
    if (phase === 'gameover') {
      return;
    }
    phase = 'gameover';
    lastGameOverAt = performance.now();
    audio.playBad();

    const pName = (playerInput?.value || storage.getPlayerName() || 'Гость').trim() || 'Гость';
    storage.setPlayerName(pName);
    storage.saveFlappyResult({ playerName: pName, score, gates: gatesPassed });
    refreshBestAndTable();

    if (overlay && overlayTitle && overlayText && startBtn) {
      overlayTitle.textContent = 'Столкновение!';
      overlayText.innerHTML = `Игрок <strong>${escapeHtml(pName)}</strong> набрал <strong>${score}</strong> очк. (ворот: <strong>${gatesPassed}</strong>). Лучший результат сохранён в рейтинге!`;
      startBtn.textContent = 'Полететь ещё раз';
      overlay.hidden = false;
    }
  }

  // ---------- Богатый русский сказочный пейзаж ----------
  function drawBirch(bx, by, scale, theme) {
    ctx.save();
    ctx.translate(bx, by);
    ctx.scale(scale, scale);

    ctx.fillStyle = '#f6f3eb';
    ctx.strokeStyle = '#362b26';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.rect(-5, -66, 10, 66);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#2d2420';
    ctx.fillRect(-4, -56, 5, 2.5);
    ctx.fillRect(0, -40, 4.5, 2.2);
    ctx.fillRect(-3.5, -24, 6, 2.5);

    ctx.fillStyle = theme.birchLeaf;
    ctx.beginPath();
    ctx.arc(0, -78, 24, 0, Math.PI * 2);
    ctx.arc(-15, -65, 16, 0, Math.PI * 2);
    ctx.arc(15, -65, 16, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawVillageScenery(theme, now) {
    const gy = H - GROUND_H;

    // Дальние дымчатые холмы (медленный параллакс)
    ctx.fillStyle = theme.hillFar;
    ctx.beginPath();
    ctx.moveTo(0, gy);
    for (let x = 0; x <= W + 40; x += 40) {
      const y = gy - 78 - Math.sin((x + hillOffset * 0.4) * 0.011) * 32;
      ctx.lineTo(x, y);
    }
    ctx.lineTo(W, gy);
    ctx.closePath();
    ctx.fill();

    // Средние холмы + терем с золотым куполом
    const span = W + 240;
    const wrapX = (base) => (((base - (hillOffset * 0.7) % span) + span) % span) - 120;

    ctx.fillStyle = theme.hillBack;
    ctx.beginPath();
    ctx.moveTo(0, gy);
    for (let x = 0; x <= W + 40; x += 40) {
      const y = gy - 46 - Math.cos((x + hillOffset * 0.7) * 0.014) * 24;
      ctx.lineTo(x, y);
    }
    ctx.lineTo(W, gy);
    ctx.closePath();
    ctx.fill();

    // Сказочный терем с маковкой на холме
    const teremX = wrapX(W * 0.72);
    const teremY = gy - 42;
    ctx.save();
    ctx.translate(teremX, teremY);
    ctx.fillStyle = theme.teremFill;
    ctx.fillRect(-26, -34, 52, 38);
    // Башенка и луковичный купол
    ctx.fillRect(-10, -56, 20, 24);
    ctx.fillStyle = theme.domeGold;
    ctx.beginPath();
    ctx.moveTo(0, -82);
    ctx.bezierCurveTo(16, -68, 12, -56, 0, -55);
    ctx.bezierCurveTo(-12, -56, -16, -68, 0, -82);
    ctx.fill();
    ctx.fillRect(-1, -91, 2, 10);
    // Резные светящиеся окошки
    ctx.fillStyle = '#ffe58f';
    ctx.fillRect(-17, -22, 10, 12);
    ctx.fillRect(7, -22, 10, 12);
    ctx.restore();

    // Деревенская изба с дымком из трубы
    const izbaX = wrapX(W * 0.34);
    const izbaY = gy - 32;
    ctx.save();
    ctx.translate(izbaX, izbaY);
    ctx.fillStyle = theme.hillFront;
    ctx.fillRect(-24, 0, 48, 32);
    ctx.beginPath();
    ctx.moveTo(-30, 0);
    ctx.lineTo(0, -24);
    ctx.lineTo(30, 0);
    ctx.closePath();
    ctx.fill();
    ctx.fillRect(10, -22, 7, 14); // труба
    ctx.fillStyle = '#ffe38c';
    ctx.fillRect(-8, 8, 16, 12);
    ctx.restore();

    // Дымок над избой
    for (const p of smokePuffs) {
      ctx.globalAlpha = Math.max(0, p.life * 0.65);
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(izbaX + p.dx, izbaY - 24 + p.dy, p.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    // Ближний луг и берёзовая роща
    ctx.fillStyle = theme.hillFront;
    ctx.beginPath();
    ctx.moveTo(0, gy);
    for (let x = 0; x <= W + 40; x += 40) {
      const y = gy - 16 - Math.sin((x + hillOffset) * 0.018) * 10;
      ctx.lineTo(x, y);
    }
    ctx.lineTo(W, gy);
    ctx.closePath();
    ctx.fill();

    drawBirch(wrapX(W * 0.14), gy - 6, 0.85, theme);
    drawBirch(wrapX(W * 0.52), gy - 8, 0.72, theme);
    drawBirch(wrapX(W * 0.89), gy - 6, 0.92, theme);

    // Полевые цветочки на переднем холме
    for (let i = 0; i < 12; i += 1) {
      const fx = wrapX(i * (W / 10));
      const fy = gy - 7 - ((i * 5) % 9);
      ctx.fillStyle = i % 2 === 0 ? '#ffd75e' : '#ffffff';
      ctx.beginPath();
      ctx.arc(fx, fy, 2.3, 0, Math.PI * 2);
      ctx.fill();
    }

    // Силуэты летящих вдалеке ласточек
    ctx.strokeStyle = 'rgba(42, 24, 16, 0.36)';
    ctx.lineWidth = 1.6;
    for (const b of birds) {
      const wing = Math.sin(now * 0.009 + b.phase) * 4;
      ctx.beginPath();
      ctx.moveTo(b.x - 9, b.y + wing);
      ctx.quadraticCurveTo(b.x - 4, b.y - 4, b.x, b.y);
      ctx.quadraticCurveTo(b.x + 4, b.y - 4, b.x + 9, b.y + wing);
      ctx.stroke();
    }
  }

  function drawPaintedPillar(p, theme) {
    const drawColumn = (x, y, w, h, capAtBottom) => {
      if (h <= 0) return;
      const woodGrad = ctx.createLinearGradient(x, 0, x + w, 0);
      woodGrad.addColorStop(0, theme.pillarLeft);
      woodGrad.addColorStop(0.45, theme.pillarRight);
      woodGrad.addColorStop(1, theme.pillarLeft);

      ctx.fillStyle = woodGrad;
      ctx.strokeStyle = theme.pillarBorder;
      ctx.lineWidth = 2.2;
      ctx.fillRect(x, y, w, h);
      ctx.strokeRect(x, y, w, h);

      ctx.strokeStyle = theme.pillarGold;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(x + 9, y + 6);
      ctx.lineTo(x + 9, y + h - 6);
      ctx.moveTo(x + w - 9, y + 6);
      ctx.lineTo(x + w - 9, y + h - 6);
      ctx.stroke();

      for (let ry = y + 26; ry < y + h - 24; ry += 34) {
        ctx.fillStyle = theme.pillarAccent;
        ctx.beginPath();
        ctx.arc(x + w / 2, ry, 5.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = theme.pillarGold;
        ctx.beginPath();
        ctx.arc(x + w / 2, ry, 2.2, 0, Math.PI * 2);
        ctx.fill();
      }

      const capY = capAtBottom ? y + h - 18 : y;
      ctx.fillStyle = theme.pillarGold;
      ctx.fillRect(x - 5, capY, w + 10, 18);
      ctx.strokeStyle = theme.pillarBorder;
      ctx.strokeRect(x - 5, capY, w + 10, 18);
    };

    drawColumn(p.x, 0, p.w, p.topH, true);
    const botY = p.topH + p.gap;
    drawColumn(p.x, botY, p.w, H - GROUND_H - botY, false);
  }

  function drawGround(theme) {
    const gy = H - GROUND_H;
    ctx.fillStyle = theme.groundFill;
    ctx.fillRect(0, gy, W, GROUND_H);

    ctx.fillStyle = theme.groundTop;
    ctx.fillRect(0, gy, W, 12);

    ctx.strokeStyle = theme.pillarGold;
    ctx.lineWidth = 1.8;
    const step = 36;
    const shift = -(groundOffset % step);
    for (let x = shift - step; x < W + step; x += step) {
      ctx.beginPath();
      ctx.moveTo(x + step / 2, gy + 19);
      ctx.lineTo(x + step - 4, gy + 33);
      ctx.lineTo(x + step / 2, gy + 47);
      ctx.lineTo(x + 4, gy + 33);
      ctx.closePath();
      ctx.stroke();
    }
  }

  function drawMatryoshkaPlayer(now) {
    ctx.save();
    ctx.translate(doll.x, doll.y);
    ctx.rotate(doll.rot);

    const wave = Math.sin(now * 0.015) * 6;
    ctx.strokeStyle = dollSpec.scarf.fill;
    ctx.lineWidth = 6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-14, -4);
    ctx.quadraticCurveTo(-30, -8 + wave, -44, -2 - wave * 0.6);
    ctx.stroke();

    if (dollImage && dollImage.complete) {
      ctx.drawImage(dollImage, -26, -37, 52, 74);
    } else {
      ctx.fillStyle = dollSpec.scarf.fill;
      ctx.beginPath();
      ctx.ellipse(0, 0, 20, 30, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function renderFrame(now) {
    const theme = SCENE_THEMES[storage.getPalette()] || SCENE_THEMES.khokhloma;

    const grad = ctx.createLinearGradient(0, 0, 0, H - GROUND_H);
    grad.addColorStop(0, theme.skyTop);
    grad.addColorStop(0.55, theme.skyMid);
    grad.addColorStop(1, theme.skyBottom);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H - GROUND_H);

    // Звёзды в вечерней палитре Гжель
    if (theme.stars) {
      for (const s of stars) {
        const twinkle = 0.45 + 0.55 * Math.sin(now * 0.003 + s.t);
        ctx.globalAlpha = twinkle;
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(s.fx * W, s.fy * (H - GROUND_H), s.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    }

    // Сияющее солнце / луна с мягким ореолом
    const sunX = W * 0.82;
    const sunY = H * 0.18;
    ctx.fillStyle = theme.sunGlow;
    ctx.beginPath();
    ctx.arc(sunX, sunY, 54, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = theme.sun;
    ctx.beginPath();
    ctx.arc(sunX, sunY, 32, 0, Math.PI * 2);
    ctx.fill();

    // Облака
    ctx.fillStyle = 'rgba(255, 255, 255, 0.76)';
    for (const c of clouds) {
      ctx.save();
      ctx.translate(c.x, c.y);
      ctx.scale(c.s, c.s);
      ctx.beginPath();
      ctx.arc(0, 0, 18, 0, Math.PI * 2);
      ctx.arc(18, -6, 20, 0, Math.PI * 2);
      ctx.arc(38, 0, 16, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    drawVillageScenery(theme, now);

    for (const p of pillars) {
      drawPaintedPillar(p, theme);
    }

    for (const a of apples) {
      if (a.collected) continue;
      const ay = a.y + Math.sin(a.bob) * 5;
      ctx.save();
      ctx.translate(a.x, ay);
      ctx.fillStyle = '#e8b323';
      ctx.strokeStyle = '#785003';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, a.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#1d8a46';
      ctx.beginPath();
      ctx.ellipse(4, -13, 5, 2.5, -0.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fff5cf';
      ctx.beginPath();
      ctx.arc(-4, -4, 3, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    for (const pt of particles) {
      ctx.globalAlpha = Math.max(0, pt.life * 2);
      ctx.fillStyle = pt.color;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, 3.2, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    drawGround(theme);
    drawMatryoshkaPlayer(now);

    ctx.font = 'bold 21px Philosopher, sans-serif';
    ctx.textAlign = 'center';
    for (const fl of floats) {
      ctx.globalAlpha = Math.max(0, fl.life);
      ctx.fillStyle = fl.color;
      ctx.fillText(fl.text, fl.x, fl.y);
    }
    ctx.globalAlpha = 1;
  }

  let smokeTimer = 0;

  function step(now) {
    const dt = Math.min(0.04, (now - lastTs) / 1000);
    lastTs = now;

    for (const c of clouds) {
      c.x -= 22 * c.s * dt;
      if (c.x < -70) {
        c.x = W + 50;
      }
    }
    for (const b of birds) {
      b.x -= 42 * dt;
      if (b.x < -30) {
        b.x = W + 25;
        b.y = 55 + Math.random() * 80;
      }
    }

    smokeTimer += dt;
    if (smokeTimer > 0.48) {
      smokeTimer = 0;
      smokePuffs.push({ dx: 13, dy: 0, r: 4, life: 1.0 });
    }
    smokePuffs = smokePuffs.filter((p) => {
      p.dy -= 18 * dt;
      p.dx += 7 * dt;
      p.r += 5 * dt;
      p.life -= 0.45 * dt;
      return p.life > 0;
    });

    if (phase === 'idle') {
      doll.y = (H - GROUND_H) * 0.48 + Math.sin(now * 0.004) * 10;
      doll.rot = Math.sin(now * 0.003) * 0.06;
      hillOffset += 24 * dt;
    } else if (phase === 'running') {
      const scrollSpeed = Math.min(270, 185 + gatesPassed * 3.5);
      groundOffset += scrollSpeed * dt;
      hillOffset += scrollSpeed * 0.35 * dt;

      doll.vy += 880 * dt;
      doll.y += doll.vy * dt;
      doll.rot = Math.max(-0.42, Math.min(0.62, doll.vy / 520));

      if (doll.y + 24 >= H - GROUND_H) {
        doll.y = H - GROUND_H - 24;
        finishRun();
      } else if (doll.y - 24 < 0) {
        doll.y = 24;
        doll.vy = 0;
      }

      const hitR = 17;
      for (const p of pillars) {
        p.x -= scrollSpeed * dt;

        if (!p.passed && p.x + p.w < doll.x) {
          p.passed = true;
          gatesPassed += 1;
          score += 1;
          audio.playGood();
          floats.push({ x: doll.x, y: doll.y - 42, text: '+1', color: '#147a4c', life: 0.9 });
          syncHud();
        }

        const inX = doll.x + hitR > p.x && doll.x - hitR < p.x + p.w;
        if (inX && (doll.y - hitR < p.topH || doll.y + hitR > p.topH + p.gap)) {
          finishRun();
        }
      }

      if (pillars.length > 0 && pillars[0].x + pillars[0].w < -20) {
        pillars.shift();
        const rightmost = pillars[pillars.length - 1].x;
        const spacing = W < 560 ? 245 : 275;
        spawnPillar(rightmost + spacing);
      }

      for (const a of apples) {
        if (a.collected) continue;
        a.x -= scrollSpeed * dt;
        a.bob += dt * 4;
        if (Math.hypot(a.x - doll.x, a.y - doll.y) <= 32) {
          a.collected = true;
          score += 3;
          audio.playVictory();
          floats.push({ x: a.x, y: a.y - 14, text: '+3', color: '#c47b04', life: 1.0 });
          syncHud();
        }
      }
      apples = apples.filter((a) => !a.collected && a.x > -30);
    }

    particles = particles.filter((pt) => {
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.life -= dt;
      return pt.life > 0;
    });
    floats = floats.filter((fl) => {
      fl.y -= 36 * dt;
      fl.life -= dt;
      return fl.life > 0;
    });

    renderFrame(now);
    requestAnimationFrame(step);
  }

  canvas.addEventListener('pointerdown', (event) => {
    event.preventDefault();
    startRunAndFlap();
  });

  if (startBtn) {
    startBtn.addEventListener('click', (event) => {
      event.stopPropagation();
      startRunAndFlap();
    });
  }

  if (fsBtn) {
    fsBtn.addEventListener('click', (event) => {
      event.stopPropagation();
      toggleFullscreen();
    });
  }

  document.addEventListener('fullscreenchange', syncFullscreenButton);
  window.addEventListener('resize', syncCanvasDimensions);

  document.addEventListener('keydown', (event) => {
    if (event.code === 'Escape' && isExpanded) {
      isExpanded = false;
      syncFullscreenButton();
      return;
    }
    if (document.activeElement === playerInput) {
      return;
    }
    if (event.code === 'Space' || event.code === 'ArrowUp' || event.code === 'KeyW') {
      event.preventDefault();
      if (!event.repeat) {
        startRunAndFlap();
      }
    }
  });

  function syncControlsUi() {
    const activePalette = storage.getPalette();
    paletteBtns.forEach((btn) => {
      btn.classList.toggle('is-active', btn.dataset.paletteChoice === activePalette);
    });
    dollPickBtns.forEach((btn) => {
      btn.classList.toggle('is-active', btn.dataset.dollColor === chosenDollColor);
    });
    if (soundToggle) {
      soundToggle.textContent = `Звук: ${storage.isSoundEnabled() ? 'Вкл' : 'Выкл'}`;
    }
  }

  if (brandLogo) {
    brandLogo.innerHTML = catalog.renderMatryoshkaSvg(catalog.CATALOG[0], { width: 38, height: 52 });
  }

  if (playerInput) {
    playerInput.value = storage.getPlayerName() || 'Гость';
    playerInput.addEventListener('change', () => {
      const clean = playerInput.value.trim();
      if (clean.length >= 2) {
        storage.setPlayerName(clean);
      }
    });
  }

  paletteBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      storage.setPalette(btn.dataset.paletteChoice);
      audio.playWoodTap();
      syncControlsUi();
    });
  });

  dollPickBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      loadDollImage(btn.dataset.dollColor);
      audio.playWoodTap();
      syncControlsUi();
    });
  });

  if (soundToggle) {
    soundToggle.addEventListener('click', () => {
      storage.setSoundEnabled(!storage.isSoundEnabled());
      syncControlsUi();
      audio.playWoodTap();
    });
  }

  if (clearBtn) {
    clearBtn.addEventListener('click', () => {
      if (confirm('Очистить таблицу рекордов свободного режима?')) {
        storage.clearFlappyRatings();
        audio.playWoodTap();
        refreshBestAndTable();
      }
    });
  }

  syncCanvasDimensions();
  syncFullscreenButton();
  loadDollImage('red');
  syncControlsUi();
  refreshBestAndTable();
  resetRun();
  requestAnimationFrame(step);
})();
