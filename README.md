# Mock Analysis

A free, open-source tool that shows you where you lost marks and what to study next. Take a mock on any platform, or the real exam, then add your result here.

- First exam: **SSC CGL Tier 1**. More can be added in one config file.
- No backend, login, paid APIs or trackers. Results stay in your browser (IndexedDB).
- Works offline and can be installed like an app.

> Not affiliated with the Staff Selection Commission or any test platform.

## What you can add

| You have | You get |
|---|---|
| Totals for the whole test | How you took the test: accuracy, attempts, pace, marks lost, gap to your target |
| Numbers for each section, as right and wrong or as marks and attempts | All of that, plus section comparison and marks per minute |
| Right, wrong and skipped for each topic | All of that, plus weak topics, a topic map and how to prepare each one |

Rank, percentile, time and guesses are optional.

Three ways to fill the form faster. Each only fills it in: you check the numbers before saving.

- **Paste result page:** copy the text of any platform's result page (or the text in a screenshot) and paste it. The overall numbers are read.
- **Mark my answers:** paste your answers and the answer key, for the whole test or one section. Then tag the mistakes with topics if you like.
- **Spreadsheet:** download a CSV template (counts by topic, or one row per question), fill it in, and choose the file.

## What you get

- **Report** for each result: diagnosis, where marks went, gap to target, sections, marks per minute, topics, what-if sliders, guessing.
- **Study plan:** set your exam date and hours. Topics come in order of marks at stake (how often asked × what you lose), a few a week, each with four steps to tick: learn, practise, timed set, revise. The last weeks are for revision and full mocks. Update it after new results; ticks are kept.
- **Progress:** score over time, each section over time, topics that moved, marks lost by topic across tests, and platforms compared.
- **Backup and restore:** a file with everything, for a new phone or browser.

## Run it

```bash
npm install
npm run dev            # http://localhost:5173
npm test               # calculations, form checks, screens, storage, colour contrast
npm run build          # type-check and build to dist/
npm run build:preview  # one self-contained HTML file in dist-preview/
```

### Deploy

- **Cloudflare Pages:** build command `npm run build`, output directory `dist`, environment variable `NODE_VERSION` = `22`.
- **GitHub Pages:** `npm run build:pages` builds for `https://<user>.github.io/mock01/` (change `BASE_PATH` in `package.json` for another repository name), then publish `dist/` to the `gh-pages` branch.
- **Vercel:** import the repository. It detects Vite, and `vercel.json` handles page links and headers.

## How the numbers are worked out

Everything is in `src/engine/`, in plain TypeScript with tests.

- **Marks lost:** a skipped question loses its marks; a wrong one also loses the penalty (2 + 0.5 = 2.5 in SSC CGL).
- **From marks to right and wrong:** marks and attempts together give one exact answer. If they don't, the form says the numbers can't both be right.
- **The headline** (careful, rushed, basics, accuracy, strong) comes from accuracy and share attempted. The cut points are our judgement; they are at the top of `insights.ts`.
- **Topic map:** a topic needs at least two misses and under 70% right to be "Fix first". One miss may be a slip.
- **How often a topic is asked** is an estimate. SSC doesn't publish it.
- **What if:** when more answers become right, wrong and skipped shrink in proportion.
- **Route to target:** works down the biggest losses, and never asks for more than half of what you missed in one place.
- **Study plan:** uses your 5 latest results. Each topic's loss is mixed with its section's average, so one lucky answer doesn't decide. Mistakes without a topic are shared among the section's other topics. Rules are at the top of `plan.ts`.
- **Result page text:** looks for labels such as Correct, Incorrect and Skipped next to numbers, and checks they add up. If they don't, the form says so.

If topics are missing, the report says so and asks for them. It never guesses a weak topic.

## Add an exam

1. Copy `src/config/exams/ssc-cgl-tier1.ts` and change the marking, sections and topics. In each section, `perPaper` must add up to `questionCount`.
2. Add it to the list in `src/config/exams/index.ts`.

Tests check every exam in the list. The app shows one exam at a time for now (`exam` in the same file).

## Design system

Calm glass in soft window light, in two looks that follow the device's light or dark setting: **Sage** (dark) and **Sand** (light).

- **Tokens:** every colour, size, space (4 px base), radius, shadow and duration is in `src/styles/tokens.css`. Tailwind's own palette is removed, so components can only use tokens.
- **Glass:** `glass-edge` draws the lit hairline. `glass-float` and `glass-art` also blur what is behind them. Blur is slow on cheap phones, so cards don't use it.
- **Contrast:** `tests/contrast.test.ts` checks text on every glass layer against WCAG AA. Write colours as hex, with alpha as the last two digits.
- **Artwork:** original 3D renders. Re-render with `scripts/art/stones.py` (needs `pip install bpy`). App icons come from `node scripts/make-icons.cjs` (needs Playwright).

## Project layout

```
src/
  config/      exams, topics and tips, the sample result
  engine/      scoring, insights, study plan, progress, backup, and turning the form into a result
  importers/   result page text, answers and key, spreadsheets
  storage/     IndexedDB
  screens/     Home, Add (and edit), Report, Study plan, Progress
  components/  report/, form/, import/, charts/ and ui/
  hooks/       saved results, theme, install prompt
tests/         Vitest suites
scripts/       app icons, artwork, single-file preview
```

## License

MIT
