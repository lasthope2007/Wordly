#!/usr/bin/env node
// Builds data/vocabulary-{level}.json from tools/sources/{level}-*.tsv
// and validates the result. Run with: node tools/build-data.mjs
import { readFileSync, readdirSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const sourceDir = join(root, 'tools', 'sources');
const dataDir = join(root, 'data');

const LEVELS = ['A1', 'A2', 'B1', 'B2'];
const CATEGORIES = [
  'Daily Life', 'Technology', 'Programming', 'Business', 'Education', 'Travel',
  'Food', 'Communication', 'Science', 'Nature', 'Emotions', 'Work', 'Family', 'University',
];
const POS = [
  'noun', 'verb', 'adjective', 'adverb', 'pronoun', 'preposition', 'conjunction',
  'determiner', 'interjection', 'number', 'modal verb', 'phrase',
];
const FIELDS = [
  'word', 'translation', 'ipa', 'partOfSpeech', 'definition', 'definitionFa',
  'example', 'exampleFa', 'synonyms', 'antonyms', 'wordFamily', 'categories', 'usageNote',
];
const PERSIAN = /[\u0600-\u06FF]/;
const LATIN = /[A-Za-z]/;

const errors = [];
const warnings = [];
const seenWords = new Map();
const summary = {};

const splitList = (value) => value.split(',').map((s) => s.trim()).filter(Boolean);

mkdirSync(dataDir, { recursive: true });

for (const level of LEVELS) {
  const files = readdirSync(sourceDir).filter((f) => f.startsWith(level.toLowerCase() + '-') && f.endsWith('.tsv')).sort();
  const entries = [];

  for (const file of files) {
    const lines = readFileSync(join(sourceDir, file), 'utf8').replace(/\r/g, '').split('\n');
    lines.forEach((raw, lineNo) => {
      const line = raw.replace(/\r$/, '');
      if (!line.trim() || line.trim().startsWith('#')) return;
      const where = `${file}:${lineNo + 1}`;
      const parts = line.split(' | ').map((s) => s.trim());
      if (parts.length !== FIELDS.length) {
        errors.push(`${where}: expected ${FIELDS.length} fields, got ${parts.length} -> ${line.slice(0, 60)}`);
        return;
      }
      const rec = Object.fromEntries(FIELDS.map((f, i) => [f, parts[i]]));

      if (!rec.word) { errors.push(`${where}: empty word`); return; }
      if (!/^[A-Za-z][A-Za-z' -]*$/.test(rec.word)) errors.push(`${where}: bad word spelling "${rec.word}"`);
      const key = rec.word.toLowerCase();
      if (seenWords.has(key)) errors.push(`${where}: duplicate word "${rec.word}" (also in ${seenWords.get(key)})`);
      seenWords.set(key, where);

      for (const f of ['translation', 'definitionFa', 'exampleFa']) {
        if (!rec[f]) errors.push(`${where} (${rec.word}): missing ${f}`);
        else if (!PERSIAN.test(rec[f])) errors.push(`${where} (${rec.word}): ${f} has no Persian text`);
      }
      for (const f of ['definition', 'example']) {
        if (!rec[f]) errors.push(`${where} (${rec.word}): missing ${f}`);
        else if (!LATIN.test(rec[f])) errors.push(`${where} (${rec.word}): ${f} has no English text`);
      }
      if (!/^\/.+\/$/.test(rec.ipa)) errors.push(`${where} (${rec.word}): IPA must be wrapped in slashes, got "${rec.ipa}"`);
      if (!POS.includes(rec.partOfSpeech)) errors.push(`${where} (${rec.word}): bad partOfSpeech "${rec.partOfSpeech}"`);

      const categories = splitList(rec.categories);
      if (!categories.length) errors.push(`${where} (${rec.word}): no categories`);
      for (const c of categories) if (!CATEGORIES.includes(c)) errors.push(`${where} (${rec.word}): unknown category "${c}"`);

      const list = (name) => {
        const out = splitList(rec[name]);
        for (const s of out) if (!LATIN.test(s)) errors.push(`${where} (${rec.word}): ${name} item has no English text "${s}"`);
        return out;
      };
      const synonyms = list('synonyms');
      const antonyms = list('antonyms');
      const wordFamily = list('wordFamily');

      if (!new RegExp('(^|[^A-Za-z])' + rec.word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '([^A-Za-z]|$)', 'i').test(rec.example)) {
        warnings.push(`${where} (${rec.word}): example does not contain the exact word`);
      }
      if (rec.usageNote && !PERSIAN.test(rec.usageNote)) errors.push(`${where} (${rec.word}): usageNote has no Persian text`);

      entries.push({
        id: `${level.toLowerCase()}-${String(entries.length + 1).padStart(3, '0')}`,
        word: rec.word,
        translation: rec.translation,
        ipa: rec.ipa,
        level,
        partOfSpeech: rec.partOfSpeech,
        definition: rec.definition,
        definitionFa: rec.definitionFa,
        example: rec.example,
        exampleFa: rec.exampleFa,
        synonyms,
        antonyms,
        wordFamily,
        categories,
        usageNote: rec.usageNote || '',
      });
    });
  }

  if (!entries.length) { errors.push(`No entries found for ${level}`); continue; }
  const json = '[\n' + entries.map((e) => '  ' + JSON.stringify(e)).join(',\n') + '\n]\n';
  writeFileSync(join(dataDir, `vocabulary-${level.toLowerCase()}.json`), json, 'utf8');
  summary[level] = entries.length;
}

// Category coverage report
const all = [];
for (const level of LEVELS) {
  try {
    const parsed = JSON.parse(readFileSync(join(dataDir, `vocabulary-${level.toLowerCase()}.json`), 'utf8'));
    all.push(...parsed);
  } catch { /* build error already reported */ }
}
const catCount = Object.fromEntries(CATEGORIES.map((c) => [c, 0]));
const posCount = {};
for (const e of all) {
  e.categories.forEach((c) => { catCount[c] = (catCount[c] || 0) + 1; });
  posCount[e.partOfSpeech] = (posCount[e.partOfSpeech] || 0) + 1;
}

console.log('Levels:', summary, 'Total:', all.length);
console.log('Categories:', catCount);
console.log('Parts of speech:', posCount);
if (warnings.length) {
  console.log(`\nWarnings (${warnings.length}):`);
  warnings.forEach((w) => console.log('  ! ' + w));
}
if (errors.length) {
  console.error(`\nErrors (${errors.length}):`);
  errors.forEach((e) => console.error('  x ' + e));
  process.exit(1);
}
console.log('\nData is valid.');
