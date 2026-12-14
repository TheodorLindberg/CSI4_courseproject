# Recommendation logic

Code: `src/engine/recommend.ts`. Tunables: `src/engine/config.ts`. Pure and deterministic, so the same answers always give the same playlist.

## Inputs
- **Answers** (questionnaire): 1–3 goal sub-skills with priority high/medium, school, BSc/MSc, design-studio
  experience, digital-tool skills, preferred orientation, time available, language, strict-access toggle.
- **Courses**: verified facts and team interpretations from the spreadsheet (skill weights 0–3, level 1–3,
  technical threshold 0–2, access, builds_on).

## Step 1 – Hard filters (each records a reason, shown under "Why not these?")
| Filter | Rule |
|---|---|
| Language | *English only* drops Italian-taught courses. *Italian OK with English exam* keeps an Italian course only if the syllabus says the exam can be taken in English. |
| Access (strict on) | Drops `unverified`; drops `programme_only` unless the student is in a fashion programme; drops `school_restricted` unless they're in the School of Design. |
| Workload | Drops courses more than one class above the time available (light student → no heavy courses). |
| Relevance | Courses with skill match 0 are never recommended. |

## Step 2 – Score in [0, 1]

```
total = 0.5·skillMatch + 0.2·levelFit + 0.15·formatFit + 0.15·workloadFit
```
- **skillMatch** = Σ priority × courseWeight / Σ priority × 3, where high = 2 and medium = 1.
- **levelFit** = 1 − |course level − inferred level| / 2. Inferred level: BSc = 1 and MSc = 2, plus 1 for strong design experience, minus 1 for an MSc student with none (clamped to 1..3).
- **formatFit** = 1 if the orientation matches, 0.5 if one step away (theory ↔ mixed ↔ hands-on) or "no preference", 0 if opposite.
  Orientation comes from the official hours: practical share = (lab + project + interactive) / supervised. 25% or more = mixed, 60% or more = hands-on.
- **workloadFit** = 1 if the class matches, 0.5 if one class off. Classes use total hours: under 175 = light, over 300 = heavy.

## Step 3 – Readiness
User technical level = design experience (none 0 / some 1 / strong 2), raised to 1 if they're comfortable with digital tools.
If this is below the course's `technicalThreshold`, the course is **not dropped**. It moves to *Later* with
"Take X first", where X is the first ready `builds_on` course in the playlist. Otherwise X is the best ready course with threshold 0.

## Step 4 – Playlist groups (each course in one group, sorted by score, 3 shown + "show more")
1. Not ready → **Later (stretch)**
2. Level 1 → **Start here**
3. Hands-on → **Apply it**
4. Otherwise → **Go deeper**

## Step 5 – Explanations
The two factors with the largest weighted contribution become the "why" line, for example "Strong on Branding & communication
(a top goal) · light workload (150 h) fits your time". Caveats come from the data: Italian teaching and the exam language,
unverified access, programme-only studios, a different degree level, "take X first". The card's breakdown shows each
factor as value × weight = contribution.

## Worked example – Aiko (MSc Management exchange student, English only, medium time)
Goals: retail_experience high, fashion_culture medium. Inferred level 1 (MSc with no design experience). Technical level 0.
- All 10 Italian-taught BSc courses fail the language filter. Five MSc studios (Fashion Design Studio, Digital Fashion
  Experience Design, Accessory Design Studio, Fashion Craft, Fashion Tech) have no weight on her goals and are excluded for relevance.
- **Fashion Retail Experience**: skillMatch = (2·3 + 1·0) / (2·3 + 1·3) = 0.67. levelFit = 1 − |2−1|/2 = 0.5.
  formatFit = 0.5 (no preference). Workload is heavy against her medium time, one class off, so workloadFit = 0.5.
  Total = 0.333 + 0.1 + 0.075 + 0.075 = **0.58**. Its threshold is 1 and hers is 0, so it goes to **Later**, with
  "Take Design for Branding Strategies first" (from builds_on).
- **Design Management for Fashion**: skillMatch = (2·2 + 1·1) / 9 = 0.56. levelFit 0.5, formatFit 0.5, light workload against medium
  time, so workloadFit 0.5. Total = 0.278 + 0.1 + 0.075 + 0.075 = **0.53**. Level 2 and theory, so **Go deeper**.
- **Trends Research and Design Directions** also scores **0.53** (retail 1, culture 3), followed by **Design for Branding
  Strategies** (0.42) and **Technologies for the Fashion Product** (0.36), all in **Go deeper**.
