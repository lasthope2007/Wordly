// Shared helpers for the vocabulary learning platform.
// No persistent storage is used anywhere: all state lives in page memory only.

const root = document.documentElement;
export const IN_PAGES = (root.dataset.base || './') === '..';
export const BASE = IN_PAGES ? '../' : './';
export const LEVELS = ['A1', 'A2', 'B1', 'B2'];

export const LEVEL_NAMES = {
  A1: 'مقدماتی',
  A2: 'پایه',
  B1: 'متوسط',
  B2: 'متوسط بالا',
};

export const POS_FA = {
  noun: 'اسم',
  verb: 'فعل',
  adjective: 'صفت',
  adverb: 'قید',
  pronoun: 'ضمیر',
  preposition: 'حرف اضافه',
  conjunction: 'حرف ربط',
  determiner: 'حرف تعریف',
  interjection: 'شبه‌جمله',
  number: 'عدد',
  'modal verb': 'فعل کمکی',
  phrase: 'عبارت',
};

export function posLabel(pos) {
  return POS_FA[pos] || pos;
}

// ---------- URLs ----------
export function url(path) {
  return BASE + String(path).replace(/^\/+/, '');
}

export const ROUTES = {
  home: IN_PAGES ? '../index.html' : 'index.html',
  vocabulary: IN_PAGES ? 'vocabulary.html' : 'pages/vocabulary.html',
  word: IN_PAGES ? 'word.html' : 'pages/word.html',
  flashcards: IN_PAGES ? 'flashcards.html' : 'pages/flashcards.html',
  quiz: IN_PAGES ? 'quiz.html' : 'pages/quiz.html',
  builder: IN_PAGES ? 'sentence-builder.html' : 'pages/sentence-builder.html',
  challenges: IN_PAGES ? 'challenges.html' : 'pages/challenges.html',
  levels: IN_PAGES ? 'levels.html' : 'pages/levels.html',
  categories: IN_PAGES ? 'categories.html' : 'pages/categories.html',
};

export function route(name, params = {}) {
  const base = ROUTES[name] || ROUTES.home;
  const query = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v !== undefined && v !== null && v !== '') query.set(k, v);
  });
  const s = query.toString();
  return s ? `${base}?${s}` : base;
}

// ---------- Persian text helpers ----------
const FA_DIGITS = '۰۱۲۳۴۵۶۷۸۹';

export function faDigits(input) {
  return String(input).replace(/\d/g, (d) => FA_DIGITS[Number(d)]);
}

export function faNum(value) {
  const n = Number(value);
  if (!Number.isFinite(n)) return faDigits(value);
  const sign = n < 0 ? '−' : '';
  const grouped = Math.abs(n).toLocaleString('en-US').replace(/,/g, '٬');
  return sign + faDigits(grouped);
}

export function faPercent(part, total) {
  if (!total) return faDigits(0) + '٪';
  return faNum(Math.round((part / total) * 100)) + '٪';
}

