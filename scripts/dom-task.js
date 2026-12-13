(() => {
  'use strict';

  // Общие для всех вариантов массивы латинских высказываний и их переводов
  const latinPhrases = [
    'Consuetudo est altera natura',
    'Nota bene',
    'Nulla calamitas sola',
    'Per aspera ad astra',
    'Pecunia non olet',
    'Historia est magistra vitae',
  ];

  const russianPhrases = [
    'Привычка - вторая натура',
    'Заметьте хорошо!',
    'Беда не приходит одна',
    'Через тернии к звёздам',
    'Деньги не пахнут',
    'История — учительница жизни',
  ];

  // Генератор случайных неповторяющихся фраз и счётчик нажатий для одного блока
  function createPhraseSession() {
    let availableIndices = [];
    let clickCount = 0;

    function refillAndShuffle() {
      availableIndices = latinPhrases.map((_, idx) => idx);
      for (let i = availableIndices.length - 1; i > 0; i -= 1) {
        const j = Math.floor(Math.random() * (i + 1));
        [availableIndices[i], availableIndices[j]] = [availableIndices[j], availableIndices[i]];
      }
    }

    function reset() {
      clickCount = 0;
      refillAndShuffle();
    }

    function next() {
      if (availableIndices.length === 0) {
        alert('Фразы закончились');
        return null;
      }

      const index = clickCount;
      clickCount += 1;

      const phraseIndex = availableIndices.pop();
      // Чётное нажатие (2, 4, ...) -> class1; нечётное (1, 3, ...) -> class2
      const rowClass = clickCount % 2 === 0 ? 'class1' : 'class2';

      return {
        orderNumber: index,
        latin: latinPhrases[phraseIndex],
        russian: russianPhrases[phraseIndex],
        rowClass,
      };
    }

    refillAndShuffle();

    return { next, reset };
  }

  // Делает все чётные строки полужирными (или снимает, если все чётные уже выделены)
  function recolorEvenRows(container) {
    const rows = Array.from(container.children);
    const evenRows = rows.filter((_, idx) => (idx + 1) % 2 === 0);

    if (evenRows.length === 0) {
      return;
    }

    const allAlreadyBold = evenRows.every((row) => row.classList.contains('is-bold-row'));
    evenRows.forEach((row) => {
      row.classList.toggle('is-bold-row', !allAlreadyBold);
    });
  }

  // Универсальная привязка кнопок «Создать», «Перекрасить» и «Очистить» к контейнеру
  function wireDomTask({ createBtnId, recolorBtnId, resetBtnId, containerId, buildElement }) {
    const createBtn = document.getElementById(createBtnId);
    const recolorBtn = document.getElementById(recolorBtnId);
    const resetBtn = document.getElementById(resetBtnId);
    const container = document.getElementById(containerId);

    if (!createBtn || !recolorBtn || !container) {
      return;
    }

    const session = createPhraseSession();

    createBtn.addEventListener('click', () => {
      const entry = session.next();
      if (!entry) {
        return;
      }
      const node = buildElement(entry);
      container.appendChild(node);
    });

    recolorBtn.addEventListener('click', () => {
      recolorEvenRows(container);
    });

    if (resetBtn) {
      resetBtn.addEventListener('click', () => {
        container.innerHTML = '';
        session.reset();
      });
    }
  }

  // Задание 1: строка таблицы с двумя столбцами (латинский, русский)
  wireDomTask({
    createBtnId: 'task4-1-create',
    recolorBtnId: 'task4-1-recolor',
    resetBtnId: 'task4-1-reset',
    containerId: 'task4-table-body',
    buildElement: ({ latin, russian, rowClass }) => {
      const tr = document.createElement('tr');
      tr.className = rowClass;

      const tdLatin = document.createElement('td');
      tdLatin.textContent = `"${latin}"`;

      const tdRussian = document.createElement('td');
      tdRussian.textContent = `"${russian}"`;

      tr.append(tdLatin, tdRussian);
      return tr;
    },
  });

  // Задание 2: тег <p> внутри <div id="rand"> с нумерованным id, подчёркнутым n=..., курсивной латынью
  wireDomTask({
    createBtnId: 'task4-2-create',
    recolorBtnId: 'task4-2-recolor',
    resetBtnId: 'task4-2-reset',
    containerId: 'rand',
    buildElement: ({ orderNumber, latin, russian, rowClass }) => {
      const p = document.createElement('p');
      p.id = `phrase-${orderNumber}`;
      p.className = rowClass;

      const num = document.createElement('u');
      num.textContent = `n=${orderNumber}`;

      const emLatin = document.createElement('em');
      emLatin.textContent = `"${latin}"`;

      const spanRussian = document.createElement('span');
      spanRussian.textContent = `"${russian}"`;

      p.append(num, ' ', emLatin, ' ', spanRussian);
      return p;
    },
  });

  // Задание 3: элемент многоуровневого списка внутри нумерованного списка в <aside>
  wireDomTask({
    createBtnId: 'task4-3-create',
    recolorBtnId: 'task4-3-recolor',
    resetBtnId: 'task4-3-reset',
    containerId: 'aside-phrases',
    buildElement: ({ latin, russian, rowClass }) => {
      const li = document.createElement('li');
      li.className = rowClass;

      const latinText = document.createTextNode(`"${latin}"`);

      const subList = document.createElement('ul');
      const subItem = document.createElement('li');
      subItem.textContent = `"${russian}"`;
      subList.appendChild(subItem);

      li.append(latinText, subList);
      return li;
    },
  });
})();
