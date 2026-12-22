# واژگان انگلیسی — English Vocabulary Learning Platform

A complete, static English vocabulary learning platform for Persian-speaking learners in Iran. The interface is in Persian (RTL), the learning content is in English and Persian, and the whole product runs from static files on GitHub Pages.

> This project has no final brand name yet. The interface uses the neutral title «واژگان انگلیسی» and shows no logo or favicon.

## Features

- **Home dashboard** — hero, daily word, quick access, level overview, topic preview, and a session-only activity summary with a quick challenge.
- **Vocabulary explorer** (`pages/vocabulary.html`) — search in English or Persian, filter by level, category and part of speech, sort, and open a detail page.
- **Word detail** (`pages/word.html`) — word, IPA, part of speech, Persian translation, English definition, example with Persian translation, synonyms, antonyms, word family, usage notes, pronunciation, and related words.
- **Flashcards** (`pages/flashcards.html`) — flip animation, previous/next, shuffle, level and category filters, keyboard controls, in-session progress.
- **Quiz** (`pages/quiz.html`) — four question types (EN→FA, FA→EN, word from definition, missing word in a sentence), immediate feedback, score, final results and review, restart.
- **Sentence Builder** (`pages/sentence-builder.html`) — arrange shuffled words into the original sentence, check, see the answer, hear the pronunciation.
- **Challenges** (`pages/challenges.html`) — rounds of short mixed challenges: missing word, synonym, definition match, Persian translation, sentence completion.
- **CEFR levels** (`pages/levels.html`) and **Categories** (`pages/categories.html`) — level explanations with word counts computed from the real dataset, and topic cards that lead to filtered vocabulary lists.
- **Daily word** — chosen deterministically from the current date (no storage, no API).
- **Pronunciation** — Web Speech API with an English voice when available. When speech synthesis is not available, the buttons are disabled and explained.
- **Light / dark theme** — follows `prefers-color-scheme`, toggleable for the current page session only.
- **Accessibility** — semantic landmarks, skip link, visible focus states, labelled controls, `aria-live` announcements, `prefers-reduced-motion` support.

## Architecture (strictly static)

- HTML5, modern CSS, vanilla JavaScript (ES6 modules), static JSON data, local assets.
- No backend, database, API, authentication, SSR, external services, or external requests.
- No persistent browser storage at all: no `localStorage`, `sessionStorage`, `IndexedDB`, or application cookies. All progress lives in page memory and disappears on navigation, refresh, or close.
- Relative paths only (`assets/...`, `../assets/...`, and `data/...` fetched through `data-base` on `<html>`), so the site works under a repository subpath such as `https://<user>.github.io/<repo>/`.

## Vocabulary data

About 1,000 curated entries across four CEFR levels, compiled from readable TSV sources into static JSON:

| Level | Words |
| --- | ---: |
| A1 | 279 |
| A2 | 264 |
| B1 | 276 |
| B2 | 247 |
| **Total** | **1,066** |

- Sources: `tools/sources/*.tsv` (13 fields per line, separated by ` | `).
- Compiler: `tools/build-data.mjs` — reads the TSV files, validates rows, removes duplicates, assigns IDs (`a1-001`…), and writes `data/vocabulary-{a1,a2,b1,b2}.json`.
- The compiler also prints non-fatal warnings for examples that use an inflected form of the word.
- `data/categories.json` (14 topics) and `data/levels.json` (A1–B2 descriptions, "can do" statements, tips) are hand-written static files. Word counts in the UI are computed from the dataset at load time.

## Project structure

```text
/
├── index.html
├── 404.html
├── pages/
│   ├── vocabulary.html
│   ├── word.html
│   ├── flashcards.html
│   ├── quiz.html
│   ├── sentence-builder.html
│   ├── challenges.html
│   ├── levels.html
│   └── categories.html
├── assets/
│   ├── css/main.css, pages.css
│   ├── js/core.js + one module per page
│   └── fonts/ (Vazirmatn woff2 + OFL license)
├── data/
│   ├── vocabulary-a1.json … vocabulary-b2.json
│   ├── categories.json
│   └── levels.json
├── tools/
│   ├── build-data.mjs
│   ├── validate-site.mjs
│   └── sources/*.tsv
└── README.md
```

## Local preview

Use any static file server that serves the repository under a subpath, for example:

```bash
# from the parent folder of this repository
python -m http.server 8080
# then open http://127.0.0.1:8080/<repository-folder>/
```

Opening the files with `file://` will not work because the pages load JSON data and ES modules over HTTP.

## Build the data

Requires Node.js 18+.

```bash
node tools/build-data.mjs
```

## Validate the site

```bash
node tools/validate-site.mjs
```

Checks included: forbidden storage/backend patterns, broken internal links and assets, root-relative paths, required element IDs, duplicate IDs, script references, static class usage, JSON validity, duplicate words and IDs, and category coverage.

## Deploy to GitHub Pages

1. Push the repository to GitHub (`main` branch).
2. In the repository, open **Settings → Pages**.
3. Under **Build and deployment**, select **Deploy from a branch**, then branch `main` and folder `/ (root)`.
4. Save. The site will be published at `https://<user>.github.io/<repo>/`.

No build step is needed for deployment: the committed HTML, CSS, JS, JSON and font files are the site. `.nojekyll` disables Jekyll processing.

## Font

Vazirmatn (SIL Open Font License 1.1), self-hosted in `assets/fonts/`. See `assets/fonts/Vazirmatn-LICENSE.txt`.

## Notes

- The site is in Persian; English words, IPA, examples and quiz prompts use `lang="en" dir="ltr"`.
- Quiz and exercise content comes directly from the vocabulary dataset; optional fields such as usage notes are left empty where no reliable information exists.
- CEFR levels here are for organizing the learning path only and do not represent official certification.
