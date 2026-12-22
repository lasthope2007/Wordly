import {
  initPage, loadVocabulary, loadCategories, faNum, escapeHTML, icon, speakerButton,
  posLabel, speechSupported, getQuery, route, ROUTES, wordCardHTML, showLoadError, normalize,
} from './core.js';

initPage();

const root = document.getElementById('word-root');
const query = getQuery();
const wordId = query.get('id') || '';

let byId = new Map();
let all = [];
let byWord = new Map();

function notFound(message) {
  if (!root) return;
  root.innerHTML = `
    <div class="state-box">
      <div class="state-box__icon">${icon('search')}</div>
      <h2>این واژه پیدا نشد</h2>
      <p>${escapeHTML(message || 'ممکن است نشانی تغییر کرده باشد. از بخش واژگان دوباره جست‌وجو کن.')}</p>
      <a class="btn btn--primary" href="${ROUTES.vocabulary}">رفتن به بخش واژگان</a>
    </div>`;
}

function chipForTerm(term, label) {
  const found = byWord.get(term.toLowerCase());
  const safe = escapeHTML(term);
  if (found) {
    return `<a class="chip chip--tag" lang="en" dir="ltr" href="${ROUTES.word}?id=${encodeURIComponent(found.id)}" title="${escapeHTML(label)}">${safe}</a>`;
  }
  return `<span class="chip chip--tag" lang="en" dir="ltr">${safe}</span>`;
}

