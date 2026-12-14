# Decisions

Choices made where the brief or our original prompt was ambiguous.

1. **Macro-skill switched to fashion.** The original prompt was written for "AI and Data for non-engineers". The team chose
   "Fashion design and the fashion system" (listed in the brief), so the 7 sub-skills were redefined for fashion.
2. **Workload thresholds raised** from light < 25 h and heavy > 100 h to light < 175 h and heavy > 300 h. All catalogue courses are
   full curricular courses (150–450 h), so the original thresholds would have made every course "heavy". Editable in the
   spreadsheet's Config sheet.
3. **Experience questions are fashion-specific.** "Programming level / maths comfort" became "design studio experience /
   digital design tools", because those are what the technical thresholds of these courses depend on.
4. **Access is mostly "unverified".** No official page states whether students from other programmes can enrol. Studio
   laboratories are marked `programme_only` and the rest `unverified`. With strict access on, non-fashion students
   therefore see no courses, and the app says so.
5. **Spreadsheet first, Python import.** The team edits an .xlsx with dropdowns and formulas, and `scripts/import_catalogue.py`
   turns it into JSON. This replaces the CSV → TS script from the original prompt, because the spreadsheet keeps sources,
   verification and config in one file.
6. **"My plan" kept** from the first prototype as a lightweight way to bookmark courses (in memory only).
7. **Light mode only** for now (`userInterfaceStyle: light`). Dark mode is a to-do.
8. **Catalogue extended to 20 courses** (2026-12-14): 5 more BSc courses (pattern making, a second design studio, visual
   elements, curves and surfaces, art history) and 5 more MSc courses (trends research, accessory design, Fashion Tech,
   technologies for the fashion product, design management), from the team's updated list.
9. **Workload from credits when hours are missing.** If a course has no published hours split, the import script estimates
   total hours as credits × 25 so the workload filter still works. Its practical orientation stays unknown, and the format
   factor then gives the neutral 0.5.
