# Mock Analysis

A free, open-source tool that shows you where you lost marks and what to study next. Take a mock on any platform, or the real exam, then add your result here.

- Exams: **SSC CGL Tier 1** and **IBPS CSA (Clerk) Mains**. Switch at the top of the page; each keeps its own results, target and plan. More can be added in one config file.
- No backend, login, paid APIs or trackers. Results stay in your browser (IndexedDB).
- Works offline and can be installed like an app.

> Not affiliated with the Staff Selection Commission, IBPS or any test platform.

## What you can add

| You have | You get |
|---|---|
| Totals for the whole test | How you took the test: accuracy, attempts, pace, marks lost, gap to your target |
| Numbers for each section, as right and wrong or as marks and attempts | All of that, plus section comparison and marks per minute |
| Right, wrong and skipped for each topic | All of that, plus weak topics, a topic map and how to prepare each one |

Rank, percentile, time and guesses are optional.

In IBPS CSA Mains, some questions carry 2 marks and some 1. Right and wrong answers then give only an estimate, and the app says so. Add your marks for the exact score.

Three ways to fill the form faster. Each only fills it in: you check the numbers before saving.

- **Paste result page:** copy the text of any platform's result page (or the text in a screenshot) and paste it, for the whole test or one section.
- **Mark my answers:** paste your answers and the answer key, for the whole test or one section. Then tag the mistakes with topics if you like.
- **Spreadsheet:** download a CSV template (counts by topic, or one row per question), fill it in, and choose the file.

## What you get

- **Report** for each result: diagnosis, where marks went, gap to target, sections, marks per minute, topics, what-if sliders, guessing.
- **Study plan:** set your exam date and hours. Topics come in order of marks at stake (how often asked × what you lose), a few a week, each with four steps to tick: learn, practise, timed set, revise. The last weeks are for revision and full mocks. Update it after new results; ticks are kept.
- **Progress:** score over time, each section over time, topics that moved, marks lost by topic across tests, and platforms compared.
- **IBPS CSA Mains only:** official 2025 cut-offs by state and category to set your target from, a check against your own minimum in each section, and good attempts from last year.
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
- **From marks to right and wrong:** marks and attempts together give one exact answer. If they don't, the form says the numbers can't both be right.
- **The headline** (careful, rushed, basics, accuracy, strong) comes from accuracy and share attempted. The cut points are our judgement; they are at the top of `insights.ts`.
- **Topic map:** a topic needs at least two misses and under 70% right to be "Fix first". One miss may be a slip.
- **How often a topic is asked** is an estimate. Exam bodies don't publish it.
- **What if:** when more answers become right, wrong and skipped shrink in proportion.
- **Route to target:** works down the biggest losses, and never asks for more than half of what you missed in one place.
- **Study plan:** uses your 5 latest results. Each topic's loss is mixed with its section's average, so one lucky answer doesn't decide. Mistakes without a topic are shared among the section's other topics. Rules are at the top of `plan.ts`.
- **Result page text:** looks for labels such as Correct, Incorrect and Skipped next to numbers, and checks they add up. If they don't, the form says so.

If topics are missing, the report says so and asks for them. It never guesses a weak topic.

## Add an exam

1. Copy `src/config/exams/ssc-cgl-tier1.ts` and change the sections, marking and topics. In each section, `perPaper` must add up to `questionCount`.
2. Add it to the end of the list in `src/config/exams/index.ts`. The exam switch, forms, reports and spreadsheets pick it up.
3. Add a made-up result to `src/config/sample.ts` for the "See a sample" link.

Tests check every exam in the list. `ibps-csa-mains.ts` shows the optional parts:

- `groups`: how many questions in a section carry how many marks
- `pattern` and `older`: past versions of the paper, for older tests
- `sectionCutoffs`, `cutoffs` and `goodAttempts`

### Where the IBPS numbers come from

| What | Source |
|---|---|
| Questions, marks, minutes, quarter penalty, a cut-off in every section | IBPS notifications [CRP CSA-XVI](https://www.ibps.in/wp-content/uploads/Notification_CRP_CSA_XVI-Final.pdf) (2026) and [CRP CSA-XV](https://www.ibps.in/wp-content/uploads/DetailedNotification_CRP_CSA_XV_Final_for_Website_12.9.2025.pdf) (2025) |
| 2025 cut-offs | Annexure B of the IBPS notice of 2 March 2026 ([copy](https://img2.freejobalert.com/news/2026/03/ibps-clerk-mains-cut-off-marks-69a52c97b65ba85887708.pdf)) |
| 2-mark and 1-mark questions | [Guidely's analysis](https://guidely.in/exams/bank-insurance/ibps-clerk-mains-exam-analysis) of the 2025 papers. For 2026 it is worked out from the section totals |
| Topic frequency and good attempts | Our estimate from analyses by Guidely, [Physics Wallah](https://www.pw.live/banking/exams/ibps-clerk-mains-exam-analysis-2025), [PracticeMock](https://www.practicemock.com/blog/ibps-clerk-mains-exam-analysis-2025/) and [Testbook](https://testbook.com/news/ibps-clerk-mains-exam-analysis-2025/) |
| The 190-question paper of 2024 | News reports; the original notification is no longer online |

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
