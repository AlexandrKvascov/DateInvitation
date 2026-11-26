
// НАСТРОЙКИ ПРИГЛАШЕНИЯ

const CONFIG = {
  title: 'Я хочу пригласить тебя на свидание',

intro:
  'В пятницу мне приходит зарплата, а значит, ' +
  'появляется прекрасная возможность потратить ' +
  'часть денег на что-нибудь приятное.\n\n' +
  'Например, на наше совместное времяпрепровождение.\n\n' +
  'Как насчёт провести субботу вместе?',

  yesText:
    'Тогда давай выберем, чем займёмся. ' +
    'Я готов рассмотреть любые предложения.',

  maybeText:
    'Можно просто посмотреть варианты. ' +
    'Ничего выбирать прямо сейчас не обязательно. ' +
    'Я просто хочу провести с тобой время.',

  tiredTitle: 'Тогда отдыхай',

  tiredText:
    'Никаких проблем. Отдыхай, набирайся сил. ' +
    'Свидание никуда не убежит. ' +
    'Будет настроение — обязательно что-нибудь придумаем.',

  options: [
    {
      title: 'Кино',
      description:
        'Выбрать интересный фильм, купить вкусняшек ' +
        'и провести пару часов вместе.'
    },
    {
      title: 'Ресторан',
      description:
        'Сходить куда-нибудь вкусно поесть, ' +
        'поболтать и никуда не торопиться.'
    },
    {
      title: 'Музей',
      description:
        'Посмотреть что-нибудь интересное, ' +
        'красивое или совершенно необычное.'
    },
    {
      title: 'Прогулка',
      description:
        'Пройтись по городу, найти красивое место ' +
        'и просто провести время вместе.'
    },
    {
      title: 'Развлечения',
      description:
        'Бильярд, боулинг, игровые автоматы ' +
        'или что-нибудь ещё. Главное — повеселиться.'
    }
  ],

  // Google Apps Script.
  // Telegram-токен здесь не хранится.

  relayUrl:
    'https://script.google.com/macros/s/AKfycbwXrV62u8Rctxlr4KLuQP-CnAx8EUfVV2A-btrnhtOQK9LtCZqRC2Gzo0cMZjuoUOaS/exec'
};


// ВСПОМОГАТЕЛЬНЫЕ ПЕРЕМЕННЫЕ

const $ = id => document.getElementById(id);

let answer = null;
let chosen = -1;
let lastMessage = '';

const session =
  crypto.randomUUID
    ? crypto.randomUUID()
    : String(Date.now());


// ПЕРЕКЛЮЧЕНИЕ ЭКРАНОВ

function screen(id) {
  for (const item of ['welcome', 'choices', 'result']) {
    $(item).classList.toggle('hidden', item !== id);
  }

  window.scrollTo({
    top: 0,
    behavior: 'smooth'
  });
}


// ОТПРАВКА УВЕДОМЛЕНИЯ В TELEGRAM

async function notify(event, choice = '') {
  if (!CONFIG.relayUrl) {
    $('delivery').textContent =
      'Автоуведомления пока не подключены.';

    return;
  }

  try {
    await fetch(CONFIG.relayUrl, {
      method: 'POST',
      mode: 'no-cors',
      keepalive: true,

      body: new URLSearchParams({
        source: 'date-invite',
        event,
        choice,
        session
      })
    });

    $('delivery').textContent =
      'Ответ передан на отправку. ' +
      'Доставка не подтверждается браузером.';

  } catch {
    $('delivery').textContent =
      'Не удалось передать ответ. ' +
      'Его можно отправить вручную.';
  }
}


// ЭКРАН РЕЗУЛЬТАТА

function showResult(
  title,
  text,
  message,
  event,
  choice = ''
) {
  lastMessage = message;

  $('result-title').textContent = title;
  $('result-text').textContent = text;
  $('delivery').textContent = '';

  screen('result');

  notify(event, choice);
}


// ПЕРВЫЙ ОТВЕТ

function firstAnswer(value) {
  answer = value;
  chosen = -1;

  // Если Настя устала — не предлагаем выбирать
  // варианты свидания.

  if (value === 'no') {
    showResult(
      CONFIG.tiredTitle,
      CONFIG.tiredText,
      'Я устала, в этот раз не получится.',
      'no'
    );

    return;
  }

  // Тексты для двух остальных ответов.

  $('choices-text').textContent =
    value === 'yes'
      ? CONFIG.yesText
      : CONFIG.maybeText;

  // Сбрасываем предыдущий выбор.

  $('send-choice').disabled = true;
  $('option-list').replaceChildren();

  // Создаём карточки вариантов.

  CONFIG.options.forEach((item, index) => {
    const button = document.createElement('button');

    button.className = 'option';
    button.type = 'button';

    const title = document.createElement('strong');
    title.textContent = item.title;

    const description = document.createElement('span');
    description.textContent = item.description;

    button.append(title, description);

    // Выбор варианта.

    button.addEventListener('click', () => {
      chosen = index;

      document
        .querySelectorAll('.option')
        .forEach(el => {
          el.classList.toggle(
            'selected',
            el === button
          );
        });

      $('send-choice').disabled = false;
    });

    $('option-list').append(button);
  });

  screen('choices');

  // Отправляем первый ответ в Telegram.

  notify(value);
}


