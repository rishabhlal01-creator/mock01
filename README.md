# Mock Test

A free, open-source mock test app. Take a realistic timed mock, then see exactly what to study next.

- No backend, no login, no paid APIs, no trackers. Everything is saved in your browser (IndexedDB).
- First exam: **SSC CGL Tier 1** pattern: 4 sections × 25 questions, 15 minutes per section, +2 / −0.5.
- The sample question bank has **5 original, AI-generated questions per section**, each answer checked by a test.

> Not affiliated with the Staff Selection Commission. Exam names describe the pattern only.

## Run it

```bash
npm install
npm run dev        # http://localhost:5173
npm test           # scoring, timer, section locking, storage, question data, contrast
npm run build      # type-check and build to dist/
npm run build:preview  # one self-contained HTML file in dist-preview/, for sandboxed hosts
```

If the browser blocks IndexedDB (some private modes, sandboxed frames), tests are kept in memory instead: everything works, but a reload starts fresh.

### Deploy to Cloudflare Pages

1. In the Cloudflare dashboard, create a Pages project and connect this GitHub repository.
2. Build command: `npm run build`. Output directory: `dist`. Set the environment variable `NODE_VERSION` to `22`.
3. Deploy. No other settings, keys or services are needed.

`public/_redirects` sends every URL to the app, and `public/_headers` sets caching and security headers.

### Deploy to Vercel

Import the repository in Vercel; it detects Vite and needs no settings. `vercel.json` handles page links and headers.

### Install and offline use

The app is an installable PWA. After the first visit everything, including tests and analytics, works offline. Icons are rendered from the logo with `node scripts/make-icons.cjs` (needs Playwright).

## How the test works

- **Save & Next** saves the picked option and moves on. Moving away without saving drops the pick, as in the real exam.
- **Mark for Review & Next** saves the pick (if any) and flags the question. Answered-and-marked questions are scored.
- **Clear** removes the answer.
- Each section has its own timer. When it reaches 0 the section **locks** and the next one starts. You can also finish a section early; its unused time is lost.
- Progress is saved after every action and every second. A refresh restores everything. The timer only runs while the test page is open.

Keyboard: `1`–`4` / `A`–`D` choose, `Enter` / `N` save & next, `M` mark, `C` clear, `P` / `←` previous, `G` palette, `?` all shortcuts.

## How analytics works

- **Accuracy** is correct ÷ answered. Skipped questions don't lower it.
- **Weakest topics** are ranked by correct ÷ all questions seen, so skipping a topic does count against it. Ties go to the topic with more wrong answers, then the slower one. With a small question bank, one wrong answer is enough to list a topic.
- **Time** is counted for the question on screen, across all visits to it.
- **Report wrong question** opens a prefilled issue in the repository set in `src/config/app.ts`. Change it if you fork the project.

## Add questions

Questions live in `src/data/questions/<exam-id>/`, one JSON file per section. Each question:

```json
{
  "id": "cgl1-qa-006",
  "section": "quantitative-aptitude",
  "topic": "Percentage",
  "question": "What is 15% of 240?",
  "options": ["32", "36", "38", "42"],
  "answer": 1,
  "explanation": "15% of 240 = 0.15 × 240 = 36.",
  "difficulty": "easy",
  "source": "AI-generated"
}
```

| Field | Rules |
|---|---|
| `id` | Unique across the exam. Never reuse or change an id: past attempts refer to it. |
| `section` | One of the section ids in the exam config. |
| `topic` | Free text. Add a practice tip for new topics in `src/data/topics/<exam-id>.json`. |
| `question` | Text. Use `\n` for a line break. |
| `options` | 2 or more distinct choices. |
| `answer` | Index of the correct option, **counting from 0**. |
| `difficulty` | `easy`, `medium` or `hard`. |
| `source` | Where it came from, e.g. `AI-generated` or `Contributed by @name`. Write your own questions; don't copy coaching material. |

Run `npm test` after editing. It fails with a clear message for duplicate ids, a wrong `answer` index, an unknown section, and other mistakes.

Any number of questions works. Each section uses up to its configured `questionCount` (25); with fewer, it uses all of them, and the maximum score adjusts.

## Add an exam

1. Create `src/config/exams/<exam-id>.ts` with the pattern: sections (each with a short name and icon), question count and minutes per section, marking scheme, shuffle switches. Copy `ssc-cgl-tier1.ts` as a start.
2. Add question files under `src/data/questions/<exam-id>/` and topic tips in `src/data/topics/<exam-id>.json`.
3. Register it in `src/config/exams/index.ts` with a `loadQuestions` function that returns those questions, and `practiceTips` with the topic tips.

The tests automatically validate every registered exam's questions.

## Design system

Calm glass in soft window light: translucent panes with a lit hairline edge, leaf shadows on the backdrop, light headings in Mona Sans, pill buttons and rounded tiles. Two looks, switched with the sun/moon button:

- **Sage** (dark): muted green, cream buttons, gold highlights.
- **Sand** (light): warm sand and taupe, amber buttons.

The app starts in whichever matches the device's light or dark setting.

How it is built:

- **Tokens:** every colour, type size, weight, space (4 px base), radius, shadow, blur and duration lives in `src/styles/tokens.css`. `src/styles/index.css` maps them into Tailwind and removes Tailwind's default palette, so components can only use tokens.
- **Glass:** `glass-edge` draws the lit hairline. `glass-float` (bars, dock, dialogs, tooltips) and `glass-art` (panes over artwork) also blur what is behind them. Blur is costly on cheap phones, so cards don't use it.
- **Artwork:** original 3D renders made for this project, in `src/assets`. Re-render them with `scripts/art/stones.py` (needs `pip install bpy`). Icons come from `node scripts/make-icons.cjs`.
- **Contrast:** `tests/contrast.test.ts` checks text on every glass layer over the lightest and darkest points of the backdrop (WCAG AA). Write colours as hex, with alpha as the last two digits, so the test can read them.
- Glass turns solid for people who ask their device for reduced transparency or more contrast. Motion stops with reduced motion.

## Project layout

```
src/
  config/      app settings and exam configs
  assets/      artwork and leaf shadows
  data/        question banks and topic tips (JSON)
  engine/      plain TypeScript: paper building, session reducer and timer, scoring, analytics, validation
  storage/     IndexedDB
  hooks/       session clock and saving, shortcuts, theme, media query
  components/  ui/ (Button, Modal, Badge…), test/ (Palette, QuestionPanel, Timer…) and charts/
  screens/     one file per route
tests/         Vitest suites
scripts/       app icons, artwork renders, single-file preview
```

## License

MIT
