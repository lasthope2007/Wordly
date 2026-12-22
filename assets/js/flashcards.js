import {
  initPage, loadVocabulary, loadCategories, LEVELS, LEVEL_NAMES,
  faNum, escapeHTML, icon, speakerButton, posLabel, shuffle, showLoadError, getQuery,
} from './core.js';

initPage();

const els = {
  level: document.getElementById('flash-level'),
  category: document.getElementById('flash-category'),
  shuffle: document.getElementById('flash-shuffle'),
  reset: document.getElementById('flash-reset'),
  stage: document.getElementById('flash-stage'),
  card: document.getElementById('flashcard'),
  prev: document.getElementById('flash-prev'),
  flip: document.getElementById('flash-flip'),
  next: document.getElementById('flash-next'),
  position: document.getElementById('flash-position'),
  seenText: document.getElementById('flash-seen'),
  fill: document.getElementById('flash-fill'),
  empty: document.getElementById('flash-empty'),
  error: document.getElementById('flash-error'),
  summary: document.getElementById('flash-summary'),
  live: document.getElementById('flash-live'),
};

const state = {
  all: [],
  deck: [],
  index: 0,
  flipped: false,
  seen: new Set(),
  level: '',
  category: '',
};

function announce(text) {
  if (els.live) els.live.textContent = text;
}

function applyFilters() {
  const list = state.all
    .filter((e) => (!state.level || e.level === state.level) && (!state.category || e.categories.includes(state.category)))
    .sort((a, b) => a.word.localeCompare(b.word, 'en', { sensitivity: 'base' }));
  state.deck = list;
  state.index = 0;
  state.flipped = false;
  state.seen = new Set();
  render();
}

function currentEntry() {
  return state.deck[state.index];
}

function renderCard() {
  const entry = currentEntry();
  if (!entry) return;
  state.flipped = false;
  els.card.classList.remove('is-flipped');
  if (els.flip) els.flip.textContent = 'دیدن ترجمه';
  els.card.setAttribute('aria-label', `کارت واژهٔ ${entry.word}. برای دیدن ترجمه، آن را برگردان.`);
  els.card.innerHTML = `
    <div class="flashcard__inner">
      <div class="flash-face flash-face--front">
        <div class="flash-face__badges">
          <span class="badge badge--level badge--${entry.level.toLowerCase()}">${entry.level}</span>
          <span class="badge badge--pos">${escapeHTML(posLabel(entry.partOfSpeech))}</span>
        </div>
        <div class="flash-word-row">
          <span class="flash-word" lang="en" dir="ltr">${escapeHTML(entry.word)}</span>
          ${speakerButton(entry.word, `تلفظ ${entry.word}`)}
        </div>
        <p class="flash-ipa" lang="en" dir="ltr">${escapeHTML(entry.ipa)}</p>
        <p class="flash-face__hint">برای دیدن معنی، روی کارت بزن یا کلید فاصله را فشار بده</p>
      </div>
      <div class="flash-face flash-face--back">
        <div class="flash-face__badges">
          <span class="badge badge--level badge--${entry.level.toLowerCase()}">${entry.level}</span>
          <span class="badge badge--pos">${escapeHTML(entry.categories[0] || '')}</span>
        </div>
        <p class="flash-translation">${escapeHTML(entry.translation)}</p>
        <div class="flash-example">
          <span lang="en" dir="ltr">${escapeHTML(entry.example)}</span>
          <span class="flash-fa">${escapeHTML(entry.exampleFa)}</span>
        </div>
        <p class="flash-face__hint">برای برگشتن، دوباره روی کارت بزن</p>
      </div>
    </div>`;
}

function updateProgress() {
  const total = state.deck.length;
  if (!total) return;
  const pos = state.index + 1;
  const pct = Math.round((pos / total) * 100);
  if (els.position) els.position.textContent = `کارت ${faNum(pos)} از ${faNum(total)}`;
  if (els.seenText) els.seenText.textContent = `مرورشده در این جلسه: ${faNum(state.seen.size)}`;
  if (els.fill) els.fill.style.width = `${pct}%`;
  if (els.prev) els.prev.disabled = state.index === 0;
  if (els.next) {
    els.next.disabled = state.index >= total - 1;
  }
  if (els.summary) {
    els.summary.textContent = state.seen.size
      ? `در این جلسه ${faNum(state.seen.size)} کارت را برگردانده و دیده‌ای. با بستن یا تازهسازی صفحه، این شمارش پاک میشود.`
      : 'هنوز کارتی را برنگرداندهای. با برگرداندن هر کارت، معنی آن را مرور میکنی.';
  }
}

