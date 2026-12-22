// Static checks for the site: links, assets, IDs, forbidden APIs and data integrity.
// Run: node tools/validate-site.mjs
import { readFileSync, existsSync, statSync, readdirSync } from 'node:fs';
import { dirname, join, resolve, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const errors = [];
const warnings = [];
const read = (rel) => readFileSync(join(root, rel), 'utf8');
const exists = (rel) => existsSync(join(root, rel)) && statSync(join(root, rel)).isFile();

const PAGES = {
  'index.html': { script: 'assets/js/home.js', ids: ['main', 'daily-word', 'levels-strip', 'cat-preview', 'session-stats', 'quick-challenge', 'total-words'] },
  'pages/vocabulary.html': { script: 'assets/js/vocabulary.js', ids: ['vocab-q', 'vocab-clear', 'vocab-level-chips', 'vocab-category', 'vocab-pos', 'vocab-sort', 'vocab-count', 'vocab-reset', 'vocab-grid', 'vocab-more', 'vocab-more-wrap', 'vocab-empty', 'vocab-loading', 'vocab-error'] },
  'pages/word.html': { script: 'assets/js/word.js', ids: ['word-root'] },
  'pages/flashcards.html': { script: 'assets/js/flashcards.js', ids: ['flash-level', 'flash-category', 'flash-shuffle', 'flash-reset', 'flash-stage', 'flashcard', 'flash-prev', 'flash-flip', 'flash-next', 'flash-position', 'flash-seen', 'flash-fill', 'flash-empty', 'flash-error', 'flash-summary', 'flash-live'] },
  'pages/quiz.html': { script: 'assets/js/quiz.js', ids: ['quiz-start', 'quiz-level', 'quiz-category', 'quiz-count', 'quiz-start-btn', 'quiz-play', 'quiz-position', 'quiz-score', 'quiz-fill', 'quiz-card', 'quiz-result', 'quiz-error', 'quiz-live'] },
  'pages/challenges.html': { script: 'assets/js/challenges.js', ids: ['challenge-root', 'challenge-error', 'challenge-live'] },
  'pages/sentence-builder.html': { script: 'assets/js/sentence-builder.js', ids: ['builder-level', 'builder-category', 'builder-new', 'builder-card', 'builder-error', 'builder-live', 'builder-stats'] },
  'pages/levels.html': { script: 'assets/js/levels.js', ids: ['levels-root', 'levels-error'] },
  'pages/categories.html': { script: 'assets/js/categories.js', ids: ['categories-root', 'categories-error'] },
  '404.html': { script: 'assets/js/core.js', ids: ['main'] },
};

// ---- 1. Forbidden patterns in source files ----
const FORBIDDEN = [
  [/\blocalStorage\b/, 'localStorage'],
  [/\bsessionStorage\b/, 'sessionStorage'],
  [/\bindexedDB\b/i, 'IndexedDB'],
  [/\bdocument\.cookie\b/, 'document.cookie'],
  [/\bnavigator\.serviceWorker\b/, 'service worker'],
  [/\bcaches\.open\b/, 'Cache Storage'],
  [/\bXMLHttpRequest\b/, 'XMLHttpRequest'],
  [/https?:\/\/(?!www\.w3\.org|github\.com)/, 'external URL'],
  [/\b(supabase|firebase|firestore|gstatic|googleapis|cdnjs|unpkg|jsdelivr)\b/i, 'external service'],
];

function walk(dir, out = []) {
  for (const name of readdirSync(join(root, dir))) {
    const rel = join(dir, name);
    if (statSync(join(root, rel)).isDirectory()) walk(rel, out);
    else out.push(rel.split('\\').join('/'));
  }
  return out;
}

const sourceFiles = [
  ...Object.keys(PAGES),
  ...walk('assets/js'),
  ...walk('assets/css'),
].filter((f) => /\.(js|css|html)$/.test(f));

for (const file of sourceFiles) {
  const text = read(file);
  for (const [re, label] of FORBIDDEN) {
    if (re.test(text)) warnings.push(`${file}: contains "${label}"`);
  }
}

// ---- 2. HTML checks ----
const cssText = read('assets/css/main.css') + '\n' + read('assets/css/pages.css');
const jsFiles = walk('assets/js');
const jsText = jsFiles.map((f) => read(f)).join('\n');
const allIds = new Set();
const idToPages = new Map();

for (const [page, info] of Object.entries(PAGES)) {
  if (!exists(page)) {
    errors.push(`${page}: missing file`);
    continue;
  }
  const html = read(page);
  const dir = dirname(page);
  const isRoot = dir === '.';

  if (!/<html lang="fa" dir="rtl" data-base="(\.|\.\.)">/.test(html)) errors.push(`${page}: missing html lang/dir/data-base`);
  if (!/<meta name="viewport"/.test(html)) errors.push(`${page}: missing viewport meta`);
  if (!/<title>[^<]+<\/title>/.test(html)) errors.push(`${page}: missing title`);
  if (!/class="skip-link"/.test(html)) errors.push(`${page}: missing skip link`);
  if (!/class="site-header"/.test(html) || !/id="site-nav"/.test(html) || !/data-nav-toggle/.test(html) || !/data-theme-toggle/.test(html)) {
    errors.push(`${page}: header markup incomplete`);
  }
  if (!/class="site-footer"/.test(html)) errors.push(`${page}: missing footer`);

  const ids = [...html.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]);
  const seen = new Set();
  for (const id of ids) {
    if (seen.has(id)) errors.push(`${page}: duplicate id "${id}"`);
    seen.add(id);
    if (!allIds.has(id)) { allIds.add(id); idToPages.set(id, [page]); } else idToPages.get(id).push(page);
  }
  for (const req of [...info.ids, 'site-nav', 'main']) {
    if (!seen.has(req)) errors.push(`${page}: missing required id #${req}`);
  }

  // Links and assets
  for (const m of html.matchAll(/(?:href|src)="([^"]+)"/g)) {
    const target = m[1];
    if (/^(https?:|mailto:|tel:|#)/.test(target)) continue;
    if (target.startsWith('/')) {
      errors.push(`${page}: root-relative path "${target}"`);
      continue;
    }
    const [pathPart] = target.split(/[?#]/);
    const resolved = resolve(join(root, dir), pathPart);
    if (!existsSync(resolved) || !statSync(resolved).isFile()) errors.push(`${page}: broken link "${target}"`);
  }

  // Script tag
  if (!html.includes(info.script)) errors.push(`${page}: script ${info.script} not referenced`);

  // Static classes must be styled in CSS or generated by JS
  for (const m of html.matchAll(/class="([^"]+)"/g)) {
    for (const cls of m[1].split(/\s+/).filter(Boolean)) {
      if (cls.startsWith('badge--level') || cls.startsWith('icon')) continue;
      const re = new RegExp(`(\\.|class=\\\\?"|'|")${cls.replace(/[-/\\^$*+?.()|[\]{}]/g, '\\$&')}(?![\\w-])`);
      if (!re.test(cssText) && !re.test(jsText)) warnings.push(`${page}: class ".${cls}" not found in CSS or JS`);
    }
  }
}

// ---- 3. JS getElementById targets must exist in some HTML ----
for (const file of jsFiles) {
  const text = read(file);
  for (const m of text.matchAll(/getElementById\(['"]([^'"]+)['"]\)/g)) {
    const id = m[1];
    if (!allIds.has(id)) errors.push(`${file}: getElementById("${id}") is not present in any HTML page`);
  }
}

// ---- 4. Data files ----
const LEVELS = ['a1', 'a2', 'b1', 'b2'];
const words = new Set();
const ids = new Set();
let total = 0;
const perLevel = {};
const catUsage = new Map();
for (const lv of LEVELS) {
  const file = `data/vocabulary-${lv}.json`;
  if (!exists(file)) { errors.push(`${file}: missing`); continue; }
  let data;
  try { data = JSON.parse(read(file)); } catch { errors.push(`${file}: invalid JSON`); continue; }
  if (!Array.isArray(data)) { errors.push(`${file}: not an array`); continue; }
  perLevel[lv.toUpperCase()] = data.length;
  total += data.length;
  for (const e of data) {
    for (const key of ['id', 'word', 'translation', 'ipa', 'level', 'partOfSpeech', 'definition', 'example', 'exampleFa']) {
      if (!e[key] || typeof e[key] !== 'string') errors.push(`${file}: entry ${e.id || '?'} missing "${key}"`);
    }
    if (e.level !== lv.toUpperCase()) errors.push(`${file}: entry ${e.id} has level ${e.level}`);
    if (ids.has(e.id)) errors.push(`duplicate id ${e.id}`);
    ids.add(e.id);
    const w = String(e.word).toLowerCase();
    if (words.has(w)) errors.push(`duplicate word ${w}`);
    words.add(w);
    for (const c of e.categories || []) catUsage.set(c, (catUsage.get(c) || 0) + 1);
  }
}

for (const file of ['data/categories.json', 'data/levels.json']) {
  if (!exists(file)) { errors.push(`${file}: missing`); continue; }
  try {
    const data = JSON.parse(read(file));
    if (file.includes('categories')) {
      for (const c of data) {
        if (!catUsage.get(c.en)) errors.push(`category "${c.en}" has no words in the dataset`);
        if (!['large', 'wide', 'normal', 'tall'].includes(c.size)) warnings.push(`category "${c.en}": unexpected size value "${c.size}"`);
      }
      for (const used of catUsage.keys()) {
        if (!data.some((c) => c.en === used)) errors.push(`dataset uses unknown category "${used}"`);
      }
    }
  } catch { errors.push(`${file}: invalid JSON`); }
}

// ---- Report ----
console.log(`Pages checked: ${Object.keys(PAGES).length}`);
console.log(`Words: ${total} (${Object.entries(perLevel).map(([k, v]) => `${k} ${v}`).join(', ')})`);
console.log(`Unique words: ${words.size}, unique ids: ${ids.size}`);
if (warnings.length) {
  console.log(`\nWarnings (${warnings.length}):`);
  for (const w of new Set(warnings)) console.log('  - ' + w);
}
if (errors.length) {
  console.log(`\nErrors (${errors.length}):`);
  for (const e of errors) console.log('  - ' + e);
  process.exit(1);
}
console.log('\nAll static checks passed.');
