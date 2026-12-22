import {
  initPage, loadVocabulary, faNum, faPercent, escapeHTML, icon, speakerButton,
  showLoadError, shuffle, LEVELS,
} from './core.js';
import { buildQuestions, challengeTypeSequence } from './questions.js';

initPage();

const els = {
  root: document.getElementById('challenge-root'),
  error: document.getElementById('challenge-error'),
  live: document.getElementById('challenge-live'),
};

const TYPE_LABEL = {
  'missing-word': 'پیدا کردن کلمهٔ جاافتاده',
  synonym: 'تشخیص مترادف',
  definition: 'تطبیق تعریف با واژه',
  'en-fa': 'انتخاب ترجمهٔ درست',
  sentence: 'کامل کردن جملهٔ انگلیسی',
};

const TOTAL = 8;

const state = {
  all: [],
  byWord: new Map(),
  questions: [],
  index: 0,
  correct: 0,
  answered: false,
  missed: [],
  done: false,
};

function announce(text) {
  if (els.live) els.live.textContent = text;
}

function start() {
  state.questions = buildQuestions(state.all, TOTAL, challengeTypeSequence(TOTAL));
  state.index = 0;
  state.correct = 0;
  state.answered = false;
  state.missed = [];
  state.done = false;
  if (!state.questions.length) {
    els.root.innerHTML = `<div class="state-box"><div class="state-box__icon">${icon('target')}</div><h2>ساخت چالش ممکن نشد</h2><p>فایل‌های واژگان بارگذاری نشده‌اند. صفحه را دوباره بارگذاری کن.</p></div>`;
    return;
  }
  renderQuestion();
}

function shell(inner) {
  const total = state.questions.length || TOTAL;
  const pct = Math.round((state.index / total) * 100);
  els.root.innerHTML = `
    <div class="quiz-shell">
      <div class="quiz-top">
        <span>چالش <strong>${faNum(Math.min(state.index + 1, total))}</strong> از ${faNum(total)}</span>
        <span>${icon('target')} پاسخ درست: <strong>${faNum(state.correct)}</strong></span>
      </div>
      <div class="progress-track" style="margin-bottom:18px"><div class="progress-track__fill" style="width:${pct}%"></div></div>
      ${inner}
    </div>`;
}

function renderQuestion() {
  if (state.index >= state.questions.length) {
    renderSummary();
    return;
  }
  const q = state.questions[state.index];
  state.answered = false;

  let promptHTML = '';
  if (q.type === 'en-fa' || q.type === 'synonym') {
    promptHTML = `
      <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap">
        <p class="quiz-word" lang="en" dir="ltr" style="margin:0">${escapeHTML(q.prompt)}</p>
        ${speakerButton(q.prompt, `تلفظ ${q.prompt}`)}
      </div>
      <p class="quiz-ipa" lang="en" dir="ltr">${escapeHTML(q.ipa || '')}</p>`;
  } else {
    promptHTML = `<p class="quiz-sentence" lang="en" dir="ltr">${escapeHTML(q.prompt)}</p>`;
    if (q.shape) {
      promptHTML += `<p class="quiz-hint-fa">کلمهٔ جاافتاده با حرف <b lang="en" dir="ltr">${escapeHTML(q.shape[0])}</b> شروع می‌شود و شکل آن چنین است: <span lang="en" dir="ltr">${escapeHTML(q.shape)}</span></p>`;
    }
  }

  shell(`
    <div class="quiz-card">
      <span class="quiz-type">${icon('target')} ${TYPE_LABEL[q.type] || 'چالش'}</span>
      <h2 class="quiz-prompt">${escapeHTML(q.title)}</h2>
      ${promptHTML}
      <div class="options" role="group" aria-label="گزینه‌های پاسخ">
        ${q.options
          .map(
            (opt, i) => `
          <button type="button" class="option" data-index="${i}">
            <span class="option__key">${faNum(i + 1)}</span>
            <span class="option__text" ${opt.lang === 'en' ? 'lang="en" dir="ltr"' : 'dir="rtl" lang="fa"'}>${escapeHTML(opt.text)}</span>
            <span class="option__mark" aria-hidden="true"></span>
          </button>`
          )
          .join('')}
      </div>
      <div id="challenge-feedback" aria-live="polite"></div>
    </div>`);

  els.root.querySelectorAll('.option').forEach((btn) => {
    btn.addEventListener('click', () => choose(Number(btn.dataset.index)));
  });
  const first = els.root.querySelector('.option');
  if (first) first.focus({ preventScroll: true });
}

function synonymNote(entry, answerText) {
  const other = state.byWord.get(answerText.toLowerCase());
  return other ? `${answerText} یعنی «${other.translation}».` : '';
}

