# Fashion Pathfinder

A course recommender prototype for EDUPlaylist (Track 3 – Recommender System for Skills Development).
Macro-skill: **Fashion design and the fashion system**. Catalogue: 20 Politecnico di Milano courses
(10 BSc Fashion Design, taught in Italian; 10 MSc Design for the Fashion System, taught in English), AY 2026/27.

The student answers six questions. The app shows a grouped playlist (Start here / Go deeper / Apply it /
Later), explains every recommendation, lists the courses it left out and why, and links to the official pages.
The recommendation logic is plain, rule-based TypeScript with no AI or machine learning.

**Contents:** [Run it](#run-it) · [Share it with friends](#share-it-with-friends) · [Review tool](#review-tool-edit-courses-ratings-and-personas-in-the-browser) · [How the app works](#how-the-app-works) ·
[Where the course data is stored](#where-the-course-data-is-stored) · [How the questionnaire is used](#how-the-questionnaire-is-used) ·
[How recommendations are calculated](#how-recommendations-are-calculated) · [Data workflow](#data-workflow) ·
[Checks](#checks) · [Structure](#structure) · [Known weak points](#known-weak-points)

---

## Run it

```bash
npm install --legacy-peer-deps
npx expo start            # scan the QR code with Expo Go (iOS camera / Android Expo Go app)
npx expo start --tunnel   # if your phone is on a different network
npx expo start --web      # browser, for the projector demo
```

`--legacy-peer-deps` is needed because of a small React version mismatch between packages; use it for every install.

---

## Share it with friends

The simplest way is a website link: friends open it in any browser on a phone or laptop, with nothing to install.

1. Build the web version (nothing is uploaded):
   ```bash
   npm run build:web
   ```
   This writes a static website to `dist/`.
2. Go to <https://app.netlify.com/drop> and drag the whole `dist` folder onto the page.
3. Netlify gives you a link such as `https://something-random.netlify.app`. Create a free account when asked,
   otherwise the site is deleted after about an hour.
4. Send the link. On a phone, Share → **Add to Home Screen** makes it open like an app.

**To update it later:** run `npm run build:web` again (after `npm run data:import` if you edited the spreadsheet),
then in Netlify open your site → **Deploys** and drag in the new `dist` folder. The link stays the same.

What `npm run build:web` (`scripts/build_web.sh`) does on top of `expo export`:
- adds `dist/_redirects`, so direct links such as `/results` or `/course/fashion-craft` open the app instead of a 404;
- moves the icon fonts out of a folder called `node_modules`, because some hosts skip folders with that name.

Other ways to share:

| Option | When to use it |
|---|---|
| **Expo Go**: `npx expo start --tunnel`, send the QR code | Show the phone version live. Friends need the Expo Go app, and it only works while your computer runs the command |
| **Installable app** (Android APK or iPhone TestFlight via Expo EAS Build) | Only if you need a real app. Needs an Expo account; iPhone needs a paid Apple Developer account |

Anyone with the link can open the app. It contains only public course information (including lecturers' names).
Nothing users enter is collected, so ask your testers for feedback directly, for example:
*"Did the recommendations make sense for you, and were the reasons clear?"*

---

## How the app works

| Screen | What it does |
|---|---|
| **Recommend** (home tab) | Explains the tool, starts the questionnaire, and has three demo students (Giulia, Marco, Aiko) that load a profile in one tap |
| **Questionnaire** | Six short steps with a progress bar |
| **Your playlist** | Courses grouped into Start here / Go deeper / Apply it / Later, each with a match score, a one-line reason, warnings and a score breakdown. "Refine answers" lets you change answers and see the playlist update |
| **Why not these?** | Every course that was left out, with the reason |
| **Course detail** | Official facts and the team's interpretations in separate sections, hours, learning outcomes, links to the official page and syllabus |
| **Catalogue** (tab) | Search and filter all courses, plus a coverage chart showing how many courses build each skill strongly (red = gap) |
| **My plan** (tab) | Bookmarked courses with a running credit total (max 60 CFU) |

Privacy: no backend, no login, no analytics. Answers and bookmarks live in the app's memory
(`src/lib/store.tsx`) and disappear when the app or browser tab is closed.

---

## Where the course data is stored

There is no database and no server. The data lives in files and is bundled into the app when it is built.

```
fashion-course-catalogue.xlsx  ──npm run data:import──▶  src/data/courses.json  ──build──▶  app (phone / web)
   master copy, you edit this        scripts/import_catalogue.py   generated, don't edit     read-only copy inside
```

1. **The spreadsheet** `fashion-course-catalogue.xlsx` (in the project root) is the master copy.
   - **Courses:** one row per course. Blue columns = verified official facts, orange = team interpretations
     (skill weights, level, threshold, access), grey = formulas (total hours, practical share, workload class).
   - **Taxonomy:** the 7 sub-skills. **Config:** thresholds for workload and practical orientation.
   - **Verification / Sources:** where each fact came from and whether it was checked. **README:** explains every column.
2. **`src/data/courses.json`** is generated from the spreadsheet by `npm run data:import`. The import script
   recalculates the formula columns itself, so it doesn't depend on Excel having saved them.
3. **`src/data/schema.ts`** defines which fields and values are allowed (zod). **`src/data/personas.json`** holds the demo students.
4. **At start-up** `src/lib/courses.ts` loads the JSON and checks it against the schema, so broken data fails loudly
   instead of showing wrong courses.

The app never reads the spreadsheet and never fetches anything from Polimi while running. If you edit the
spreadsheet, the app keeps showing the old data until you re-import and restart or rebuild.

---

## How the questionnaire is used

Each answer can do up to three jobs:

- **Filter:** removes a course entirely (the reason is shown under "Why not these?").
- **Score:** adds points, which decides the order.
- **Readiness:** keeps the course but moves it to "Later" with "Take X first".

| Step | Question | Filter | Score | Readiness |
|---|---|---|---|---|
| 1 | **Skills** to build (1–3, high or medium priority) | Removed if it builds none of them | **Skill match, 50%** | – |
| 2 | **School** | Only with the access switch on: fashion-only courses removed for other schools | – | – |
| 2 | **BSc / MSc** | – | **Level fit, 20%** (with step 3) | – |
| 3 | **Design studio experience** | – | **Level fit, 20%** (with step 2) | Sets your readiness level |
| 3 | **Digital tools** | – | – | "Comfortable" raises readiness from 0 to 1 |
| 4 | **How you like to learn** | – | **Format fit, 15%** | – |
| 5 | **Time available** | Removed if two levels too heavy | **Workload fit, 15%** | – |
| 6 | **Language** | Removed if the language doesn't fit | – | – |
| 6 | **"Only courses I can surely access"** | Removed if access is unverified or restricted | – | – |

Filtering, scoring and readiness happen in that order:

- **Filters are yes or no.** A filtered course never gets a score.
- **Scoring only ranks** the courses that passed. A low score never removes a course.
- **Readiness never removes a course.** It only moves it to "Later".

Example: answering **"Light"** time removes heavy courses such as Fashion Craft (450 h), and a medium course
such as Fashion Materials (225 h) stays but gets only half the workload points.

---

## How recommendations are calculated

Code: `src/engine/recommend.ts` (no React, easy to test). All numbers: `src/engine/config.ts`.
The same answers always give the same playlist. Full formulas and a worked example:
[docs/recommendation-logic.md](docs/recommendation-logic.md).

```
20 courses ─▶ 1. Filter ─▶ 2. Score ─▶ 3. Readiness ─▶ 4. Group ─▶ 5. Explain ─▶ playlist
                 └─▶ "Why not these?"
```

### 1. Filter
| Rule | A course is removed when… |
|---|---|
| Language | "English only" and it's taught in Italian, or "English exam" and the syllabus doesn't say the exam can be in English |
| Workload | It's two levels above your time (a heavy course when you said light) |
| Access (switch on) | Access isn't verified, or it's reserved for fashion students and you aren't one |
| Relevance | It builds none of the skills you picked |

### 2. Score (0–100%)
```
score = 50% skill match + 20% level fit + 15% format fit + 15% workload fit
```
- **Skill match:** every course has a weight 0–3 per skill (team judgement, from the spreadsheet).
  `Σ (priority × course weight) ÷ Σ (priority × 3)`, with high = 2 and medium = 1.
- **Level fit:** your level = BSc 1 / MSc 2, +1 for strong studio experience, −1 for an MSc with none (kept within 1–3).
  `1 − |course level − your level| ÷ 2`.
- **Format fit:** 100% if theory / mixed / hands-on matches, 50% if one step away or "no preference", 0% if opposite.
  A course's format comes from its official hours: lab + project share of contact hours ≥ 25% = mixed, ≥ 60% = hands-on.
- **Workload fit:** 100% if the class matches your time, 50% if one level off.
  Classes from total hours: under 175 h = light, over 300 h = heavy, otherwise medium (1 CFU = 25 h).

### 3. Readiness
Your readiness level = studio experience (none 0 / some 1 / strong 2), raised to 1 if you're comfortable with digital tools.
If it's below the course's technical threshold (0–2), the course moves to **Later** with "Take X first", where X is a
course it builds on (`builds_on` in the spreadsheet) that you're ready for now.

### 4. Group
Each course goes in exactly one group, checked in order: not ready → **Later**; intro level → **Start here**;
hands-on → **Apply it**; otherwise → **Go deeper**. Within a group, highest score first; 3 shown, then "show more".

### 5. Explain
- The two factors that added the most points become the "why" line, for example
  *"Strong on Branding & communication (a top goal) · light workload (150 h) fits your time"*.
- Warnings come from the data: Italian teaching and exam language, unverified access, fashion-only studios,
  a course from the other degree level, "take X first".
- "Show score breakdown" shows each factor as value × weight = points.

### Example: Aiko
Management MSc, English only, no design experience, medium time. Goals: retail (high), fashion culture (medium).
1. The 10 Italian BSc courses are filtered out by language. Five MSc studios build neither of her skills and are filtered out by relevance.
2. **Fashion Retail Experience:** 0.67 × 50% + 0.5 × 20% + 0.5 × 15% + 0.5 × 15% = **58%**. Her readiness is 0 and the
   course needs 1, so it goes to **Later** with "Take Design for Branding Strategies first".
3. **Go deeper** holds Design Management for Fashion and Trends Research and Design Directions (both **53%**),
   Design for Branding Strategies (42%) and Technologies for the Fashion Product (36%).

### Changing the behaviour
- Weights and settings (e.g. make skills count 60%): `src/engine/config.ts`.
- Skill weights, levels, thresholds and access per course: the spreadsheet, then `npm run data:import`.
- Run `npm test` afterwards. The persona snapshot tests will fail if playlists change; if the change is intended,
  update them with `npx jest -u`.

---

## Data workflow

1. Edit or add courses in the **Courses** sheet of `fashion-course-catalogue.xlsx`.
2. Add the source URLs to **Sources** and mark fields in **Verification**.
3. `npm run data:import` regenerates `src/data/courses.json` (needs Python 3 + `pip install openpyxl`; if `python3` on your
   machine lacks openpyxl, run the script with a Python that has it, e.g. `~/miniforge3/bin/python3 scripts/import_catalogue.py fashion-course-catalogue.xlsx`).
4. `npm run data:validate` checks the JSON against the schema, sub-skill ids and `builds_on` references.
5. Restart `npx expo start`, or run `npm run build:web` and re-upload `dist/`.

### Add a new sub-skill or macro-skill
Add a row in the **Taxonomy** sheet and a matching `w_<sub_skill_id>` column in **Courses**, then re-import.
The questionnaire, catalogue and coverage chart read the skills from the data, so the screens update automatically.

---

## Review tool (edit courses, ratings and personas in the browser)

A small local web app for the team to review and edit the catalogue without opening Excel.

```bash
npm run review            # = python3 admin/server.py, then open http://localhost:8787
~/miniforge3/bin/python3 admin/server.py   # if your python3 has no openpyxl
```

| Tab | What you can do |
|---|---|
| **Courses** | Edit every field of a course, grouped as official facts, hours, ratings and other interpretations. Mark each fact as verified / interpreted / not found. Open the official page and syllabus. Add a new course. |
| **Ratings matrix** | All courses × all skills on one screen (0–3), plus level, technical threshold and access. The bottom row shows coverage per skill. |
| **Review progress** | Review status per course (todo / needs changes / reviewed), reviewer, date and comment, plus how many facts are verified. |
| **Skills** | Rename the 7 skill areas and edit their descriptions (the hint under each goal in the questionnaire), and the overall skill area name. Shows how many courses build each skill strongly. Ids stay fixed because they link to the `w_<id>` rating columns and persona goals; add or remove a skill in Excel. |
| **Personas** | Edit the demo students (answers and 1–3 goals), add or remove them. |
| **Preview & checks** | Runs the app's real recommender on your **unsaved** edits and shows each persona's playlist, with ▲▼ / NEW marking changes from the saved data. "Run all checks" runs the test suite on the saved files. |

**Saving** (button or Cmd/Ctrl+S) validates the data first (same rules as the app's schema), then:
1. copies the spreadsheet to `catalogue-backups/` (the 30 most recent are kept; the folder is not committed to git);
2. writes the changed cells into `fashion-course-catalogue.xlsx`, never touching formulas, dropdowns or formatting;
3. regenerates `src/data/courses.json` and writes `src/data/personas.json`.

Restart or reload the Expo app to see the changes. If persona playlists change on purpose, update the test snapshots with `npx jest -u`.

Good to know:
- **Close the spreadsheet in Excel before saving here.** The tool refuses to save if Excel has the file open or if it changed on disk since you loaded the page.
- The review columns (`review_status`, `reviewed_by`, `reviewed_on`, `review_comment`) were added to the end of the Courses sheet; the app ignores them.
- The server only listens on this computer (`127.0.0.1`). Use `--host 0.0.0.0` to let teammates on the same network connect; there is no login, so only do that on a trusted network.
- Needs Python 3 with openpyxl. The playlist preview also needs Node 23.6 or newer.

## Checks

```bash
npx tsc --noEmit         # types
npx expo lint            # lint
npm test                 # engine unit tests, persona tests, data validation (32 tests)
```

---

## Structure

```
src/
  app/                   screens (Expo Router)
    (tabs)/index.tsx     intro + demo profiles
    (tabs)/catalogue.tsx browse/filter + skill coverage
    (tabs)/schedule.tsx  "My plan" (bookmarked courses, in memory only)
    questionnaire.tsx    6-step questionnaire
    results.tsx          playlist groups, refine, score breakdown
    why-not.tsx          excluded courses with reasons
    course/[id].tsx      facts vs. interpretations, links
  engine/                recommender: recommend.ts, config.ts, types.ts + tests
  data/                  courses.json (generated), personas.json, schema.ts + validation test
  lib/                   data loading, in-memory store, helpers
admin/                   review tool: server.py (Python), index.html, preview.mjs
fashion-course-catalogue.xlsx  master course data (edit here or in the review tool)
catalogue-backups/       review-tool backups (not in git)
scripts/
  import_catalogue.py    spreadsheet → courses.json
  build_web.sh           web build for static hosting
docs/
  recommendation-logic.md · decisions.md · limitations.md
```

---

## Known weak points

- **Team judgements:** skill weights, course levels and technical thresholds come from the team and drive most of the score.
- **Digital tools:** "None" and "Some" give the same result; only "Comfortable" changes anything.
- **School:** only matters when the access switch is on.
- **Access is mostly unverified:** with the switch on, students outside the fashion programmes see no courses (the app says so).
- **No interests question:** the topic tags in the spreadsheet are not used for scoring.
- **Thin spots:** retail is built strongly by 2 of the 20 courses and fashion culture by 3.
- **One course without a syllabus:** Trends Research and Design Directions has no published syllabus for 2026/27, so its
  hours split, assessment and outcomes are missing and its workload is estimated from credits.
- **Not tested with real students yet.**

More in [docs/limitations.md](docs/limitations.md) and [docs/decisions.md](docs/decisions.md).