export function normalize(text) {
  return String(text || '')
    .toLowerCase()
    .replace(/[\u064B-\u065F\u0670\u0640]/g, '')
    .replace(/[يى]/g, 'ی')
    .replace(/ك/g, 'ک')
    .replace(/[أإآ]/g, 'ا')
    .replace(/[\u200c\u200d\u200e\u200f]/g, ' ')
    .replace(/[’‘`]/g, "'")
    .replace(/\s+/g, ' ')
    .trim();
}

export function escapeHTML(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

// ---------- Arrays & randomness ----------
export function shuffle(list, rng = Math.random) {
  const arr = [...list];
  for (let i = arr.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export function sample(list, count, exclude = new Set()) {
  const pool = list.filter((item) => !exclude.has(item));
  return shuffle(pool).slice(0, count);
}

export function pickRandom(list) {
  return list[Math.floor(Math.random() * list.length)];
}

// ---------- Icons ----------
const ICONS = {
  book: '<path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/>',
  home: '<path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V21h14V9.5"/><path d="M9.5 21v-6h5v6"/>',
  layers: '<path d="m12 3 9 5-9 5-9-5 9-5z"/><path d="m3 13 9 5 9-5"/><path d="m3 17 9 5 9-5"/>',
  quiz: '<path d="M9 9a3 3 0 1 1 4.5 2.6c-.9.6-1.5 1.1-1.5 2.4"/><path d="M12 17.5h.01"/><rect x="3" y="3" width="18" height="18" rx="4"/>',
  sentence: '<path d="M4 6h16"/><path d="M4 12h10"/><path d="M4 18h13"/><path d="M19 12h2"/>',
  target: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.5"/>',
  steps: '<path d="M4 19V5"/><path d="M4 19h16"/><path d="M7 15l4-4 3 2 4-5"/>',
  grid: '<rect x="3" y="3" width="7" height="7" rx="2"/><rect x="14" y="3" width="7" height="7" rx="2"/><rect x="3" y="14" width="7" height="7" rx="2"/><rect x="14" y="14" width="7" height="7" rx="2"/>',
  menu: '<path d="M4 7h16"/><path d="M4 12h16"/><path d="M4 17h16"/>',
  close: '<path d="M6 6l12 12"/><path d="M18 6 6 18"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2"/><path d="M12 20v2"/><path d="M4.9 4.9l1.4 1.4"/><path d="M17.7 17.7l1.4 1.4"/><path d="M2 12h2"/><path d="M20 12h2"/><path d="M4.9 19.1l1.4-1.4"/><path d="M17.7 6.3l1.4-1.4"/>',
  moon: '<path d="M20 14.5A8.5 8.5 0 0 1 9.5 4a7 7 0 1 0 10.5 10.5z"/>',
  volume: '<path d="M4 9.5v5h3.5L12 18V6L7.5 9.5H4z"/><path d="M15.5 9a4.5 4.5 0 0 1 0 6"/><path d="M18 6.5a8 8 0 0 1 0 11"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
  'arrow-left': '<path d="M19 12H5"/><path d="m11 6-6 6 6 6"/>',
  'arrow-right': '<path d="M5 12h14"/><path d="m13 6 6 6-6 6"/>',
  shuffle: '<path d="M3 7h3.5c4 0 5 10 9 10H19"/><path d="m16 14 3 3-3 3"/><path d="M3 17h3.5c1.3 0 2.3-1 3.2-2.4"/><path d="M13.5 8.6C14.3 7.5 15.2 7 16.5 7H19"/><path d="m16 4 3 3-3 3"/>',
  check: '<path d="m5 12.5 4.5 4.5L19 7.5"/>',
  x: '<path d="M6 6l12 12"/><path d="M18 6 6 18"/>',
  refresh: '<path d="M20 11a8 8 0 0 0-14.5-4L4 9"/><path d="M4 4v5h5"/><path d="M4 13a8 8 0 0 0 14.5 4l1.5-2"/><path d="M20 20v-5h-5"/>',
  calendar: '<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M8 3v4"/><path d="M16 3v4"/><path d="M3 10h18"/>',
  spark: '<path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8L12 3z"/><path d="M19 16l.8 2.2L22 19l-2.2.8L19 22l-.8-2.2L16 19l2.2-.8L19 16z"/>',
  cpu: '<rect x="6" y="6" width="12" height="12" rx="2"/><rect x="10" y="10" width="4" height="4"/><path d="M9 2v3"/><path d="M15 2v3"/><path d="M9 19v3"/><path d="M15 19v3"/><path d="M2 9h3"/><path d="M2 15h3"/><path d="M19 9h3"/><path d="M19 15h3"/>',
  code: '<path d="m8 8-5 4 5 4"/><path d="m16 8 5 4-5 4"/><path d="m13.5 5-3 14"/>',
  chart: '<path d="M4 20V4"/><path d="M4 20h16"/><path d="m7 15 4-4 3 3 5-6"/>',
  plane: '<path d="M10.5 13.5 3 11l1.5-1.5 7 .5 4.5-5.5a1.8 1.8 0 0 1 2.8 2.3L14.5 11l.5 7L13.5 19.5 11 12l-3 3 .5 3-1.5.5-1.5-3.5z"/>',
  utensils: '<path d="M6 3v7a2 2 0 0 0 4 0V3"/><path d="M8 10v11"/><path d="M16 3c-1.5 1.5-2 3.5-2 6s.5 3 2 3 2-1 2-3-.5-4.5-2-6z"/><path d="M16 12v9"/>',
  chat: '<path d="M21 12a8 8 0 0 1-11.8 7L4 20l1.2-4.4A8 8 0 1 1 21 12z"/><path d="M8.5 11h.01"/><path d="M12 11h.01"/><path d="M15.5 11h.01"/>',
  flask: '<path d="M9 3h6"/><path d="M10 3v6l-5 9a2 2 0 0 0 1.8 3h10.4a2 2 0 0 0 1.8-3l-5-9V3"/><path d="M7.5 15h9"/>',
  leaf: '<path d="M5 19c0-8 5-14 15-15-1 10-7 15-15 15z"/><path d="M5 19c3-5 7-8 11-10"/>',
  heart: '<path d="M12 20s-7-4.4-9-9a5 5 0 0 1 9-3 5 5 0 0 1 9 3c-2 4.6-9 9-9 9z"/>',
  briefcase: '<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M9 7V5a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v2"/><path d="M3 13h18"/>',
  users: '<circle cx="9" cy="8" r="3.2"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0"/><path d="M16 5.2a3.2 3.2 0 0 1 0 5.6"/><path d="M18 14.5a6 6 0 0 1 3.5 5.5"/>',
  cap: '<path d="M2.5 9 12 4.5 21.5 9 12 13.5 2.5 9z"/><path d="M6.5 11.2V16c1.6 1.5 3.5 2.2 5.5 2.2s3.9-.7 5.5-2.2v-4.8"/><path d="M21.5 9v5"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5"/><path d="M12 8h.01"/>',
  flag: '<path d="M5 21V4"/><path d="M5 4h11l-2 4 2 4H5"/>',
  keyboard: '<rect x="2.5" y="6" width="19" height="12" rx="2.5"/><path d="M6.5 10h.01"/><path d="M10 10h.01"/><path d="M14 10h.01"/><path d="M17.5 10h.01"/><path d="M7 14h10"/>',
};

export function icon(name, extraClass = '') {
  const body = ICONS[name] || ICONS.book;
  return `<svg class="icon ${extraClass}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${body}</svg>`;
}

// ---------- Data loading ----------
let vocabularyPromise = null;
let categoriesPromise = null;
let levelsPromise = null;
let searchIndex = null;

export function loadVocabulary() {
  if (!vocabularyPromise) {
    vocabularyPromise = Promise.all(
      LEVELS.map((level) =>
        fetch(url(`data/vocabulary-${level.toLowerCase()}.json`)).then((res) => {
          if (!res.ok) throw new Error(`HTTP ${res.status}`);
          return res.json();
        })
      )
    ).then((lists) => lists.flat());
  }
  return vocabularyPromise;
}

export function loadCategories() {
  if (!categoriesPromise) {
    categoriesPromise = fetch(url('data/categories.json')).then((res) => {
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return res.json();
    });
  }
  return categoriesPromise;
}

export function loadLevels() {
  if (!levelsPromise) {
    levelsPromise = fetch(url('data/levels.json')).then((res) => {
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return res.json();
    });
  }
  return levelsPromise;
}

let extraByIdPromise = null;
function loadById() {
  if (!extraByIdPromise) {
    extraByIdPromise = loadVocabulary().then((all) => {
      const map = new Map(all.map((entry) => [entry.id, entry]));
      return map;
    });
  }
  return extraByIdPromise;
}

export async function getWordsByIds(ids) {
  const map = await loadById();
  return ids.map((id) => map.get(id)).filter(Boolean);
}

export async function getCategoryCounts() {
  const all = await loadVocabulary();
  const counts = {};
  all.forEach((entry) => {
    entry.categories.forEach((cat) => {
      counts[cat] = (counts[cat] || 0) + 1;
    });
  });
  return counts;
}

// Build a normalized search string for each entry once.
export function getSearchText(entry) {
  return normalize(
    [entry.word, entry.translation, entry.definition, entry.definitionFa, entry.example, entry.exampleFa].join(' ')
  );
}

export function filterVocabulary(all, { q = '', level = '', category = '', pos = '', sort = 'az' } = {}) {
  const nq = normalize(q);
  let list = all.filter((entry) => {
    if (level && entry.level !== level) return false;
    if (category && !entry.categories.includes(category)) return false;
    if (pos && entry.partOfSpeech !== pos) return false;
    if (nq) {
      if (!searchIndex) {
        searchIndex = new Map(all.map((e) => [e.id, getSearchText(e)]));
      }
      const hay = searchIndex.get(entry.id) || '';
      if (!hay.includes(nq)) return false;
    }
    return true;
  });
  if (sort === 'az') list.sort((a, b) => a.word.localeCompare(b.word, 'en', { sensitivity: 'base' }));
  else if (sort === 'za') list.sort((a, b) => b.word.localeCompare(a.word, 'en', { sensitivity: 'base' }));
  else if (sort === 'level') list.sort((a, b) => LEVELS.indexOf(a.level) - LEVELS.indexOf(b.level) || a.word.localeCompare(b.word, 'en'));
  return list;
}

// ---------- Speech (Web Speech API, browser only) ----------
export const speechSupported =
  typeof window !== 'undefined' && 'speechSynthesis' in window && typeof window.SpeechSynthesisUtterance !== 'undefined';

let preferredVoice = null;

function chooseVoice() {
  if (!speechSupported) return null;
  let voices = [];
  try {
    voices = window.speechSynthesis.getVoices() || [];
  } catch {
    voices = [];
  }
  const english = voices.filter((v) => /^en([-_]|$)/i.test(v.lang || ''));
  if (!english.length) return null;
  const goodName = /google|microsoft|natural|samantha|daniel|zira|aria|serena|karen/i;
  const preferred =
    english.find((v) => /^en[-_]US/i.test(v.lang) && goodName.test(v.name || '')) ||
    english.find((v) => /^en[-_]GB/i.test(v.lang) && goodName.test(v.name || '')) ||
    english.find((v) => /^en[-_]US/i.test(v.lang)) ||
    english.find((v) => /^en[-_]GB/i.test(v.lang)) ||
    english[0];
  return preferred || null;
}

if (speechSupported) {
  try {
    preferredVoice = chooseVoice();
    window.speechSynthesis.addEventListener('voiceschanged', () => {
      preferredVoice = chooseVoice();
    });
  } catch {
    preferredVoice = null;
  }
}

export function speak(text, { rate = 0.88 } = {}) {
  if (!speechSupported || !text) return false;
  try {
    const synth = window.speechSynthesis;
    synth.cancel();
    const utterance = new window.SpeechSynthesisUtterance(String(text));
    if (!preferredVoice) preferredVoice = chooseVoice();
    if (preferredVoice) utterance.voice = preferredVoice;
    utterance.lang = (preferredVoice && preferredVoice.lang) || 'en-US';
    utterance.rate = rate;
    utterance.pitch = 1;
    synth.speak(utterance);
    return true;
  } catch {
    return false;
  }
}

export function speakerButton(text, label, extraClass = '') {
  const safeText = escapeHTML(text);
  const safeLabel = escapeHTML(label || `تلفظ ${text}`);
  if (!speechSupported) {
    return `<button type="button" class="speak-btn is-unavailable ${extraClass}" data-speak="${safeText}" aria-label="${safeLabel}" title="مرورگر شما از تلفظ صوتی پشتیبانی نمی‌کند" disabled>${icon('volume')}</button>`;
  }
  return `<button type="button" class="speak-btn ${extraClass}" data-speak="${safeText}" aria-label="${safeLabel}" title="${safeLabel}">${icon('volume')}</button>`;
}

// ---------- Word card component ----------
export function wordCardHTML(entry, { compact = false } = {}) {
  const href = ROUTES.word + '?id=' + encodeURIComponent(entry.id);
  const cat = entry.categories[0] || '';
  return `
    <article class="word-card${compact ? ' word-card--compact' : ''}" data-level="${entry.level}">
      <div class="word-card__top">
        <span class="badge badge--level badge--${entry.level.toLowerCase()}">${entry.level}</span>
        <span class="badge badge--pos">${escapeHTML(posLabel(entry.partOfSpeech))}</span>
      </div>
      <h3 class="word-card__word" lang="en" dir="ltr"><a href="${href}" class="word-card__link">${escapeHTML(entry.word)}</a></h3>
      <p class="word-card__ipa" lang="en" dir="ltr">${escapeHTML(entry.ipa)}</p>
      <p class="word-card__translation">${escapeHTML(entry.translation)}</p>
      ${compact ? '' : `<p class="word-card__meta">${escapeHTML(cat)}</p>`}
      <div class="word-card__actions">
        ${speakerButton(entry.word, `تلفظ ${entry.word}`)}
        <a class="btn btn--ghost btn--sm" href="${href}">جزئیات ${icon('arrow-left')}</a>
      </div>
    </article>`;
}

// ---------- Theme (page-session only) ----------
export function initTheme() {
  const media = window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)') : null;
  let current = media && media.matches ? 'dark' : 'light';
  let userChanged = false;

  const buttons = () => document.querySelectorAll('[data-theme-toggle]');

  function apply(theme) {
    current = theme;
    root.dataset.theme = theme;
    buttons().forEach((btn) => {
      btn.setAttribute('aria-pressed', String(theme === 'dark'));
      const label = theme === 'dark' ? 'تغییر به پوستهٔ روشن' : 'تغییر به پوستهٔ تاریک';
      btn.setAttribute('aria-label', label);
      btn.setAttribute('title', label);
      btn.innerHTML = icon(theme === 'dark' ? 'sun' : 'moon');
    });
  }

  function wire() {
    buttons().forEach((btn) => {
      if (btn.dataset.themeWired) return;
      btn.dataset.themeWired = '1';
      btn.addEventListener('click', () => {
        userChanged = true;
        apply(current === 'dark' ? 'light' : 'dark');
      });
    });
  }

  apply(current);
  wire();
  if (media && media.addEventListener) {
    media.addEventListener('change', (e) => {
      if (!userChanged) apply(e.matches ? 'dark' : 'light');
    });
  }
}

// ---------- Mobile navigation ----------
export function initNav() {
  const toggle = document.querySelector('[data-nav-toggle]');
  const nav = document.getElementById('site-nav');
  if (!toggle || !nav) return;

  const setOpen = (open) => {
    nav.classList.toggle('is-open', open);
    toggle.setAttribute('aria-expanded', String(open));
    toggle.setAttribute('aria-label', open ? 'بستن منو' : 'باز کردن منو');
    toggle.innerHTML = icon(open ? 'close' : 'menu');
    document.body.classList.toggle('nav-open', open);
  };

  toggle.innerHTML = icon('menu');
  toggle.addEventListener('click', () => setOpen(!nav.classList.contains('is-open')));
  nav.querySelectorAll('a').forEach((a) => a.addEventListener('click', () => setOpen(false)));
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && nav.classList.contains('is-open')) {
      setOpen(false);
      toggle.focus();
    }
  });
}