function renderEntry(entry, catsMeta) {
  const catMeta = catsMeta.find((c) => c.en === entry.categories[0]) || catsMeta.find((c) => entry.categories.includes(c.en));
  const catLabels = entry.categories
    .map((c) => {
      const meta = catsMeta.find((x) => x.en === c);
      return `<a class="chip chip--tag" href="${route('vocabulary', { category: c })}">${escapeHTML(meta ? meta.fa : c)}</a>`;
    })
    .join('');

  const listChips = (items, label) =>
    items && items.length
      ? `<div>
           <p class="detail-card__title">${label}</p>
           <div class="family-list">${items.map((t) => chipForTerm(t, label)).join('')}</div>
         </div>`
      : '';

  const hasRelatedTerms = entry.synonyms.length || entry.antonyms.length || entry.wordFamily.length;

  const related = all
    .filter((e) => e.id !== entry.id && e.categories.some((c) => entry.categories.includes(c)))
    .sort((a, b) => {
      const sameLevelA = a.level === entry.level ? 0 : 1;
      const sameLevelB = b.level === entry.level ? 0 : 1;
      return sameLevelA - sameLevelB || Math.abs(a.word.length - entry.word.length) - Math.abs(b.word.length - entry.word.length);
    })
    .slice(0, 6);

  const relatedHTML = related.length
    ? `<section class="section" aria-labelledby="related-title">
         <div class="section-head">
           <div>
             <h2 id="related-title">واژه‌های مرتبط</h2>
             <p>واژه‌هایی از همان موضوع که برای تقویت دایرهٔ واژگانت مناسب‌اند.</p>
           </div>
           <a class="btn btn--ghost btn--sm" href="${route('vocabulary', { category: entry.categories[0] })}">همهٔ این موضوع ${icon('arrow-left')}</a>
         </div>
         <div class="related-grid">${related.map((e) => wordCardHTML(e, { compact: true })).join('')}</div>
       </section>`
    : '';

  root.innerHTML = `
    <nav class="breadcrumb" aria-label="مسیر صفحه">
      <a href="${ROUTES.home}">${icon('home')} خانه</a>
      <span aria-hidden="true">/</span>
      <a href="${ROUTES.vocabulary}">واژگان</a>
      <span aria-hidden="true">/</span>
      <span aria-current="page" lang="en" dir="ltr">${escapeHTML(entry.word)}</span>
    </nav>

    <article class="word-article">
      <header class="word-hero"${catMeta ? ` data-tone="${catMeta.tone}"` : ''}>
        <div>
          <div class="word-hero__badges">
            <span class="badge badge--level badge--${entry.level.toLowerCase()}">${entry.level}</span>
            <span class="badge badge--pos">${escapeHTML(posLabel(entry.partOfSpeech))}</span>
            ${entry.categories.map((c) => `<span class="badge badge--soft">${escapeHTML(c)}</span>`).join('')}
          </div>
          <h1 class="word-hero__word" lang="en" dir="ltr">${escapeHTML(entry.word)}</h1>
          <div class="word-hero__ipa-row">
            <span class="word-hero__ipa" lang="en" dir="ltr">${escapeHTML(entry.ipa)}</span>
            ${speakerButton(entry.word, `تلفظ ${entry.word}`)}
          </div>
          <p class="word-hero__translation">${escapeHTML(entry.translation)}</p>
          <div class="word-hero__cats">${catLabels}</div>
        </div>
        <div class="word-hero__aside">
          <div class="fact-box">
            <p class="fact-box__label">${icon('steps')} سطح این واژه</p>
            <p class="fact-box__value">${entry.level} — ${escapeHTML(catMeta ? catMeta.fa : '')}</p>
          </div>
          <div class="fact-box">
            <p class="fact-box__label">${icon('book')} نقش دستوری</p>
            <p class="fact-box__value">${escapeHTML(posLabel(entry.partOfSpeech))}</p>
          </div>
          ${
            speechSupported
              ? `<div class="fact-box"><p class="fact-box__label">${icon('volume')} تلفظ</p><p class="fact-box__value">دکمهٔ بلندگو را بزن و واژه را با صدای بلند تکرار کن.</p></div>`
              : `<div class="fact-box"><p class="fact-box__label">${icon('info')} تلفظ</p><p class="fact-box__value">مرورگر تو از تلفظ صوتی پشتیبانی نمی‌کند؛ بقیهٔ امکانات کامل کار می‌کند.</p></div>`
          }
        </div>
      </header>

      <div class="detail-grid">
        <section class="detail-card" aria-labelledby="meaning-title">
          <h2 class="detail-card__title" id="meaning-title">${icon('book')} معنی و توضیح</h2>
          <p class="def-en" lang="en" dir="ltr">${escapeHTML(entry.definition)}</p>
          <p class="def-fa">${escapeHTML(entry.definitionFa)}</p>
        </section>

        <section class="detail-card" aria-labelledby="example-title">
          <h2 class="detail-card__title" id="example-title">${icon('chat')} مثال کاربردی</h2>
          <div class="example-block">
            <div class="example-block__en">
              <span lang="en" dir="ltr">${escapeHTML(entry.example)}</span>
              ${speakerButton(entry.example, 'تلفظ مثال انگلیسی')}
            </div>
            <p class="example-block__fa">${escapeHTML(entry.exampleFa)}</p>
          </div>
        </section>

        ${
          hasRelatedTerms
            ? `<section class="detail-card detail-card--wide" aria-labelledby="related-title-1">
                 <h2 class="detail-card__title" id="related-title-1">${icon('spark')} واژه‌های هم‌خانواده و مرتبط</h2>
                 <div class="detail-grid" style="margin-top:0">
                   ${listChips(entry.synonyms, 'مترادف‌ها')}
                   ${listChips(entry.antonyms, 'متضادها')}
                   ${listChips(entry.wordFamily, 'خانوادهٔ واژه')}
                 </div>
               </section>`
            : ''
        }

        ${
          entry.usageNote
            ? `<section class="detail-card detail-card--wide" aria-labelledby="note-title">
                 <h2 class="detail-card__title" id="note-title">${icon('info')} نکتهٔ کاربردی</h2>
                 <p class="note-box">${escapeHTML(entry.usageNote)}</p>
               </section>`
            : ''
        }
      </div>
    </article>

    ${relatedHTML}
  `;

  document.title = `${entry.word} — ${entry.translation} | واژگان انگلیسی`;
}

async function boot() {
  if (!root) return;
  if (!wordId) {
    notFound('شناسهٔ واژه در نشانی نیست. از فهرست واژگان یک واژه را انتخاب کن.');
    return;
  }
  root.innerHTML = '<div class="skeleton" style="min-height:340px"></div>';
  try {
    const [allWords, cats] = await Promise.all([loadVocabulary(), loadCategories()]);
    all = allWords;
    byId = new Map(all.map((e) => [e.id, e]));
    byWord = new Map(all.map((e) => [e.word.toLowerCase(), e]));
    const entry = byId.get(wordId);
    if (!entry) {
      notFound();
      return;
    }
    renderEntry(entry, cats);
  } catch (err) {
    console.error(err);
    root.innerHTML = '';
    showLoadError(root, boot);
  }
}

boot();

// Normalization helper kept for future synonym lookup tuning
export { normalize, faNum };
