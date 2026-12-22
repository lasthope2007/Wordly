import {
  initPage, loadVocabulary, loadCategories, LEVELS, LEVEL_NAMES,
  faNum, faPercent, escapeHTML, icon, speakerButton, getQuery,
  showLoadError, shuffle,
} from './core.js';
import { buildQuestions, quizTypeSequence } from './questions.js';

initPage();

const els = {
  start: document.getElementById('quiz-start'),
  level: document.getElementById('quiz-level'),
  category: document.getElementById('quiz-category'),
  count: document.getElementById('quiz-count'),
  startBtn: document.getElementById('quiz-start-btn'),
  play: document.getElementById('quiz-play'),
  position: document.getElementById('quiz-position'),
  score: document.getElementById('quiz-score'),
  fill: document.getElementById('quiz-fill'),
  card: document.getElementById('quiz-card'),
  result: document.getElementById('quiz-result'),
  error: document.getElementById('quiz-error'),
  live: document.getElementById('quiz-live'),
};

const TYPE_LABEL = {
  'en-fa': 'انگلیسی به فارسی',
  'fa-en': 'فارسی به انگلیسی',
  definition: 'تشخیص واژه از تعریف',
  sentence: 'کامل کردن جمله',
};

const state = {
  all: [],
  cats: [],
  settings: { level: '', category: '', count: 10 },
  questions: [],
  index: 0,
  correct: 0,
  answered: false,
  chosenText: '',
  results: [],
};

const query = getQuery();

function announce(text) {
  if (els.live) els.live.textContent = text;
}

function show(el, visible) {
  if (el) el.hidden = !visible;
}

function setupStart() {
  if (els.level) {
    els.level.innerHTML = ['<option value="">همهٔ سطح‌ها</option>']
      .concat(LEVELS.map((lv) => `<option value="${lv}">${lv} — ${LEVEL_NAMES[lv]}</option>`))
      .join('');
    const levelParam = query.get('level');
    if (LEVELS.includes(levelParam)) {
      state.settings.level = levelParam;
      els.level.value = levelParam;
    }
  }
  if (els.category) {
    els.category.innerHTML = ['<option value="">همهٔ موضوع‌ها</option>']
      .concat(state.cats.map((c) => `<option value="${escapeHTML(c.en)}">${escapeHTML(c.fa)}</option>`))
      .join('');
    const catParam = query.get('category');
    if (state.cats.some((c) => c.en === catParam)) {
      state.settings.category = catParam;
      els.category.value = catParam;
    }
  }
  if (els.count) els.count.value = String(state.settings.count);
}

function filteredPool() {
  return state.all.filter(
    (e) => (!state.settings.level || e.level === state.settings.level) && (!state.settings.category || e.categories.includes(state.settings.category))
  );
}

