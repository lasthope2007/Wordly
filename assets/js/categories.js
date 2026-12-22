import {
  initPage, loadVocabulary, loadCategories, faNum, escapeHTML, icon, route,
  showLoadError,
} from './core.js';

initPage();

const root = document.getElementById('categories-root');
const errorEl = document.getElementById('categories-error');
const totalEl = document.getElementById('categories-total');

function render(cats, all) {
  if (!root) return;
  const counts = {};
  all.forEach((e) => e.categories.forEach((c) => { counts[c] = (counts[c] || 0) + 1; }));

  // The two largest categories lead the page with a different layout.
  const ordered = [...cats].sort((a, b) => (b.size === 'large' ? 1 : 0) - (a.size === 'large' ? 1 : 0));

  root.innerHTML = ordered
    .map((cat) => {
      const count = counts[cat.en] || 0;
      const href = route('vocabulary', { category: cat.en });
      if (cat.size === 'large') {
        return `
          <a class="cat-card cat-card--large tone-${cat.tone}" href="${href}">
            <span class="cat-card__icon">${icon(cat.icon)}</span>
            <span class="cat-card__body">
              <span class="cat-card__name">${escapeHTML(cat.fa)}</span>
              <span class="cat-card__en" lang="en" dir="ltr">${escapeHTML(cat.en)}</span>
              <span class="cat-card__desc">${escapeHTML(cat.description)}</span>
              <span class="cat-card__foot">
                <span class="cat-card__count">${icon('book')} ${faNum(count)} واژه</span>
                <span>دیدن واژه‌ها ${icon('arrow-left')}</span>
              </span>
            </span>
          </a>`;
      }
      return `
        <a class="cat-card tone-${cat.tone}" href="${href}">
          <span class="cat-card__icon">${icon(cat.icon)}</span>
          <span class="cat-card__name">${escapeHTML(cat.fa)}</span>
          <span class="cat-card__en" lang="en" dir="ltr">${escapeHTML(cat.en)}</span>
          <span class="cat-card__desc">${escapeHTML(cat.description)}</span>
          <span class="cat-card__foot">
            <span class="cat-card__count">${icon('book')} ${faNum(count)} واژه</span>
            <span>${icon('arrow-left')}</span>
          </span>
        </a>`;
    })
    .join('');

  if (totalEl) totalEl.textContent = faNum(cats.length);
}

async function boot() {
  if (!root) return;
  try {
    const [cats, all] = await Promise.all([loadCategories(), loadVocabulary()]);
    render(cats, all);
  } catch (err) {
    console.error(err);
    root.innerHTML = '';
    showLoadError(errorEl, boot);
  }
}

boot();