function choose(index) {
  if (state.answered) return;
  const q = state.questions[state.index];
  const chosen = q.options[index];
  if (!chosen) return;
  state.answered = true;
  const isRight = chosen.text === q.answer.text;
  if (isRight) state.correct += 1;
  else state.missed.push({ entry: q.entry, answer: q.answer.text });

  els.root.querySelectorAll('.option').forEach((btn) => {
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
  const explanation =
    q.type === 'synonym'
      ? `مترادف درست «${escapeHTML(q.answer.text)}» است. ${escapeHTML(synonymNote(entry, q.answer.text))} "${entry.word}" یعنی «${escapeHTML(entry.translation)}».`
      : `<strong lang="en" dir="ltr">${escapeHTML(entry.word)}</strong> (${escapeHTML(entry.ipa)}) یعنی «${escapeHTML(entry.translation)}».`;

  const feedback = els.root.querySelector('#challenge-feedback');
  feedback.innerHTML = `
    <div class="feedback ${isRight ? 'feedback--ok' : 'feedback--bad'}">
      <p class="feedback__title">${icon(isRight ? 'check' : 'x')} ${isRight ? 'آفرین، درست بود!' : `پاسخ درست: ${escapeHTML(q.answer.text)}`}</p>
      <div class="feedback__body">
        ${explanation}
        <span lang="en" dir="ltr">${escapeHTML(entry.example)}</span>
        <span>${escapeHTML(entry.exampleFa)}</span>
      </div>
      <div class="feedback__actions">
        <button type="button" class="btn btn--primary" data-next>${isLast ? 'دیدن نتیجه' : 'چالش بعدی'} ${icon('arrow-left')}</button>
      </div>
    </div>`;

  const nextBtn = feedback.querySelector('[data-next]');
  if (nextBtn) {
    nextBtn.addEventListener('click', () => {
      state.index += 1;
      renderQuestion();
    });
    nextBtn.focus({ preventScroll: true });
  }
}

function message(pct) {
  if (pct >= 80) return 'عالی بود! چالش‌ها را خوب پشت سر گذاشتی.';
  if (pct >= 50) return 'خوب بود. چند واژه را دوباره مرور کن تا قوی‌تر شوی.';
  return 'اشکالی ندارد؛ مرور واژه‌های این چالش را دوباره امتحان کن.';
}

function renderSummary() {
  const total = state.questions.length;
  const pct = total ? Math.round((state.correct / total) * 100) : 0;
  const missedHTML = state.missed.length
    ? `<div class="review-list">
         ${state.missed
           .map(
             (m) => `<div class="review-item is-bad">
               <p class="review-item__head">${icon('x')} <span lang="en" dir="ltr">${escapeHTML(m.entry.word)}</span> — ${escapeHTML(m.entry.translation)}</p>
               <p class="review-item__body">پاسخ درست: ${escapeHTML(m.answer)}</p>
             </div>`
           )
           .join('')}
       </div>`
    : '<p style="margin-top:18px;color:var(--ok);font-weight:700">همهٔ چالش‌ها را درست پاسخ دادی!</p>';

  els.root.innerHTML = `
    <div class="quiz-shell">
      <div class="result-card">
        <span class="kicker">${icon('flag')} پایان چالش‌ها</span>
        <h2>${escapeHTML(message(pct))}</h2>
        <div class="result-score" style="--pct:${pct}"><span>${faPercent(state.correct, total)}</span></div>
        <p>پاسخ درست: ${faNum(state.correct)} از ${faNum(total)}</p>
        <p style="color:var(--muted);font-size:.84rem;margin-top:6px">این نتیجه فقط در همین صفحه نگه داشته می‌شود و ذخیره نمی‌شود.</p>
        <div class="quiz-actions" style="justify-content:center">
          <button type="button" class="btn btn--primary" data-restart>${icon('refresh')} چالش جدید</button>
        </div>
        ${missedHTML}
      </div>
    </div>`;

  const restart = els.root.querySelector('[data-restart]');
  if (restart) {
    restart.addEventListener('click', () => {
      start();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
    restart.focus({ preventScroll: true });
  }
  announce(`چالش‌ها تمام شد. ${state.correct} پاسخ درست از ${total}.`);
}

async function boot() {
  try {
    state.all = await loadVocabulary();
    state.byWord = new Map(state.all.map((e) => [e.word.toLowerCase(), e]));
    start();
  } catch (err) {
    console.error(err);
    showLoadError(els.error, boot);
  }
}

boot();

// Exposed constants for future tuning
export { LEVELS, shuffle };
