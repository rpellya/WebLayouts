(() => {
  'use strict';

  // Базовые размеры увеличены ровно в 1.5x (было 64x92, 78x112, 92x132)
  const SIZES = [
    { id: 'S', label: 'малая', adjAcc: 'малую', width: 96, height: 138 },
    { id: 'M', label: 'средняя', adjAcc: 'среднюю', width: 117, height: 168 },
    { id: 'L', label: 'большая', adjAcc: 'большую', width: 138, height: 198 },
  ];

  const SCARFS = [
    {
      id: 'red',
      name: 'алый',
      adjLoc: 'алом',
      colorClass: 'q-color--red',
      fill: '#c91e23',
      shade: '#921015',
      dark: '#5e0a0e',
      apron: '#fbf0d4',
      floral: '#d62828',
    },
    {
      id: 'blue',
      name: 'синий',
      adjLoc: 'синем',
      colorClass: 'q-color--blue',
      fill: '#1e54b7',
      shade: '#133a82',
      dark: '#0d2659',
      apron: '#f5f8ff',
      floral: '#2262d4',
    },
    {
      id: 'emerald',
      name: 'изумрудный',
      adjLoc: 'изумрудном',
      colorClass: 'q-color--emerald',
      fill: '#147a4c',
      shade: '#0d5434',
      dark: '#083822',
      apron: '#f2faf5',
      floral: '#1a945c',
    },
    {
      id: 'gold',
      name: 'золотой',
      adjLoc: 'золотом',
      colorClass: 'q-color--gold',
      fill: '#df9d16',
      shade: '#ad7306',
      dark: '#6e4702',
      apron: '#fff8e2',
      floral: '#d98a10',
    },
  ];

  const PATTERNS = [
    { id: 'daisies', label: 'цветы', gen: 'цветами' },
    { id: 'berries', label: 'ягоды', gen: 'ягодами' },
    { id: 'dots', label: 'горох', gen: 'горохом' },
    { id: 'swirls', label: 'завитки', gen: 'завитками' },
  ];

  const ITEMS = [
    { id: 'apple', label: 'яблоко', instr: 'яблоком' },
    { id: 'balalaika', label: 'балалайка', instr: 'балалайкой' },
    { id: 'wreath', label: 'венок', instr: 'венком' },
    { id: 'ribbon', label: 'лента', instr: 'лентой' },
  ];

  // Латинский квадрат из 12 уникальных матрёшек
  const CATALOG = [];
  let counter = 1;
  for (let s = 0; s < SIZES.length; s += 1) {
    for (let c = 0; c < SCARFS.length; c += 1) {
      const p = (c + s) % PATTERNS.length;
      const it = (c - s + ITEMS.length) % ITEMS.length;
      CATALOG.push({
        id: `m-${counter}`,
        size: SIZES[s],
        scarf: SCARFS[c],
        pattern: PATTERNS[p],
        item: ITEMS[it],
      });
      counter += 1;
    }
  }

  function renderFolkFlower(cx, cy, scale, petalFill, centerFill, strokeCol) {
    return `
      <g transform="translate(${cx} ${cy}) scale(${scale})">
        <path d="M0 -4 C-6 -14, 6 -14, 0 -4 Z" fill="${petalFill}" stroke="${strokeCol}" stroke-width="0.9"/>
        <path d="M0 -4 C-11 -12, -13 0, -3 -1 Z" fill="${petalFill}" stroke="${strokeCol}" stroke-width="0.9"/>
        <path d="M0 -4 C11 -12, 13 0, 3 -1 Z" fill="${petalFill}" stroke="${strokeCol}" stroke-width="0.9"/>
        <path d="M-3 0 C-14 4, -8 13, 0 4 Z" fill="${petalFill}" stroke="${strokeCol}" stroke-width="0.9"/>
        <path d="M3 0 C14 4, 8 13, 0 4 Z" fill="${petalFill}" stroke="${strokeCol}" stroke-width="0.9"/>
        <path d="M0 3 C-6 13, 6 13, 0 3 Z" fill="${petalFill}" stroke="${strokeCol}" stroke-width="0.9"/>
        <circle cx="0" cy="0" r="3.6" fill="${centerFill}" stroke="${strokeCol}" stroke-width="0.8"/>
        <circle cx="-0.9" cy="-0.9" r="1" fill="#fff6d6"/>
      </g>
    `;
  }

  function renderFolkLeaf(x, y, rot, scale = 1) {
    return `
      <g transform="translate(${x} ${y}) rotate(${rot}) scale(${scale})">
        <path d="M0 0 C5 -7, 13 -7, 17 0 C13 7, 5 7, 0 0 Z" fill="#d9a54a" stroke="#754c12" stroke-width="0.8"/>
        <path d="M1 0 L15 0" stroke="#754c12" stroke-width="0.7"/>
      </g>
    `;
  }

  function renderPatternSvg(patternId, scarf) {
    if (patternId === 'daisies') {
      // Пышный народный букет как на референсе
      return `
        ${renderFolkLeaf(33, 94, -142, 0.88)}
        ${renderFolkLeaf(67, 94, -38, 0.88)}
        ${renderFolkLeaf(42, 121, 130, 0.85)}
        ${renderFolkLeaf(58, 121, 50, 0.85)}
        ${renderFolkFlower(50, 91, 1.05, '#e8bc68', scarf.floral, scarf.dark)}
        ${renderFolkFlower(39, 108, 0.96, scarf.floral, '#f5c749', scarf.dark)}
        ${renderFolkFlower(61, 108, 0.96, scarf.floral, '#f5c749', scarf.dark)}
        <circle cx="29" cy="103" r="2.3" fill="#e8bc68" stroke="${scarf.dark}" stroke-width="0.6"/>
        <circle cx="71" cy="103" r="2.3" fill="#e8bc68" stroke="${scarf.dark}" stroke-width="0.6"/>
      `;
    }

    if (patternId === 'berries') {
      return `
        ${renderFolkLeaf(36, 92, -145, 0.95)}
        ${renderFolkLeaf(64, 92, -35, 0.95)}
        <path d="M35 113 Q50 84 65 113" stroke="#1e7d43" stroke-width="2.1" fill="none"/>
        <circle cx="50" cy="95" r="5.6" fill="#d6202c" stroke="#730d15" stroke-width="1"/>
        <circle cx="40" cy="105" r="5.6" fill="#e02835" stroke="#730d15" stroke-width="1"/>
        <circle cx="60" cy="105" r="5.6" fill="#e02835" stroke="#730d15" stroke-width="1"/>
        <circle cx="50" cy="113" r="5.8" fill="#c91824" stroke="#730d15" stroke-width="1"/>
        <circle cx="48.5" cy="93.2" r="1.4" fill="#ffd2d6"/>
        <circle cx="38.5" cy="103.2" r="1.4" fill="#ffd2d6"/>
        <circle cx="58.5" cy="103.2" r="1.4" fill="#ffd2d6"/>
        <circle cx="48.5" cy="111.2" r="1.4" fill="#ffd2d6"/>
      `;
    }

    if (patternId === 'dots') {
      return `
        <circle cx="50" cy="87" r="5" fill="${scarf.fill}" stroke="${scarf.dark}" stroke-width="1"/>
        <circle cx="36" cy="98" r="4.8" fill="#e3a829" stroke="${scarf.dark}" stroke-width="1"/>
        <circle cx="64" cy="98" r="4.8" fill="#e3a829" stroke="${scarf.dark}" stroke-width="1"/>
        <circle cx="50" cy="103" r="5.5" fill="${scarf.fill}" stroke="${scarf.dark}" stroke-width="1"/>
        <circle cx="39" cy="115" r="4.6" fill="${scarf.fill}" stroke="${scarf.dark}" stroke-width="1"/>
        <circle cx="61" cy="115" r="4.6" fill="${scarf.fill}" stroke="${scarf.dark}" stroke-width="1"/>
        <circle cx="50" cy="103" r="1.8" fill="#fff6d6"/>
      `;
    }

    // swirls — хохломские золотые завитки
    return `
      <path d="M50 84 C36 86, 33 102, 43 107 C50 110, 50 99, 44 98" stroke="#c88612" stroke-width="2.6" fill="none" stroke-linecap="round"/>
      <path d="M50 84 C64 86, 67 102, 57 107 C50 110, 50 99, 56 98" stroke="#c88612" stroke-width="2.6" fill="none" stroke-linecap="round"/>
      <path d="M36 116 C42 108, 58 108, 64 116" stroke="${scarf.dark}" stroke-width="2.2" fill="none" stroke-linecap="round"/>
      <circle cx="50" cy="85" r="3" fill="${scarf.fill}" stroke="${scarf.dark}" stroke-width="0.9"/>
      <circle cx="37" cy="115" r="2.4" fill="#d9a12b"/>
      <circle cx="63" cy="115" r="2.4" fill="#d9a12b"/>
    `;
  }

  function renderItemSvg(itemId, scarf) {
    if (itemId === 'apple') {
      return `
        <g transform="translate(76 92)">
          <path d="M0 -7 L3 -13" stroke="#5c3318" stroke-width="2" stroke-linecap="round"/>
          <ellipse cx="4.5" cy="-10.5" rx="4.2" ry="2.2" fill="#2d994e" transform="rotate(-22 4.5 -10.5)"/>
          <circle cx="0" cy="0" r="8.5" fill="#d92b2b" stroke="#6e1111" stroke-width="1.2"/>
          <circle cx="-2.8" cy="-2.8" r="2.3" fill="#ffb3b3"/>
        </g>
      `;
    }

    if (itemId === 'balalaika') {
      return `
        <g transform="translate(76 99) rotate(-25)">
          <line x1="0" y1="-25" x2="0" y2="-5" stroke="#633a17" stroke-width="3.2" stroke-linecap="round"/>
          <rect x="-3" y="-26" width="6" height="4" rx="1" fill="#4f2c10"/>
          <polygon points="0,-7 -11,12 11,12" fill="#dc993e" stroke="#6e4112" stroke-width="1.3" stroke-linejoin="round"/>
          <circle cx="0" cy="4.5" r="2.4" fill="#4f2c10"/>
          <line x1="-1.5" y1="-22" x2="-1.5" y2="9" stroke="#fff3d1" stroke-width="0.6"/>
          <line x1="1.5" y1="-22" x2="1.5" y2="9" stroke="#fff3d1" stroke-width="0.6"/>
        </g>
      `;
    }

    if (itemId === 'wreath') {
      return `
        <g>
          <path d="M31 23 Q50 10 69 23" stroke="#1e8745" stroke-width="4.5" fill="none" stroke-linecap="round"/>
          <circle cx="36" cy="19" r="3.6" fill="#f3c62f" stroke="#755306" stroke-width="0.8"/>
          <circle cx="50" cy="15" r="4.2" fill="#de2a38" stroke="#6e0e16" stroke-width="0.8"/>
          <circle cx="64" cy="19" r="3.6" fill="#f3c62f" stroke="#755306" stroke-width="0.8"/>
          <circle cx="50" cy="15" r="1.4" fill="#fff3c4"/>
        </g>
      `;
    }

    // ribbon — пышная атласная лента с бантом сбоку платка
    return `
      <g>
        <path d="M62 63 Q75 68 78 86" stroke="${scarf.fill}" stroke-width="5" fill="none" stroke-linecap="round"/>
        <path d="M62 63 Q75 68 78 86" stroke="#f5c642" stroke-width="1.3" fill="none" stroke-linecap="round"/>
        <circle cx="61" cy="63" r="3.4" fill="#f4be32" stroke="#7d5307" stroke-width="1"/>
      </g>
    `;
  }

  function renderMatryoshkaSvg(spec, opts = {}) {
    const w = opts.width || spec.size.width;
    const h = opts.height || spec.size.height;
    const bodyPath =
      'M50 9 C69 9, 77 23, 75 43 C74 52, 84 62, 86 88 C88 112, 80 125, 75 129 L76 135 C76 139, 24 139, 24 135 L25 129 C20 125, 12 112, 14 88 C16 62, 26 52, 25 43 C23 23, 31 9, 50 9 Z';
    const uid = `mclip-${spec.id}-${Math.random().toString(36).slice(2, 7)}`;

    return `
      <svg viewBox="0 0 100 144" width="${w}" height="${h}" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
        <defs>
          <radialGradient id="${uid}-face" cx="50%" cy="46%" r="55%">
            <stop offset="0%" stop-color="#ffeadd"/>
            <stop offset="82%" stop-color="#fbd9c4"/>
            <stop offset="100%" stop-color="#f2c4a8"/>
          </radialGradient>
          <radialGradient id="${uid}-blush" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stop-color="#eb7874" stop-opacity="0.65"/>
            <stop offset="100%" stop-color="#eb7874" stop-opacity="0"/>
          </radialGradient>
          <clipPath id="${uid}-top">
            <rect x="0" y="0" width="100" height="72"/>
          </clipPath>
          <clipPath id="${uid}-bottom">
            <rect x="0" y="71.5" width="100" height="74"/>
          </clipPath>
        </defs>

        <!-- Нижняя половина матрёшки -->
        <g clip-path="url(#${uid}-bottom)">
          <path d="${bodyPath}" fill="${spec.scarf.fill}" stroke="${spec.scarf.dark}" stroke-width="2.2"/>
          <!-- Донышко с золотой строчкой как на референсе -->
          <path d="M24 130 Q50 135 76 130" stroke="#f0c45d" stroke-width="1.8" fill="none" stroke-dasharray="2.5 2"/>
          <path d="M25 135 Q50 140 75 135" stroke="#f0c45d" stroke-width="1.3" fill="none"/>

          <!-- Кремовый фартук / сарафан с волнистой каймой -->
          <path d="M27 72 C19 88, 22 121, 50 126 C78 121, 81 88, 73 72 Z" fill="${spec.scarf.apron}" stroke="#d69c36" stroke-width="1.8"/>
          <path d="M29 74 C22 89, 25 118, 50 123 C75 118, 78 89, 71 74 Z" fill="none" stroke="${spec.scarf.dark}" stroke-width="0.9" stroke-dasharray="3 2.5"/>

          <!-- Рукава и ручки по бокам -->
          <path d="M22 72 C16 80, 16 90, 20 96 L26 94 C24 88, 24 80, 28 73 Z" fill="${spec.scarf.apron}" stroke="${spec.scarf.dark}" stroke-width="1.2"/>
          <path d="M78 72 C84 80, 84 90, 80 96 L74 94 C76 88, 76 80, 72 73 Z" fill="${spec.scarf.apron}" stroke="${spec.scarf.dark}" stroke-width="1.2"/>
          <rect x="19" y="92" width="7" height="3" rx="1" fill="${spec.scarf.fill}" stroke="${spec.scarf.dark}" stroke-width="0.8"/>
          <rect x="74" y="92" width="7" height="3" rx="1" fill="${spec.scarf.fill}" stroke="${spec.scarf.dark}" stroke-width="0.8"/>
          <circle cx="22.5" cy="98" r="3.4" fill="#fcdcc7" stroke="${spec.scarf.dark}" stroke-width="0.9"/>
          <circle cx="77.5" cy="98" r="3.4" fill="#fcdcc7" stroke="${spec.scarf.dark}" stroke-width="0.9"/>

          <!-- Орнамент фартука -->
          ${renderPatternSvg(spec.pattern.id, spec.scarf)}

          <!-- Детали по бокам (если балалайка или яблоко) -->
          ${spec.item.id === 'balalaika' || spec.item.id === 'apple' ? renderItemSvg(spec.item.id, spec.scarf) : ''}
        </g>

        <!-- Верхняя половина (плавно приподнимается при наведении) -->
        <g class="doll-top-half" clip-path="url(#${uid}-top)">
          <path d="${bodyPath}" fill="${spec.scarf.fill}" stroke="${spec.scarf.dark}" stroke-width="2.2"/>

          <!-- Узоры на краях платка слева и справа как на референсе -->
          <path d="M22 48 Q26 57 32 62 M24 56 Q27 62 33 65" stroke="#f0c45d" stroke-width="1.4" fill="none" stroke-linecap="round"/>
          <path d="M78 48 Q74 57 68 62 M76 56 Q73 62 67 65" stroke="#f0c45d" stroke-width="1.4" fill="none" stroke-linecap="round"/>

          <!-- Лицо -->
          <ellipse cx="50" cy="40" rx="19" ry="20.5" fill="url(#${uid}-face)" stroke="${spec.scarf.dark}" stroke-width="1.4"/>

          <!-- Золотые кудри / чёлка пробором по центру -->
          <path d="M31 39 C31 21, 47 17, 50 22 C45 27, 36 33, 31 39 Z" fill="#cb7d34" stroke="#784214" stroke-width="1"/>
          <path d="M69 39 C69 21, 53 17, 50 22 C55 27, 64 33, 69 39 Z" fill="#cb7d34" stroke="#784214" stroke-width="1"/>
          <path d="M34 32 Q41 25 48 24 M66 32 Q59 25 52 24" stroke="#f0b667" stroke-width="1" fill="none"/>

          <!-- Брови -->
          <path d="M37 33 Q42 30.5 46.5 32.5" stroke="#754114" stroke-width="1.2" stroke-linecap="round" fill="none"/>
          <path d="M53.5 32.5 Q58 30.5 63 33" stroke="#754114" stroke-width="1.2" stroke-linecap="round" fill="none"/>

          <!-- Выразительные глаза -->
          <ellipse cx="42" cy="37.5" rx="4.2" ry="2.7" fill="#ffffff" stroke="#2c1b12" stroke-width="0.9"/>
          <ellipse cx="58" cy="37.5" rx="4.2" ry="2.7" fill="#ffffff" stroke="#2c1b12" stroke-width="0.9"/>
          <circle cx="42.2" cy="37.5" r="2.3" fill="#2c75a8"/>
          <circle cx="58.2" cy="37.5" r="2.3" fill="#2c75a8"/>
          <circle cx="42.2" cy="37.5" r="1.2" fill="#17110d"/>
          <circle cx="58.2" cy="37.5" r="1.2" fill="#17110d"/>
          <circle cx="43.1" cy="36.8" r="0.7" fill="#ffffff"/>
          <circle cx="59.1" cy="36.8" r="0.7" fill="#ffffff"/>

          <!-- Носик и алые губки бантиком -->
          <path d="M48.5 44 Q50 45.2 51.5 44" stroke="#bd7f5e" stroke-width="1" stroke-linecap="round" fill="none"/>
          <path d="M46 49.5 Q48.2 47.8 50 49 Q51.8 47.8 54 49.5 Q50 53.2 46 49.5 Z" fill="#cf2c32" stroke="#781316" stroke-width="0.7"/>

          <!-- Румянец -->
          <circle cx="37.5" cy="44" r="5" fill="url(#${uid}-blush)"/>
          <circle cx="62.5" cy="44" r="5" fill="url(#${uid}-blush)"/>

          <!-- Бант и узел платка под подбородком -->
          <path d="M47 61 L35 66 L39 71 L49 64 Z" fill="${spec.scarf.shade}" stroke="${spec.scarf.dark}" stroke-width="1.2" stroke-linejoin="round"/>
          <path d="M53 61 L65 66 L61 71 L51 64 Z" fill="${spec.scarf.shade}" stroke="${spec.scarf.dark}" stroke-width="1.2" stroke-linejoin="round"/>
          <circle cx="50" cy="61.5" r="4.2" fill="${spec.scarf.fill}" stroke="${spec.scarf.dark}" stroke-width="1.4"/>

          ${spec.item.id === 'wreath' || spec.item.id === 'ribbon' ? renderItemSvg(spec.item.id, spec.scarf) : ''}
        </g>

        <!-- Мягкий деревянный шов -->
        <path d="M16 72 Q50 75 84 72" stroke="rgba(45, 22, 10, 0.24)" stroke-width="1.1" fill="none"/>
      </svg>
    `;
  }

  window.MatryoshkaApp = window.MatryoshkaApp || {};
  window.MatryoshkaApp.catalog = {
    SIZES,
    SCARFS,
    PATTERNS,
    ITEMS,
    CATALOG,
    renderMatryoshkaSvg,
  };
})();
