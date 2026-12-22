import {
  initPage, loadVocabulary, loadLevels, faNum, escapeHTML, icon, route,
  showLoadError,
} from './core.js';

initPage();

const root = document.getElementById('levels-root');
const errorEl = document.getElementById('levels-error');

function render(levels, all) {
  if (!root) return;
  const counts = {};
  const samples = {};
  all.forEach((e) => {
    counts[e.level] = (counts[e.level] || 0) + 1;
    if (!samples[e.level]) samples[e.level] = [];
    if (samples[e.level].length < 4) samples[e.level].push(e);
  });

  root.innerHTML = levels
    .map((lv) => {
      const count = counts[lv.id] || 0;
      const sample = (samples[lv.id] || [])
        .map(
          (e) => `<span class="sample-word"><b lang="en" dir="ltr">${escapeHTML(e.word)}</b> ${escapeHTML(e.translation.split('،')[0])}</span>`
        )
        .join('');
      return `
        <section class="level-section" data-level="${lv.id}" aria-labelledby="level-${lv.id}-title">
          <div class="level-section__side">
            <span class="level-section__code" lang="en" dir="ltr">${lv.id}</span>
            <span class="level-section__name">${escapeHTML(lv.fa)}</span>
            <span class="level-section__en">${escapeHTML(lv.en)}</span>
            <span class="level-section__count">${icon('book')} ${faNum(count)} واژه</span>
            <div class="level-section__sample" aria-label="نمونه واژه‌های این سطح">${sample}</div>
          </div>
          <div class="level-section__body">
            <h2 id="level-${lv.id}-title">${escapeHTML(lv.headline)}</h2>
            <p>${escapeHTML(lv.description)}</p>
            <div class="level-columns">
              <div class="level-list">
                <h3>${icon('check')} در این سطح می‌توانی</h3>
                <ul>${lv.canDo.map((item) => `<li>${escapeHTML(item)}</li>`).join('')}</ul>
              </div>
              <div class="level-list">
                <h3>${icon('spark')} پیشنهاد یادگیری</h3>
                <ul>${lv.tips.map((item) => `<li>${escapeHTML(item)}</li>`).join('')}</ul>
              </div>
            </div>
            <div class="level-actions">
              <a class="btn btn--primary" href="${route('vocabulary', { level: lv.id })}">دیدن واژه‌های سطح ${lv.id} ${icon('arrow-left')}</a>
              <a class="btn btn--ghost" href="${route('flashcards', { level: lv.id })}">${icon('layers')} فلش‌کارت‌های این سطح</a>
              <a class="btn btn--ghost" href="${route('quiz', { level: lv.id })}">${icon('quiz')} آزمون این سطح</a>
            </div>
          </div>
        </section>`;
    })
    .join('');
}

async function boot() {
  if (!root) return;
  try {
    const [levels, all] = await Promise.all([loadLevels(), loadVocabulary()]);
    render(levels, all);
  } catch (err) {
    console.error(err);
    root.innerHTML = '';
    showLoadError(errorEl, boot);
  }
}

boot();
