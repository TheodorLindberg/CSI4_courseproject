# Fashion Pathfinder

A course recommender prototype for EDUPlaylist (Track 3 – Recommender System for Skills Development).
Macro-skill: **Fashion design and the fashion system**. Catalogue: 10 Politecnico di Milano courses
(5 BSc Fashion Design, 5 MSc Design for the Fashion System), AY 2026/27.

The student answers six questions. The app shows a grouped playlist (Start here / Go deeper / Apply it /
Later), explains every recommendation, lists the courses it left out and why, and links to the official pages.
Recommendation logic is plain, rule-based TypeScript with no ML. See [docs/recommendation-logic.md](docs/recommendation-logic.md).

## Run it

```bash
npm install --legacy-peer-deps
npx expo start            # scan the QR code with Expo Go (iOS camera / Android Expo Go app)
npx expo start --tunnel   # if your phone is on a different network
npx expo start --web      # browser, for the projector demo
```

## Checks

```bash
npx tsc --noEmit
npx expo lint
npm test                 # engine unit tests, persona tests, data validation
```

## Data workflow

The source of truth is the spreadsheet `../fashion-course-catalogue.xlsx` (README sheet inside explains every column).

1. Edit or add courses in the **Courses** sheet (blue = verified facts, orange = team interpretations, grey = formulas).
2. Add the source URLs to **Sources** and mark fields in **Verification**.
3. `npm run data:import` regenerates `src/data/courses.json` (needs Python 3 + `pip install openpyxl`).
4. `npm run data:validate` checks the JSON against the zod schema, sub-skill ids and `builds_on` references.

The app also validates the catalogue with zod at start-up, so a broken import fails loudly.

### Add a new sub-skill or macro-skill
Add a row in the **Taxonomy** sheet and a matching `w_<sub_skill_id>` column in **Courses**, then re-import.
Nothing in the UI is hard-coded to the fashion sub-skills.

## Structure

```
src/
  app/                 screens (Expo Router)
    (tabs)/index.tsx   intro + demo profiles
    (tabs)/catalogue   browse/filter + skill coverage
    (tabs)/schedule    "My plan" (bookmarked courses, in memory only)
    questionnaire.tsx  6-step stepper
    results.tsx        playlist groups, refine, score breakdown
    why-not.tsx        excluded courses with reasons
    course/[id].tsx    facts vs. interpretations, links
  engine/              pure recommender (no React) + tests
  data/                courses.json (generated), personas.json, zod schema
scripts/import_catalogue.py
docs/
```

Privacy: no backend, no login, no analytics. Answers live in React state and disappear when the app closes.

## Share it on the web

`npm run build:web` writes a static site to `dist/` (nothing is uploaded). Drag that folder onto
<https://app.netlify.com/drop> to get a link. `_redirects` makes direct links such as `/results` work there.
