import {
  initPage, loadVocabulary, loadCategories, LEVELS, LEVEL_NAMES,
  faNum, escapeHTML, icon, speakerButton, shuffle, showLoadError, getQuery,
} from './core.js';

initPage();

const els = {
  level: document.getElementById('builder-level'),
  category: document.getElementById('builder-category'),
  newBtn: document.getElementById('builder-new'),
  card: document.getElementById('builder-card'),
  error: document.getElementById('builder-error'),
  live: document.getElementById('builder-live'),
  stats: document.getElementById('builder-stats'),
};

const query = getQuery();

const state = {
  all: [],
  level: LEVELS.includes(query.get('level')) ? query.get('level') : '',
  category: '',
  pool: [],
  original: [],
  placed: [],
  available: [],
  solved: false,
  revealed: false,
  done: 0,
  correct: 0,
  total: 0,
};

function announce(text) {
  if (els.live) els.live.textContent = text;
}

function candidates() {
  return state.all.filter((e) => {
    if (state.level && e.level !== state.level) return false;
    if (state.category && !e.categories.includes(state.category)) return false;
    const tokens = e.example.trim().split(/\s+/);
    return tokens.length >= 4 && tokens.length <= 11;
  });
}

function setupControls(cats) {
  if (els.level) {
    els.level.innerHTML = ['<option value="">همهٔ سطح‌ها</option>']
      .concat(LEVELS.map((l) => `<option value="${l}">${l} — ${LEVEL_NAMES[l]}</option>`))
      .join('');
    els.level.value = state.level;
  }
  if (els.category) {
    els.category.innerHTML = ['<option value="">همهٔ موضوع‌ها</option>']
      .concat(cats.map((c) => `<option value="${escapeHTML(c.en)}">${escapeHTML(c.fa)}</option>`))
      .join('');
    const cat = query.get('category');
    if (cats.some((c) => c.en === cat)) state.category = cat;
    els.category.value = state.category;
  }
}

function updateStats() {
  if (!els.stats) return;
  els.stats.textContent = state.total
    ? `در این جلسه: ${faNum(state.correct)} جملهٔ درست از ${faNum(state.total)} جمله‌ای که بررسی کرده‌ای.`
    : 'هنوز جمله‌ای نساخته‌ای. اولین جمله را کامل کن!';
}

function pickSentence() {
  const list = candidates();
  if (!list.length) {
    state.original = [];
    els.card.innerHTML = `
      <div class="state-box">
        <div class="state-box__icon">${icon('sentence')}</div>
        <h2>برای این ترکیب جمله‌ای نیست</h2>
        <p>سطح یا موضوع دیگری را انتخاب کن تا جمله‌های تازه ساخته شوند.</p>
      </div>`;
    return;
  }
  let entry = list[Math.floor(Math.random() * list.length)];
  if (list.length > 1 && state.pool.length === 1 && state.pool[0].id === entry.id) {
    entry = list.find((e) => e.id !== entry.id) || entry;
  }
  state.pool = [entry];

  const tokens = entry.example.trim().split(/\s+/);
  state.original = tokens.map((text, i) => ({ key: `${i}-${text}`, text }));
  let shuffled = shuffle(state.original);
  // Make sure the starting order is not already the correct answer.
  for (let tries = 0; tries < 5 && shuffled.every((t, i) => t.text === state.original[i].text); tries += 1) {
    shuffled = shuffle(state.original);
  }
  if (shuffled.every((t, i) => t.text === state.original[i].text)) {
    shuffled = [...shuffled.slice(1), shuffled[0]];
  }
  state.available = shuffled;
  state.placed = [];
  state.solved = false;
  state.revealed = false;
  render();
}

function render() {
  const entry = state.pool[0];
  if (!entry) return;

  if (els.stats) updateStats();

  els.card.innerHTML = `
    <div class="builder-prompt">
      <span class="quiz-type">${icon('sentence')} جمله‌سازی</span>
      <span class="badge badge--level badge--${entry.level.toLowerCase()}">${entry.level}</span>
    </div>
    <p class="builder-label">این جمله را به انگلیسی بساز:</p>
    <p class="builder-fa">${escapeHTML(entry.exampleFa)}</p>

    <span class="builder-label" style="margin-top:18px">جملهٔ تو</span>
    <div class="drop-zone" id="builder-drop" aria-live="polite"></div>

    <span class="builder-label" style="margin-top:18px">کلمه‌های در دسترس (برای برداشتن کلیک کن)</span>
    <div class="word-pool" id="builder-pool"></div>

    <div class="builder-actions">
      <button type="button" class="btn btn--primary" id="builder-check"${state.solved || state.revealed ? ' disabled' : ''}>${icon('check')} بررسی پاسخ</button>
      <button type="button" class="btn btn--ghost" id="builder-clear"${state.solved || state.revealed ? ' disabled' : ''}>${icon('refresh')} پاک کردن</button>
      <button type="button" class="btn btn--ghost" id="builder-reveal"${state.solved || state.revealed ? ' disabled' : ''}>نمایش پاسخ</button>
      <button type="button" class="btn btn--soft" id="builder-next">جملهٔ بعدی ${icon('arrow-left')}</button>
    </div>
    <div id="builder-feedback" aria-live="polite"></div>
  `;

  const drop = els.card.querySelector('#builder-drop');
  const pool = els.card.querySelector('#builder-pool');

  state.placed.forEach((token, idx) => {
    if (idx) drop.appendChild(document.createTextNode(' '));
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'word-chip word-chip--placed';
    b.textContent = token.text;
    b.setAttribute('lang', 'en');
    b.setAttribute('dir', 'ltr');
    b.setAttribute('aria-label', `برداشتن ${token.text} از جایگاه ${idx + 1}`);
    b.disabled = state.solved || state.revealed;
    b.addEventListener('click', () => unplace(idx));
    drop.appendChild(b);
  });

  state.available.forEach((token) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'word-chip';
    b.textContent = token.text;
    b.setAttribute('lang', 'en');
    b.setAttribute('dir', 'ltr');
    b.setAttribute('aria-label', `افزودن ${token.text} به جمله`);
    b.disabled = state.solved || state.revealed;
    b.addEventListener('click', () => place(token));
    pool.appendChild(b);
  });

  if (state.solved) drop.classList.add('is-correct');
  if (state.revealed) {
    drop.innerHTML = '';
    state.original.forEach((token) => {
      const span = document.createElement('span');
      span.className = 'word-chip word-chip--placed';
      span.textContent = token.text;
      span.setAttribute('lang', 'en');
      span.setAttribute('dir', 'ltr');
      drop.appendChild(span);
    });
    drop.classList.add('is-correct');
  }

  const checkBtn = els.card.querySelector('#builder-check');
  const clearBtn = els.card.querySelector('#builder-clear');
  const revealBtn = els.card.querySelector('#builder-reveal');
  const nextBtn = els.card.querySelector('#builder-next');

  checkBtn.addEventListener('click', checkAnswer);
  clearBtn.addEventListener('click', clearAnswer);
  revealBtn.addEventListener('click', revealAnswer);
  nextBtn.addEventListener('click', () => {
    pickSentence();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  });

  if (state.solved || state.revealed) renderAnswer(entry);
  else if (!state.placed.length) checkBtn.disabled = false;
}

