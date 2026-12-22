import {
  initPage, loadVocabulary, loadCategories, LEVELS, LEVEL_NAMES, POS_FA,
  faNum, normalize, escapeHTML, icon, filterVocabulary, wordCardHTML,
  showLoadError, getQuery, route, posLabel,
} from './core.js';

initPage();

const els = {
  q: document.getElementById('vocab-q'),
  clear: document.getElementById('vocab-clear'),
  levelChips: document.getElementById('vocab-level-chips'),
  category: document.getElementById('vocab-category'),
  pos: document.getElementById('vocab-pos'),
  sort: document.getElementById('vocab-sort'),
  count: document.getElementById('vocab-count'),
  reset: document.getElementById('vocab-reset'),
  grid: document.getElementById('vocab-grid'),
  more: document.getElementById('vocab-more'),
  moreWrap: document.getElementById('vocab-more-wrap'),
  empty: document.getElementById('vocab-empty'),
  loading: document.getElementById('vocab-loading'),
  error: document.getElementById('vocab-error'),
};

const PAGE_SIZE = 24;
const query = getQuery();

const state = {
  q: query.get('q') || '',
  level: LEVELS.includes(query.get('level')) ? query.get('level') : '',
  category: query.get('category') || '',
  pos: query.get('pos') || '',
  sort: ['az', 'za', 'level'].includes(query.get('sort')) ? query.get('sort') : 'az',
  limit: PAGE_SIZE,
};

let allWords = [];
let filtered = [];

function syncQuery() {
  try {
    const params = new URLSearchParams();
    if (state.q) params.set('q', state.q);
    if (state.level) params.set('level', state.level);
    if (state.category) params.set('category', state.category);
    if (state.pos) params.set('pos', state.pos);
    if (state.sort !== 'az') params.set('sort', state.sort);
    const qs = params.toString();
    const next = window.location.pathname + (qs ? `?${qs}` : '') + window.location.hash;
    window.history.replaceState(null, '', next);
  } catch {
    /* history API unavailable: filtering still works */
  }
}

function anyFilterActive() {
  return Boolean(state.q || state.level || state.category || state.pos || state.sort !== 'az');
}

function buildLevelChips() {
  const items = [{ value: '', label: 'همهٔ سطح‌ها' }, ...LEVELS.map((lv) => ({ value: lv, label: `${lv} — ${LEVEL_NAMES[lv]}` }))];
  els.levelChips.innerHTML = items
    .map((item) => `<button type="button" class="chip" data-level="${item.value}" aria-pressed="${state.level === item.value}">${item.label}</button>`)
    .join('');
}

function buildSelects() {
  if (els.category) {
    const opts = ['<option value="">همهٔ موضوع‌ها</option>']
      .concat(loadCategories.cache.map((c) => `<option value="${escapeHTML(c.en)}">${escapeHTML(c.fa)}</option>`));
    els.category.innerHTML = opts.join('');
    if (loadCategories.cache.some((c) => c.en === state.category)) els.category.value = state.category;
    else state.category = '';
  }

  if (els.pos) {
    const used = [...new Set(allWords.map((e) => e.partOfSpeech))];
    const order = Object.keys(POS_FA);
    used.sort((a, b) => order.indexOf(a) - order.indexOf(b));
    els.pos.innerHTML = ['<option value="">همهٔ نقش‌های دستوری</option>']
      .concat(used.map((p) => `<option value="${escapeHTML(p)}">${escapeHTML(posLabel(p))}</option>`))
      .join('');
    if (used.includes(state.pos)) els.pos.value = state.pos;
    else state.pos = '';
  }

  if (els.sort) els.sort.value = state.sort;
}

