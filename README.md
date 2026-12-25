# Mock Analysis

A free, open-source tool that shows you where you lost marks and what to study next. Take a mock on any platform, or the real exam, then add your result here.

- Exams: **SSC CGL Tier 1**, **IBPS CSA (Clerk) Mains**, **XAT** and **CAT**. Switch at the top of the page; each keeps its own results, target and plan. More can be added in one config file.
- No backend, login, paid APIs or trackers. Results stay in your browser (IndexedDB).
- Works offline and can be installed like an app.

> Not affiliated with the Staff Selection Commission, IBPS, XLRI, the IIMs or any test platform.

## What you can add

| You have | You get |
|---|---|
| Totals for the whole test | How you took the test: accuracy, attempts, pace, marks lost, gap to your target |
| Numbers for each section, as right and wrong or as marks and attempts | All of that, plus section comparison and marks per minute |
| Right, wrong and skipped for each topic | All of that, plus weak topics, a topic map and how to prepare each one |

Rank, percentile, time and guesses are optional.

In IBPS CSA Mains, some questions carry 2 marks and some 1. Right and wrong answers then give only an estimate, and the app says so. Add your marks for the exact score. You can also enter marks and attempts, or only marks from a scorecard. The report then says what can't be known.

In XAT, each question left blank after the first 12 takes away 0.10, counted across the three main sections. The app works this out for you. General Knowledge has its own part of the report, since it doesn't count towards the score or percentile.

In CAT, a wrong typed answer costs nothing and a wrong multiple-choice answer costs 1. Right and wrong alone give an estimate with a range. Add your marks, or mark your answers against a key with question numbers, for the exact score.

Four ways to fill the form faster. Each only fills it in: you check the numbers before saving.

- **Upload photo or PDF:** choose screenshots, photos or a PDF of your result. They are read in your browser and never uploaded. Clear screenshots work best; numbers that can't be read are left blank.
- **Paste result page:** copy the text of any platform's result page (or the text in a screenshot) and paste it. The overall numbers are read. Except in SSC CGL, each section is read too when the page names it.
- **Mark my answers:** paste your answers and the answer key, for the whole test or one section. Then tag the mistakes with topics if you like.
- **Spreadsheet:** download a CSV template (counts by topic, or one row per question), fill it in, and choose the file.

## What you get

- **Report** for each result: diagnosis, where marks went, gap to target, sections, marks per minute, topics, what-if sliders, guessing.
- **Study plan:** set your exam date and hours. Topics come in order of marks at stake (how often asked × what you lose), a few a week, each with four steps to tick: learn, practise, timed set, revise. The last weeks are for revision and full mocks. Update it after new results; ticks are kept.
- **Several mocks at once:** type them, choose one photo or PDF for each, or fill a spreadsheet with a row for each. Progress then shows what they say together (rising or falling, weakest section, attempts against score, topics missed again and again) and puts them side by side.
- **Progress:** score, accuracy and attempts over time, each section over time, topics that moved, marks lost by topic across tests, and platforms compared.
- **IBPS CSA Mains, XAT and CAT:** good attempts in recent papers, time advice, what to attempt first, a plan for each day, and an "About this exam" page with sources.
- **Cut-offs:** official 2025 IBPS cut-offs by state and category; XLRI's official 2025 percentiles for XAT; official minimum percentiles of five IIMs for CAT 2026. For XAT and CAT you can also see about how many marks a percentile took in 2026, which is an estimate from coaching sites.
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