function startQuiz() {
  state.settings.level = els.level ? els.level.value : '';
  state.settings.category = els.category ? els.category.value : '';
  state.settings.count = els.count ? Number(els.count.value) || 10 : 10;

  const pool = filteredPool();
  if (!pool.length) {
    announce('برای این ترکیب واژه‌ای وجود ندارد. فیلتر دیگری انتخاب کن.');
    return;
  }

  const wanted = Math.min(state.settings.count, pool.length);
  state.questions = buildQuestions(pool, wanted, quizTypeSequence());
  if (!state.questions.length) {
    announce('ساخت پرسش برای این ترکیب ممکن نشد. فیلتر دیگری امتحان کن.');
    return;
  }
  state.index = 0;
  state.correct = 0;
  state.answered = false;
  state.results = [];

  show(els.start, false);
  show(els.result, false);
  show(els.play, true);
  renderQuestion();
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function renderQuestion() {
  const q = state.questions[state.index];
  if (!q) {
    showResults();
    return;
  }
  state.answered = false;
  state.chosenText = '';

  if (els.position) els.position.innerHTML = `پرسش <strong>${faNum(state.index + 1)}</strong> از ${faNum(state.questions.length)}`;
  if (els.score) els.score.innerHTML = `امتیاز: <strong>${faNum(state.correct)}</strong>`;
  if (els.fill) els.fill.style.width = `${Math.round((state.index / state.questions.length) * 100)}%`;

  let promptHTML = '';
  if (q.type === 'en-fa' || q.type === 'synonym') {
    promptHTML = `
      <div class="quiz-word-row" style="display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap">
        <p class="quiz-word" lang="en" dir="ltr" style="margin:0">${escapeHTML(q.prompt)}</p>
        ${q.speakText ? speakerButton(q.speakText, `تلفظ ${q.speakText}`) : ''}
      </div>
      <p class="quiz-ipa" lang="en" dir="ltr">${escapeHTML(q.ipa || '')}</p>`;
  } else if (q.type === 'fa-en') {
    promptHTML = `<p class="quiz-prompt">«${escapeHTML(q.prompt)}»</p>`;
  } else {
    promptHTML = `<p class="quiz-sentence" lang="en" dir="ltr">${escapeHTML(q.prompt)}</p>`;
    if (q.shape) {
      promptHTML += `<p class="quiz-hint-fa">کلمهٔ جاافتاده با حرف <b lang="en" dir="ltr">${escapeHTML(q.shape[0])}</b> شروع میشود: <span lang="en" dir="ltr">${escapeHTML(q.shape)}</span></p>`;
    }
  }

  els.card.innerHTML = `
    <span class="quiz-type">${icon('spark')} ${TYPE_LABEL[q.type] || 'پرسش'}</span>
    <h2 class="quiz-prompt">${escapeHTML(q.title)}</h2>
    ${promptHTML}
    <div class="options" role="group" aria-label="گزینه‌های پاسخ">
      ${q.options
        .map(
          (opt, i) => `
        <button type="button" class="option" data-index="${i}">
          <span class="option__key">${faNum(i + 1)}</span>
          <span class="option__text" ${opt.lang === 'en' ? 'lang="en" dir="ltr"' : 'dir="rtl"'} lang="${opt.lang === 'en' ? 'en' : 'fa'}">${escapeHTML(opt.text)}</span>
          <span class="option__mark" aria-hidden="true"></span>
        </button>`
        )
        .join('')}
    </div>
    <div id="quiz-feedback" aria-live="polite"></div>
  `;

  els.card.querySelectorAll('.option').forEach((btn) => {
    btn.addEventListener('click', () => choose(Number(btn.dataset.index)));
  });

  const first = els.card.querySelector('.option');
  if (first) first.focus({ preventScroll: true });
}

function choose(index) {
  if (state.answered) return;
  const q = state.questions[state.index];
  const chosen = q.options[index];
  if (!chosen) return;
  state.answered = true;
  state.chosenText = chosen.text;
  const isRight = chosen.text === q.answer.text;
  if (isRight) state.correct += 1;
  state.results.push({ question: q, chosen: chosen.text, correct: isRight });

  if (els.score) els.score.innerHTML = `امتیاز: <strong>${faNum(state.correct)}</strong>`;

  els.card.querySelectorAll('.option').forEach((btn) => {
    const i = Number(btn.dataset.index);
    const opt = q.options[i];
    btn.disabled = true;
    const mark = btn.querySelector('.option__mark');
    if (opt.text === q.answer.text) {
      btn.classList.add('is-correct');
      mark.innerHTML = icon('check');
    } else if (i === index) {
      btn.classList.add('is-wrong');
      mark.innerHTML = icon('x');
    } else {
      btn.classList.add('is-dimmed');
    }
  });

  const entry = q.entry;
  const isLast = state.index === state.questions.length - 1;
  const feedback = els.card.querySelector('#quiz-feedback');
  feedback.innerHTML = `
    <div class="feedback ${isRight ? 'feedback--ok' : 'feedback--bad'}">
      <p class="feedback__title">${icon(isRight ? 'check' : 'x')} ${isRight ? 'درست بود!' : `پاسخ درست: ${escapeHTML(q.answer.text)}`}</p>
      <div class="feedback__body">
        <strong lang="en" dir="ltr">${escapeHTML(entry.word)}</strong> ${escapeHTML(entry.ipa)} — ${escapeHTML(entry.translation)}
        <span lang="en" dir="ltr">${escapeHTML(entry.example)}</span>
        <span>${escapeHTML(entry.exampleFa)}</span>
      </div>
      <div class="feedback__actions">
        <button type="button" class="btn btn--primary" data-next>${isLast ? 'دیدن نتیجه' : 'پرسش بعدی'} ${icon('arrow-left')}</button>
      </div>
    </div>`;

  const nextBtn = feedback.querySelector('[data-next]');
  if (nextBtn) {
    nextBtn.addEventListener('click', nextQuestion);
    nextBtn.focus({ preventScroll: true });
  }
}

function nextQuestion() {
  if (!state.answered) return;
  state.index += 1;
  if (state.index >= state.questions.length) showResults();
  else renderQuestion();
}

function scoreMessage(pct) {
  if (pct >= 80) return 'عالی بود! واژه‌ها را خوب یاد گرفته‌ای.';
  if (pct >= 50) return 'خوب بود. با کمی مرور دوباره، نتیجه بهتر می‌شود.';
  return 'شروع خوبی بود. واژه‌ها را یک بار دیگر مرور کن و دوباره امتحان بده.';
}

function showResults() {
  show(els.play, false);
  show(els.result, true);
  const total = state.questions.length;
  const pct = total ? Math.round((state.correct / total) * 100) : 0;

  const review = state.results
    .map((item, i) => {
      const q = item.question;
      return `
        <div class="review-item ${item.correct ? 'is-ok' : 'is-bad'}">
          <p class="review-item__head">${icon(item.correct ? 'check' : 'x')} ${faNum(i + 1)}. <span lang="en" dir="ltr">${escapeHTML(q.entry.word)}</span> — ${escapeHTML(q.entry.translation)}</p>
          ${
            item.correct
              ? ''
              : `<p class="review-item__body">پاسخ تو: ${escapeHTML(item.chosen)} | پاسخ درست: ${escapeHTML(q.answer.text)}</p>`
          }
        </div>`;
    })
    .join('');

  els.result.innerHTML = `
    <div class="result-card">
      <span class="kicker">${icon('flag')} نتیجهٔ آزمون</span>
      <h2>${escapeHTML(scoreMessage(pct))}</h2>
      <div class="result-score" style="--pct:${pct}"><span>${faPercent(state.correct, total)}</span></div>
      <p>پاسخ درست: ${faNum(state.correct)} از ${faNum(total)}</p>
      <div class="result-stats">
        <span class="badge badge--soft">سطح: ${state.settings.level || 'همه'}</span>
        <span class="badge badge--soft">موضوع: ${escapeHTML(state.settings.category || 'همه')}</span>
      </div>
      <p style="color:var(--muted);font-size:.84rem">این نتیجه فقط در همین صفحه نگه داشته می‌شود و ذخیره نمی‌شود.</p>
      <div class="quiz-actions" style="justify-content:center">
        <button type="button" class="btn btn--primary" data-again>${icon('refresh')} آزمون جدید با همین تنظیمات</button>
        <button type="button" class="btn btn--ghost" data-settings>تغییر سطح و موضوع</button>
      </div>
      <div class="review-list">${review}</div>
    </div>`;

  const again = els.result.querySelector('[data-again]');
  const settings = els.result.querySelector('[data-settings]');
  if (again) again.addEventListener('click', startQuiz);
  if (settings) {
    settings.addEventListener('click', () => {
      show(els.result, false);
      show(els.start, true);
      if (els.startBtn) els.startBtn.focus();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
  }
  const heading = els.result.querySelector('.result-card');
  if (heading) heading.setAttribute('tabindex', '-1');
  announce(`آزمون تمام شد. ${state.correct} پاسخ درست از ${total}.`);
}

function wire() {
  if (els.startBtn) els.startBtn.addEventListener('click', startQuiz);
}

async function boot() {
  try {
    const [all, cats] = await Promise.all([loadVocabulary(), loadCategories()]);
    state.all = all;
    state.cats = cats;
    setupStart();
    wire();
  } catch (err) {
    console.error(err);
    showLoadError(els.error, boot);
  }
}

boot();

// Keep shuffle referenced for future question-order options
export { shuffle };