// ---------- Global init shared by every page ----------
export function initPage() {
  initTheme();
  initNav();

  if (!speechSupported) {
    root.classList.add('no-speech');
  }

  // One delegated handler for every pronunciation button.
  document.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-speak]');
    if (!btn) return;
    e.preventDefault();
    e.stopPropagation();
    if (btn.disabled) return;
    const ok = speak(btn.dataset.speak);
    btn.classList.remove('is-speaking');
    if (ok) {
      // restart the small pulse animation
      void btn.offsetWidth;
      btn.classList.add('is-speaking');
      document.dispatchEvent(new CustomEvent('app:spoken', { detail: { text: btn.dataset.speak } }));
    }
  });
}

export function showLoadError(container, retry) {
  if (!container) return;
  container.innerHTML = `
    <div class="state-box state-box--error" role="alert">
      <div class="state-box__icon">${icon('info')}</div>
      <h2>بارگذاری محتوا ناموفق بود</h2>
      <p>فایل‌های واژگان در دسترس نیستند. اتصال خود را بررسی کن و دوباره تلاش کن.</p>
      ${retry ? '<button type="button" class="btn btn--primary" data-retry>تلاش دوباره</button>' : ''}
    </div>`;
  if (retry) {
    const btn = container.querySelector('[data-retry]');
    if (btn) btn.addEventListener('click', retry);
  }
}

export function getQuery() {
  return new URLSearchParams(window.location.search);
}