- **Different marks in one section:** without your marks, each question counts as the section's average. The report shows how low and how high the score could really be. With your marks, the average is scaled so that all your mistakes explain exactly the marks you lost.
- **Marks lost:** a skipped question loses its marks; a wrong one also loses the penalty (2 + 0.5 = 2.5 in SSC CGL).
- **Percentiles:** entered ones come first. For a mock without them, marks are turned into an estimate by straight lines between the points in the exam's config. Below the lowest point the app says it can't tell. It never estimates from the scaled marks of a real scorecard.
- **From marks to right and wrong:** marks and attempts together give one exact answer. If they don't, the form says the numbers can't both be right.
- **The headline** (careful, rushed, basics, accuracy, strong) comes from accuracy and share attempted. The cut points are our judgement; they are at the top of `insights.ts`.
- **Topic map:** a topic needs at least two misses and under 70% right to be "Fix first". One miss may be a slip.
- **How often a topic is asked** is an estimate. Exam bodies don't publish it.
- **What if:** when more answers become right, wrong and skipped shrink in proportion.
- **Route to target:** works down the biggest losses, and never asks for more than half of what you missed in one place.
- **Study plan:** uses your 5 latest results. Each topic's loss is mixed with its section's average, so one lucky answer doesn't decide. Mistakes without a topic are shared among the section's other topics. Rules are at the top of `plan.ts`.
- **Insights across mocks:** a sentence appears only with enough behind it: a change of 3 points, a swing of 15, four mocks for attempts against score, or a topic missed in at least two mocks and half of them. The limits are in `progress.ts`.
- **Photos and PDFs:** [Tesseract.js](https://github.com/naptha/tesseract.js) reads pictures and [PDF.js](https://github.com/mozilla/pdf.js) reads PDFs, both Apache-2.0. `src/importers/layout.ts` then puts each label next to its nearest number and rebuilds tables. The reader's files (about 7 MB) are copied into `public/ocr` when you run or build the app, and a browser downloads them only on first use.
- **Result page text:** looks for labels such as Correct, Incorrect and Skipped next to numbers, and checks they add up. If they don't, the form says so.

If topics are missing, the report says so and asks for them. It never guesses a weak topic.

## Add an exam

1. Copy `src/config/exams/ssc-cgl-tier1.ts` and change the sections, marking and topics. In each section, `perPaper` must add up to `questionCount`.
2. Add it to the end of the list in `src/config/exams/index.ts`. The exam switch, forms, reports and spreadsheets pick it up.
3. Add a made-up result to `src/config/sample.ts` for the "See a sample" link.

Tests check every exam in the list. `ibps-csa-mains.ts` shows the optional parts:

- `groups`: how many questions in a section carry how many marks
- `pattern` and `older`: past versions of the paper, for older tests
- `sectionCutoffs`, `cutoffs` (marks) and `goodAttempts`
- `guided`: order of attempt, time advice, section-wise pasting, a plan for each day, and a short revision plan in the last 10 days
- `about`: the "About this exam" page. Every fact needs a source link; estimates and unverified points are listed apart

`xat.ts` and `cat.ts` show the rest:

- `skips`: a penalty for leaving too many questions
- `separate`: a section kept out of the score, percentile and plan, with the reason
- `sharedClock`: sections that share one time limit
- `penalty` inside `groups`, and `penaltyVaries`: questions with the same marks but a different penalty
- `calls` and `percentiles`: what institutes ask for, and about how many marks a percentile took

### Update XAT and CAT each year

- **XAT:** read the "Quick Overview" PDF on xatonline.in. The number of free skips changed from 8 to 12 for 2027. Put old numbers in `older`.
- **CAT:** the pattern here is from five analyses that agree, not from the official bulletin, which could not be read automatically. Check it against the bulletin on iimcat.ac.in, then update `calls` from each IIM's admission policy.

### Update IBPS CSA Mains each year

Everything is in `src/config/exams/ibps-csa-mains.ts`.

1. Read the new notification, corrigenda and Main exam handout on ibps.in. Don't rely on other sites: in 2026 most of them showed an older pattern.
2. Copy today's numbers into `older`, then change the sections.
3. Update `about`, including its `checked` date.
4. After the results, save the official "minimum scores" list in `src/config/cutoffs/`. IBPS takes these notices down later.

## Design system

Calm glass in soft window light, in two looks that follow the device's light or dark setting: **Sage** (dark) and **Sand** (light).

- **Tokens:** every colour, size, space (4 px base), radius, shadow and duration is in `src/styles/tokens.css`. Tailwind's own palette is removed, so components can only use tokens.
- **Glass:** `glass-edge` draws the lit hairline. `glass-float` and `glass-art` also blur what is behind them. Blur is slow on cheap phones, so cards don't use it.
- **Contrast:** `tests/contrast.test.ts` checks text on every glass layer against WCAG AA. Write colours as hex, with alpha as the last two digits.
- **Artwork:** original 3D renders. Re-render with `scripts/art/stones.py` (needs `pip install bpy`). App icons come from `node scripts/make-icons.cjs` (needs Playwright).

## Project layout

```
src/
  config/      exams, topics and tips, cut-offs, sample results
  engine/      scoring, insights, study plan, progress, backup, and turning the form into a result
  importers/   photos and PDFs, result page text, answers and key, spreadsheets
  storage/     IndexedDB
  screens/     Home, Add (and edit), Add several, Report, Study plan, Progress, About
  components/  report/, form/, import/, charts/ and ui/
  hooks/       saved results, theme, install prompt
tests/         Vitest suites
scripts/       app icons, artwork, single-file preview
```

## License

MIT