// НАЧАЛЬНАЯ ЗАГРУЗКА

$('title').textContent = CONFIG.title;
$('intro').textContent = CONFIG.intro;


// КНОПКИ ПЕРВОГО ЭКРАНА

$('yes').addEventListener('click', () => {
  firstAnswer('yes');
});

$('maybe').addEventListener('click', () => {
  firstAnswer('maybe');
});

$('no').addEventListener('click', () => {
  firstAnswer('no');
});
// УБЕГАЮЩИЕ КНОПКИ

const buttonsArea = document.querySelector('.buttons');

const fleeingButtons = [
  $('maybe'),
  $('no')
];

function moveButton(button, pointerX = null, pointerY = null) {
  const area = buttonsArea.getBoundingClientRect();

  const maxX = area.width - button.offsetWidth;
  const maxY = area.height - button.offsetHeight;

  const yes = $('yes');

  const currentX = button.offsetLeft;
  const currentY = button.offsetTop;

  let bestPosition = null;
  let bestDistance = -1;

  // Ищем позицию подальше от курсора
  // и от второй убегающей кнопки.

  for (let i = 0; i < 80; i++) {
    const x = Math.random() * maxX;
    const y = 75 + Math.random() * Math.max(0, maxY - 75);

    const centerX = area.left + x + button.offsetWidth / 2;
    const centerY = area.top + y + button.offsetHeight / 2;

    const overlapsYes =
      x < yes.offsetLeft + yes.offsetWidth &&
      x + button.offsetWidth > yes.offsetLeft &&
      y < yes.offsetTop + yes.offsetHeight &&
      y + button.offsetHeight > yes.offsetTop;

    if (overlapsYes) continue;

    const other = fleeingButtons.find(el => el !== button);

    const overlapsOther =
      x < other.offsetLeft + other.offsetWidth &&
      x + button.offsetWidth > other.offsetLeft &&
      y < other.offsetTop + other.offsetHeight &&
      y + button.offsetHeight > other.offsetTop;

    if (overlapsOther) continue;

    let distance = 1000;

    if (pointerX !== null && pointerY !== null) {
      distance = Math.hypot(
        centerX - pointerX,
        centerY - pointerY
      );
    }

    if (distance > bestDistance) {
      bestDistance = distance;
      bestPosition = { x, y };
    }
  }

  if (bestPosition) {
    button.style.left = `${bestPosition.x}px`;
    button.style.top = `${bestPosition.y}px`;
  }
}


// Компьютер: убегаем ещё до нажатия.

document.addEventListener('pointermove', event => {
  if (event.pointerType !== 'mouse') return;

  fleeingButtons.forEach(button => {
    const rect = button.getBoundingClientRect();

    const centerX = rect.left + rect.width / 2;
    const centerY = rect.top + rect.height / 2;

    const distance = Math.hypot(
      event.clientX - centerX,
      event.clientY - centerY
    );

    if (distance < 90) {
      moveButton(button, event.clientX, event.clientY);
    }
  });
});


// Телефон: убегаем при попытке прикосновения.

fleeingButtons.forEach(button => {

  button.addEventListener('pointerdown', event => {
    event.preventDefault();
    event.stopImmediatePropagation();

    moveButton(
      button,
      event.clientX,
      event.clientY
    );
  }, true);

  button.addEventListener('click', event => {
    event.preventDefault();
    event.stopImmediatePropagation();

    moveButton(button);
  }, true);

});

// НАВИГАЦИЯ

$('back').addEventListener('click', () => {
  screen('welcome');
});

$('restart').addEventListener('click', () => {
  screen('welcome');
});


// ПОДТВЕРЖДЕНИЕ ВЫБОРА

$('send-choice').addEventListener('click', () => {
  if (chosen < 0) return;

  const selected = CONFIG.options[chosen].title;

  const isYes = answer === 'yes';

  const message = isYes
    ? `Я выбрала вариант «${selected}».`
    : `Мне понравился вариант «${selected}», но я ещё подумаю.`;

  showResult(
    isYes
      ? 'Договорились!'
      : 'Без спешки',

    isYes
      ? `Выбран вариант: ${selected}. Я буду рад.`
      : `Вариант «${selected}» можно оставить как идею.`,

    message,
    'choice',
    selected
  );
});


// РЕЗЕРВНАЯ РУЧНАЯ ОТПРАВКА

$('manual').addEventListener('click', () => {
  if (navigator.share) {
    navigator
      .share({
        text: lastMessage
      })
      .catch(() => {});

  } else {
    const url =
      'https://t.me/share/url?url=' +
      encodeURIComponent(location.href) +
      '&text=' +
      encodeURIComponent(lastMessage);

    window.open(url, '_blank', 'noopener');
  }
});