function renderAnswer(entry) {
  const box = els.card.querySelector('#builder-feedback');
  box.innerHTML = `
    <div class="builder-answer">
      <div class="builder-answer__en">
        <span lang="en" dir="ltr">${escapeHTML(entry.example)}</span>
        ${speakerButton(entry.example, 'تلفظ جملهٔ درست')}
      </div>
      <p class="builder-answer__fa">${escapeHTML(entry.exampleFa)}</p>
    </div>`;
}

function place(token) {
  if (state.solved || state.revealed) return;
  state.available = state.available.filter((t) => t.key !== token.key);
  state.placed.push(token);
  render();
}

function unplace(index) {
  if (state.solved || state.revealed) return;
  const [token] = state.placed.splice(index, 1);
  if (token) state.available.push(token);
  render();
}

function clearAnswer() {
  if (state.solved || state.revealed) return;
  state.available = [...state.placed, ...state.available];
  state.placed = [];
  render();
}

function feedbackBox(kind, title, text) {
  const box = els.card.querySelector('#builder-feedback');
  if (!box) return;
  const answer = box.querySelector('.builder-answer')?.outerHTML || '';
  box.innerHTML = `
    <div class="feedback ${kind}">
      <p class="feedback__title">${icon(kind === 'feedback--ok' ? 'check' : 'x')} ${escapeHTML(title)}</p>
      <div class="feedback__body">${escapeHTML(text)}</div>
    </div>${answer}`;
}

function checkAnswer() {
  const entry = state.pool[0];
  if (!entry || state.solved || state.revealed) return;
  if (state.available.length > 0) {
    feedbackBox('feedback--bad', 'هنوز همهٔ کلمه‌ها را نچیده‌ای', 'کلمه‌های باقی‌مانده را هم به جمله اضافه کن.');
    announce('همهٔ کلمه‌ها را نچیده‌ای.');
    return;
  }
  const attempt = state.placed.map((t) => t.text).join(' ');
  const correctText = state.original.map((t) => t.text).join(' ');
  const isRight = attempt === correctText;

  state.total += 1;
  if (isRight) {
    state.correct += 1;
    state.solved = true;
  }
  updateStats();

  const drop = els.card.querySelector('#builder-drop');
  if (isRight) {
    render();
    feedbackBox('feedback--ok', 'درست است! جمله را کامل ساختی.', 'حالا جمله را با صدای بلند بخوان و تلفظ را گوش کن.');
    announce('درست است! جمله را کامل ساختی.');
  } else {
    if (drop) drop.classList.add('is-wrong');
    feedbackBox('feedback--bad', 'هنوز درست نیست', 'جای بعضی کلمه‌ها عوض شده است. دوباره امتحان کن یا پاسخ درست را ببین.');
    announce('هنوز درست نیست.');
  }
}

function revealAnswer() {
  const entry = state.pool[0];
  if (!entry || state.solved || state.revealed) return;
  state.revealed = true;
  state.total += 1;
  updateStats();
  render();
  feedbackBox('feedback--bad', 'پاسخ درست', 'جمله را یک بار دیگر بخوان و ترتیب کلمه‌ها را به یاد بسپار.');
  announce('پاسخ درست نمایش داده شد.');
}

function wire() {
  if (els.level) {
    els.level.addEventListener('change', () => {
      state.level = els.level.value;
      pickSentence();
    });
  }
  if (els.category) {
    els.category.addEventListener('change', () => {
      state.category = els.category.value;
      pickSentence();
    });
  }
  if (els.newBtn) els.newBtn.addEventListener('click', () => pickSentence());
}

async function boot() {
  try {
    const [all, cats] = await Promise.all([loadVocabulary(), loadCategories()]);
    state.all = all;
    setupControls(cats);
    wire();
    pickSentence();
  } catch (err) {
    console.error(err);
    showLoadError(els.error, boot);
  }
}

boot();