function render() {
  const hasDeck = state.deck.length > 0;
  if (els.stage) els.stage.hidden = !hasDeck;
  if (els.empty) {
    els.empty.hidden = hasDeck;
    if (!hasDeck) {
      els.empty.innerHTML = `
        <div class="state-box">
          <div class="state-box__icon">${icon('layers')}</div>
          <h2>برای این ترکیب، کارتی نیست</h2>
          <p>سطح یا موضوع دیگری را انتخاب کن تا کارتها ساخته شوند.</p>
          <button type="button" class="btn btn--primary" data-clear-filters>نمایش همهٔ کارتها</button>
        </div>`;
      const btn = els.empty.querySelector('[data-clear-filters]');
      if (btn) {
        btn.addEventListener('click', () => {
          state.level = '';
          state.category = '';
          if (els.level) els.level.value = '';
          if (els.category) els.category.value = '';
          applyFilters();
        });
      }
      return;
    }
  }
  renderCard();
  updateProgress();
}

function flip() {
  if (!state.deck.length) return;
  state.flipped = !state.flipped;
  els.card.classList.toggle('is-flipped', state.flipped);
  const entry = currentEntry();
  if (els.flip) els.flip.textContent = state.flipped ? 'دیدن واژه' : 'دیدن ترجمه';
  if (state.flipped) {
    state.seen.add(entry.id);
    announce(`ترجمه: ${entry.translation}`);
  } else {
    announce(`روی کارت واژهٔ ${entry.word} هستی.`);
  }
  updateProgress();
}

function go(delta) {
  if (!state.deck.length) return;
  const nextIndex = state.index + delta;
  if (nextIndex < 0 || nextIndex >= state.deck.length) return;
  state.index = nextIndex;
  renderCard();
  updateProgress();
  announce(`کارت ${state.index + 1} از ${state.deck.length}: ${currentEntry().word}`);
}

function shuffleDeck() {
  if (!state.deck.length) return;
  state.deck = shuffle(state.deck);
  state.index = 0;
  state.seen = new Set();
  renderCard();
  updateProgress();
  announce('کارتها بههمریخته شدند.');
}

function wire() {
  els.card.addEventListener('click', (e) => {
    if (e.target.closest('.speak-btn')) return;
    flip();
  });
  if (els.flip) els.flip.addEventListener('click', flip);
  if (els.prev) els.prev.addEventListener('click', () => go(-1));
  if (els.next) els.next.addEventListener('click', () => go(1));
  if (els.shuffle) els.shuffle.addEventListener('click', shuffleDeck);
  if (els.reset) {
    els.reset.addEventListener('click', () => {
      state.level = '';
      state.category = '';
      if (els.level) els.level.value = '';
      if (els.category) els.category.value = '';
      applyFilters();
      announce('فیلترها پاک شد.');
    });
  }
  if (els.level) {
    els.level.addEventListener('change', () => {
      state.level = els.level.value;
      applyFilters();
    });
  }
  if (els.category) {
    els.category.addEventListener('change', () => {
      state.category = els.category.value;
      applyFilters();
    });
  }

  // Keyboard controls: Space/Enter = flip, arrows = move, R = shuffle
  document.addEventListener('keydown', (e) => {
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    const target = e.target instanceof Element ? e.target : document.body;
    const tag = (target.tagName || '').toLowerCase();
    if (tag === 'input' || tag === 'select' || tag === 'textarea') return;
    if (e.key === 'ArrowLeft') {
      e.preventDefault();
      go(1);
    } else if (e.key === 'ArrowRight') {
      e.preventDefault();
      go(-1);
    } else if (e.key === 'r' || e.key === 'R') {
      e.preventDefault();
      shuffleDeck();
    } else if ((e.key === ' ' || e.key === 'Enter') && !target.closest('button, a')) {
      e.preventDefault();
      flip();
    }
  });
}

async function boot() {
  try {
    const [all, cats] = await Promise.all([loadVocabulary(), loadCategories()]);
    state.all = all;
    if (els.level) {
      els.level.innerHTML = ['<option value="">همهٔ سطحها</option>']
        .concat(LEVELS.map((lv) => `<option value="${lv}">${lv} — ${LEVEL_NAMES[lv]}</option>`))
        .join('');
    }
    if (els.category) {
      els.category.innerHTML = ['<option value="">همهٔ موضوعها</option>']
        .concat(cats.map((c) => `<option value="${escapeHTML(c.en)}">${escapeHTML(c.fa)}</option>`))
        .join('');
    }
    const query = getQuery();
    const levelParam = query.get('level');
    const catParam = query.get('category');
    if (LEVELS.includes(levelParam)) state.level = levelParam;
    if (cats.some((c) => c.en === catParam)) state.category = catParam;
    if (els.level) els.level.value = state.level;
    if (els.category) els.category.value = state.category;
    wire();
    applyFilters();
  } catch (err) {
    console.error(err);
    showLoadError(els.error, boot);
  }
}

boot();
