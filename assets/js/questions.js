// Builds quiz and challenge questions from the vocabulary dataset.
// Every question is generated on the fly from real dataset entries.
import { shuffle } from './core.js';

function escapeRegex(text) {
  return String(text).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export function blankSentence(example, word) {
  const re = new RegExp(`\\b${escapeRegex(word)}\\b`, 'i');
  if (!re.test(example)) return null;
  return example.replace(re, '______');
}

export function wordShape(word) {
  const letters = Array.from(word);
  const rest = letters.slice(1).map(() => '_').join(' ');
  return `${letters[0]} ${rest}`.trim();
}

function pickDistinct(pool, excludedKeys, count, keyFn, prefers) {
  const seen = new Set(excludedKeys);
  const out = [];
  const tiers = [...prefers, () => true];
  for (const prefer of tiers) {
    for (const candidate of shuffle(pool)) {
      if (out.length >= count) return out;
      if (!prefer(candidate)) continue;
      const key = keyFn(candidate);
      if (seen.has(key)) continue;
      seen.add(key);
      out.push(candidate);
    }
  }
  return out;
}

const lower = (text) => String(text || '').toLowerCase();

/**
 * Returns a question object or null when the entry cannot support the type.
 * Question shape:
 * { type, entry, title, prompt, promptLang, ipa?, speakText?, shape?,
 *   options: [{text, lang}], answer: {text, lang} }
 */
export function makeQuestion(entry, pool, type) {
  const samePosLevel = (e) => e.id !== entry.id && e.partOfSpeech === entry.partOfSpeech && e.level === entry.level;
  const sameLevel = (e) => e.id !== entry.id && e.level === entry.level;
  const base = { type, entry };

  if (type === 'en-fa') {
    const distractors = pickDistinct(pool, [lower(entry.translation)], 3, (e) => lower(e.translation), [samePosLevel, sameLevel]);
    if (distractors.length < 3) return null;
    return {
      ...base,
      title: 'معنی این واژه چیست؟',
      prompt: entry.word,
      promptLang: 'en',
      ipa: entry.ipa,
      speakText: entry.word,
      options: shuffle([{ text: entry.translation, lang: 'fa' }, ...distractors.map((e) => ({ text: e.translation, lang: 'fa' }))]),
      answer: { text: entry.translation, lang: 'fa' },
    };
  }

  if (type === 'fa-en') {
    const distractors = pickDistinct(pool, [lower(entry.word)], 3, (e) => lower(e.word), [samePosLevel, sameLevel]);
    if (distractors.length < 3) return null;
    return {
      ...base,
      title: 'کدام کلمهٔ انگلیسی این معنی را دارد؟',
      prompt: entry.translation,
      promptLang: 'fa',
      options: shuffle([{ text: entry.word, lang: 'en' }, ...distractors.map((e) => ({ text: e.word, lang: 'en' }))]),
      answer: { text: entry.word, lang: 'en' },
    };
  }

  if (type === 'definition') {
    const distractors = pickDistinct(pool, [lower(entry.word)], 3, (e) => lower(e.word), [samePosLevel, sameLevel]);
    if (distractors.length < 3) return null;
    return {
      ...base,
      title: 'کدام واژه با این تعریف مطابقت دارد؟',
      prompt: entry.definition,
      promptLang: 'en',
      options: shuffle([{ text: entry.word, lang: 'en' }, ...distractors.map((e) => ({ text: e.word, lang: 'en' }))]),
      answer: { text: entry.word, lang: 'en' },
    };
  }

  if (type === 'sentence') {
    const blanked = blankSentence(entry.example, entry.word);
    if (!blanked) return null;
    const distractors = pickDistinct(pool, [lower(entry.word)], 3, (e) => lower(e.word), [samePosLevel, sameLevel]);
    if (distractors.length < 3) return null;
    return {
      ...base,
      title: 'کلمهٔ درست را در جای خالی بگذار.',
      prompt: blanked,
      promptLang: 'en',
      options: shuffle([{ text: entry.word, lang: 'en' }, ...distractors.map((e) => ({ text: e.word, lang: 'en' }))]),
      answer: { text: entry.word, lang: 'en' },
    };
  }

  if (type === 'missing-word') {
    const blanked = blankSentence(entry.example, entry.word);
    if (!blanked) return null;
    const distractors = pickDistinct(pool, [lower(entry.word)], 3, (e) => lower(e.word), [samePosLevel, sameLevel]);
    if (distractors.length < 3) return null;
    return {
      ...base,
      title: 'کلمهٔ جاافتاده را پیدا کن.',
      prompt: blanked,
      promptLang: 'en',
      shape: wordShape(entry.word),
      options: shuffle([{ text: entry.word, lang: 'en' }, ...distractors.map((e) => ({ text: e.word, lang: 'en' }))]),
      answer: { text: entry.word, lang: 'en' },
    };
  }

  if (type === 'synonym') {
    if (!entry.synonyms || !entry.synonyms.length) return null;
    const answer = entry.synonyms[Math.floor(Math.random() * entry.synonyms.length)];
    const banned = [lower(entry.word), lower(answer), ...entry.synonyms.map(lower), ...entry.antonyms.map(lower)];
    const distractors = pickDistinct(pool, banned, 3, (e) => lower(e.word), [samePosLevel, sameLevel]);
    if (distractors.length < 3) return null;
    return {
      ...base,
      title: 'مترادف درست برای این واژه کدام است؟',
      prompt: entry.word,
      promptLang: 'en',
      ipa: entry.ipa,
      options: shuffle([{ text: answer, lang: 'en' }, ...distractors.map((e) => ({ text: e.word, lang: 'en' }))]),
      answer: { text: answer, lang: 'en' },
    };
  }

  return null;
}

const QUIZ_TYPES = ['en-fa', 'fa-en', 'definition', 'sentence'];
const CHALLENGE_TYPES = ['sentence', 'synonym', 'definition', 'en-fa', 'missing-word'];

export function quizTypeSequence() {
  return shuffle(QUIZ_TYPES);
}

export function challengeTypeSequence(count = 8) {
  const first = shuffle(CHALLENGE_TYPES);
  const second = shuffle(CHALLENGE_TYPES).slice(0, Math.max(0, count - first.length));
  return shuffle([...first, ...second]).slice(0, count);
}

const ALL_TYPES = ['en-fa', 'fa-en', 'definition', 'sentence', 'missing-word', 'synonym'];

export function buildQuestions(pool, count, types) {
  const source = shuffle(pool);
  const questions = [];
  const usedIds = new Set();
  const fallback = [...types, ...ALL_TYPES];

  for (const entry of source) {
    if (questions.length >= count) break;
    if (usedIds.has(entry.id)) continue;
    const wanted = types[questions.length % types.length];
    const order = [wanted, ...fallback.filter((t) => t !== wanted)];
    for (const type of order) {
      const q = makeQuestion(entry, pool, type);
      if (q) {
        questions.push(q);
        usedIds.add(entry.id);
        break;
      }
    }
  }
  return questions;
}