function render() {
  filtered = filterVocabulary(allWords, state);
  const total = filtered.length;
  const shown = filtered.slice(0, state.limit);

  if (els.count) {
    els.count.innerHTML = state.q
      ? `<strong>${faNum(total)}</strong> واژه برای «${escapeHTML(state.q)}» پیدا شد`
      : `<strong>${faNum(total)}</strong> واژه در دسترس است`;
  }

  if (els.grid) {
    els.grid.innerHTML = shown.map((entry) => wordCardHTML(entry)).join('');
    els.grid.hidden = total === 0;
  }

  if (els.empty) {
    els.empty.hidden = total !== 0;
    if (total === 0) {
      els.empty.innerHTML = `
        <div class="state-box">
          <div class="state-box__icon">${icon('search')}</div>
          <h2>واژه‌ای با این مشخصات پیدا نشد</h2>
          <p>عبارت جست‌وجو را کوتاه‌تر کن یا فیلترها را تغییر بده. می‌توانی همهٔ فیلترها را پاک کنی و دوباره شروع کنی.</p>
          <button type="button" class="btn btn--primary" data-reset-all>پاک کردن فیلترها</button>
        </div>`;
      const btn = els.empty.querySelector('[data-reset-all]');
      if (btn) btn.addEventListener('click', resetAll);
    }
  }

  if (els.moreWrap && els.more) {
    const remaining = total - shown.length;
    els.moreWrap.hidden = remaining <= 0;
    els.more.textContent = remaining > 0 ? `نمایش ${faNum(Math.min(PAGE_SIZE, remaining))} واژهٔ بعدی (${faNum(remaining)} واژهٔ دیگر)` : '';
  }

  if (els.reset) els.reset.hidden = !anyFilterActive();
  syncQuery();
}

function resetAll() {
  state.q = '';
  state.level = '';
  state.category = '';
  state.pos = '';
  state.sort = 'az';
  state.limit = PAGE_SIZE;
  if (els.q) els.q.value = '';
  if (els.category) els.category.value = '';
  if (els.pos) els.pos.value = '';
  if (els.sort) els.sort.value = 'az';
  buildLevelChips();
  render();
  if (els.q) els.q.focus();
}

function debounce(fn, ms) {
  let t;
  return (...args) => {
    clearTimeout(t);
    t = setTimeout(() => fn(...args), ms);
  };
}

function wire() {
  if (els.q) {
    els.q.value = state.q;
    const onInput = debounce(() => {
      state.q = els.q.value.trim();
      state.limit = PAGE_SIZE;
      render();
    }, 160);
    els.q.addEventListener('input', onInput);
    // Also react immediately to the native clear button / Enter
    els.q.addEventListener('search', () => {
      state.q = els.q.value.trim();
      state.limit = PAGE_SIZE;
      render();
    });
  }

  if (els.clear) {
    els.clear.hidden = !state.q;
    els.clear.addEventListener('click', () => {
      if (els.q) {
        els.q.value = '';
        els.q.focus();
      }
      state.q = '';
      state.limit = PAGE_SIZE;
      els.clear.hidden = true;
      render();
    });
    if (els.q) els.q.addEventListener('input', () => { els.clear.hidden = !els.q.value; });
  }

  if (els.levelChips) {
    els.levelChips.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-level]');
      if (!btn) return;
      state.level = btn.dataset.level;
      state.limit = PAGE_SIZE;
      els.levelChips.querySelectorAll('[data-level]').forEach((b) => b.setAttribute('aria-pressed', String(b === btn)));
      render();
    });
  }

  if (els.category) {
    els.category.addEventListener('change', () => {
      state.category = els.category.value;
      state.limit = PAGE_SIZE;
      render();
    });
  }

  if (els.pos) {
    els.pos.addEventListener('change', () => {
      state.pos = els.pos.value;
      state.limit = PAGE_SIZE;
      render();
    });
  }

  if (els.sort) {
    els.sort.addEventListener('change', () => {
      state.sort = els.sort.value;
      state.limit = PAGE_SIZE;
      render();
    });
  }

  if (els.more) {
    els.more.addEventListener('click', () => {
      state.limit += PAGE_SIZE;
      render();
      const cards = els.grid.querySelectorAll('.word-card');
      const target = cards[Math.max(0, cards.length - PAGE_SIZE)];
      if (target) {
        target.setAttribute('tabindex', '-1');
        target.focus({ preventScroll: true });
        target.scrollIntoView({ block: 'center', behavior: 'smooth' });
      }
    });
  }

  if (els.reset) els.reset.addEventListener('click', resetAll);
}

async function boot() {
  try {
    const [all, cats] = await Promise.all([loadVocabulary(), loadCategories()]);
    allWords = all;
    loadCategories.cache = cats;
    if (els.loading) els.loading.hidden = true;
    buildLevelChips();
    buildSelects();
    wire();
    render();
  } catch (err) {
    console.error(err);
    if (els.loading) els.loading.hidden = true;
    showLoadError(els.error, boot);
  }
}

boot();
