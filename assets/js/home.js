import {
  initPage, loadVocabulary, loadCategories, loadLevels, LEVELS, LEVEL_NAMES,
  faNum, faDigits, icon, escapeHTML, speakerButton, route, ROUTES, wordCardHTML,
  showLoadError, shuffle, normalize,
} from './core.js';

initPage();

const session = {
  seenWords: new Set(),
  echoes: 0,
  quickAnswered: 0,
  quickCorrect: 0,
  dailyId: null,
};

const dailyEl = document.getElementById('daily-word');
const levelsEl = document.getElementById('levels-strip');
const catsEl = document.getElementById('cat-preview');
const statsEl = document.getElementById('session-stats');
const quickEl = document.getElementById('quick-challenge');
const totalWordsEl = document.getElementById('total-words');

let allWords = [];
let categoryList = [];

document.addEventListener('app:spoken', () => {
  session.echoes += 1;
  renderStats();
});

function hashString(text) {
  let h = 2166136261;
  for (let i = 0; i < text.length; i += 1) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function formatToday() {
  try {
    return new Intl.DateTimeFormat('fa-IR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }).format(new Date());
  } catch {
    return faDigits(new Date().toLocaleDateString());
  }
}

function getDailyWord(all) {
  const now = new Date();
  const key = `${now.getFullYear()}-${now.getMonth() + 1}-${now.getDate()}`;
  return all[hashString(key) % all.length];
}

function renderDaily(entry) {
  if (!dailyEl || !entry) return;
  session.dailyId = entry.id;
  session.seenWords.add(entry.id);
  renderStats();
  const detailHref = `${ROUTES.word}?id=${encodeURIComponent(entry.id)}`;
  const levelHref = route('vocabulary', { level: entry.level });
  const cats = entry.categories.map((c) => `<span class="badge badge--soft">${escapeHTML(c)}</span>`).join('');
  dailyEl.innerHTML = `
    <div class="daily-card">
      <div>
        <span class="daily-card__label">${icon('calendar')} کلمهٔ روز</span>
        <p class="daily-card__date">${escapeHTML(formatToday())}</p>
        <div class="daily-word-row">
          <h3 class="daily-word" lang="en" dir="ltr">${escapeHTML(entry.word)}</h3>
          ${speakerButton(entry.word, `تلفظ ${entry.word}`)}
        </div>
        <p class="daily-ipa" lang="en" dir="ltr">${escapeHTML(entry.ipa)}</p>
        <p class="daily-translation">${escapeHTML(entry.translation)}</p>
        <p class="daily-explain">${escapeHTML(entry.definitionFa)}</p>
        <div class="daily-actions" style="margin-top:16px">
          <span class="badge badge--level badge--${entry.level.toLowerCase()}">${entry.level}</span>
          <span class="badge badge--pos">${escapeHTML(entry.partOfSpeech)}</span>
          ${cats}
        </div>
      </div>
      <div class="daily-card__side">
        <div class="daily-example">
          <div class="daily-example__en">
            <span lang="en" dir="ltr">${escapeHTML(entry.example)}</span>
            ${speakerButton(entry.example, 'تلفظ مثال انگلیسی')}
          </div>
          <p class="daily-example__fa">${escapeHTML(entry.exampleFa)}</p>
        </div>
        ${entry.usageNote ? `<p class="daily-explain">${icon('info')} ${escapeHTML(entry.usageNote)}</p>` : ''}
        <div class="daily-actions">
          <a class="btn btn--primary" href="${detailHref}">نمایش جزئیات کامل ${icon('arrow-left')}</a>
          <a class="btn btn--ghost" href="${levelHref}">واژه‌های سطح ${entry.level}</a>
        </div>
      </div>
    </div>`;
}

function renderLevels(meta, all) {
  if (!levelsEl) return;
  const counts = {};
  all.forEach((e) => { counts[e.level] = (counts[e.level] || 0) + 1; });
  levelsEl.innerHTML = meta
    .map((lv) => {
      const count = counts[lv.id] || 0;
      return `
        <a class="level-card" data-level="${lv.id}" href="${route('vocabulary', { level: lv.id })}">
          <span class="level-card__code">${lv.id}</span>
          <span class="level-card__name">${escapeHTML(lv.fa)}</span>
          <span class="level-card__en">${escapeHTML(lv.en)}</span>
          <span class="level-card__count">${icon('book')} ${faNum(count)} واژه</span>
        </a>`;
    })
    .join('');
}

function renderCategories(cats, all) {
  if (!catsEl) return;
  const counts = {};
  all.forEach((e) => e.categories.forEach((c) => { counts[c] = (counts[c] || 0) + 1; }));
  const featured = cats.slice(0, 8);
  catsEl.innerHTML = featured
    .map((cat) => `
      <a class="cat-tile tone-${cat.tone}" href="${route('vocabulary', { category: cat.en })}">
        <span class="cat-tile__icon">${icon(cat.icon)}</span>
        <span class="cat-tile__text">
          <span class="cat-tile__name">${escapeHTML(cat.fa)}</span>
          <span class="cat-tile__count">${faNum(counts[cat.en] || 0)} واژه</span>
        </span>
      </a>`)
    .join('');
}

function renderStats() {
  if (!statsEl) return;
  statsEl.innerHTML = `
    <div class="session-stat">
      <div class="session-stat__value">${faNum(session.seenWords.size)}</div>
      <div class="session-stat__label">واژهٔ مرورشده در این صفحه</div>
    </div>
    <div class="session-stat">
      <div class="session-stat__value">${faNum(session.quickCorrect)}</div>
      <div class="session-stat__label">پاسخ درست در چالش سریع</div>
    </div>
    <div class="session-stat">
      <div class="session-stat__value">${faNum(session.echoes)}</div>
      <div class="session-stat__label">تلفظ پخش‌شده</div>
    </div>`;
}

function renderQuickChallenge() {
  if (!quickEl || !allWords.length) return;
  const entry = allWords[Math.floor(Math.random() * allWords.length)];
  session.seenWords.add(entry.id);
  renderStats();

  const chosen = new Set([entry.translation]);
  const pool = shuffle(allWords.filter((e) => e.id !== entry.id && e.level === entry.level && !chosen.has(e.translation)));
  const options = [entry.translation];
  for (const cand of pool) {
    if (options.length >= 3) break;
    if (chosen.has(cand.translation)) continue;
    chosen.add(cand.translation);
    options.push(cand.translation);
  }
  // Fallback if a level has too few unique translations
  for (const cand of shuffle(allWords)) {
    if (options.length >= 3) break;
    if (chosen.has(cand.translation)) continue;
    chosen.add(cand.translation);
    options.push(cand.translation);
  }
  const shuffled = shuffle(options);

  quickEl.innerHTML = `
    <div class="quick-check">
      <span class="kicker">${icon('spark')} چالش سریع</span>
      <p class="quick-check__q">معنی کلمهٔ <strong lang="en" dir="ltr">${escapeHTML(entry.word)}</strong> چیست؟</p>
      <div class="quick-check__options" role="group" aria-label="گزینه‌های پاسخ">
        ${shuffled.map((opt) => `<button type="button" class="option quick-option" data-opt="${escapeHTML(opt)}"><span class="option__text">${escapeHTML(opt)}</span></button>`).join('')}
      </div>
      <p class="quick-check__feedback" aria-live="polite"></p>
      <button type="button" class="btn btn--ghost btn--sm" data-next-quick hidden>سؤال بعدی ${icon('refresh')}</button>
    </div>`;

  const feedback = quickEl.querySelector('.quick-check__feedback');
  const nextBtn = quickEl.querySelector('[data-next-quick]');
  const optionBtns = [...quickEl.querySelectorAll('.quick-option')];

  optionBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      if (session.quickAnswered > 0 && optionBtns[0].disabled) return;
      const isRight = btn.dataset.opt === entry.translation;
      session.quickAnswered += 1;
      if (isRight) session.quickCorrect += 1;
      optionBtns.forEach((b) => {
        b.disabled = true;
        if (b.dataset.opt === entry.translation) b.classList.add('is-correct');
        else if (b === btn) b.classList.add('is-wrong');
      });
      feedback.textContent = isRight
        ? `درست بود! ${entry.word} یعنی «${entry.translation}».`
        : `پاسخ درست: «${entry.translation}» (${entry.word}).`;
      nextBtn.hidden = false;
      renderStats();
    });
  });

  nextBtn.addEventListener('click', renderQuickChallenge);
}

async function boot() {
  if (totalWordsEl) totalWordsEl.textContent = 'در حال بارگذاری…';
  try {
    const [all, cats, levels] = await Promise.all([loadVocabulary(), loadCategories(), loadLevels()]);
    allWords = all;
    categoryList = cats;
    if (totalWordsEl) totalWordsEl.textContent = faNum(all.length);
    renderDaily(getDailyWord(all));
    renderLevels(levels, all);
    renderCategories(cats, all);
    renderStats();
    renderQuickChallenge();
  } catch (err) {
    console.error(err);
    if (totalWordsEl) totalWordsEl.textContent = '—';
    showLoadError(dailyEl, boot);
    if (levelsEl) levelsEl.innerHTML = '';
    if (catsEl) catsEl.innerHTML = '';
  }
}

boot();

// Exposed for potential reuse in the inline quick links
export { wordCardHTML };
