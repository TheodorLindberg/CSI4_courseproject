"""Convert the team spreadsheet into src/data/courses.json for the app.

Usage (from the course-picker folder):
    python3 scripts/import_catalogue.py fashion-course-catalogue.xlsx

Reads the Courses, Taxonomy and Config sheets. Formula columns are recomputed
here (openpyxl cannot read Excel's cached results reliably), using Config thresholds.
"""
import json, re, sys
from pathlib import Path
from openpyxl import load_workbook

OUT = Path(__file__).resolve().parent.parent / 'src' / 'data' / 'courses.json'
MACRO_SKILL = 'Fashion design and the fashion system'


def build(wb):
    """Turn an openpyxl workbook into the catalogue dict the app reads. Also used by admin/server.py."""
    cfg = {r[0]: r[1] for r in wb['Config'].iter_rows(min_row=2, values_only=True) if r[0] and r[1] is not None}
    tax_rows = [r for r in wb['Taxonomy'].iter_rows(min_row=2, values_only=True) if r[2]]
    tax = [dict(id=r[2], label=r[3], description=r[4]) for r in tax_rows]
    macro = next((r[1] for r in tax_rows if r[1]), None) or MACRO_SKILL

    ws = wb['Courses']
    head = [c.value for c in ws[1]]
    def num(v): return float(v) if isinstance(v, (int, float)) else None
    def lines(v):
        items = [re.sub(r'^[-•*\s]+', '', l).strip() for l in str(v or '').split('\n')]
        return [l for l in items if l and not l.endswith(':')]
    def split(v): return [s.strip() for s in str(v or '').split(';') if s.strip()]

    courses = []
    for row in ws.iter_rows(min_row=2, values_only=True):
        r = dict(zip(head, row))
        if not r.get('id'):
            continue
        h = {k: num(r.get(f'hours_{k}')) for k in ['lecture', 'interactive', 'assessed', 'lab', 'project', 'supervised_total', 'self_study']}
        total = (h['supervised_total'] or 0) + (h['self_study'] or 0) or None
        if total is None and num(r.get('credits')):
            # No hours published (e.g. syllabus missing): estimate the workload from credits so the workload filter still works.
            total = num(r.get('credits')) * cfg.get('hours_per_cfu', 25)
        share = None
        if h['supervised_total']:
            share = round(((h['lab'] or 0) + (h['project'] or 0) + (h['interactive'] or 0)) / h['supervised_total'], 2)
        orientation = None if share is None else 'hands_on' if share >= cfg['practical_hands_on_min'] else 'mixed' if share >= cfg['practical_mixed_min'] else 'theory'
        workload = None if total is None else 'light' if total < cfg['workload_light_max'] else 'heavy' if total > cfg['workload_heavy_min'] else 'medium'
        courses.append(dict(
            id=r['id'], isSample=bool(r.get('is_sample')), title=r['title'], code=str(r.get('code') or ''),
            degreeLevel=r.get('degree_level'), school=r.get('school'), programme=r.get('programme'), track=r.get('track'),
            programmeYear=r.get('programme_year'), semester=r.get('semester'), campus=r.get('campus'),
            credits=num(r.get('credits')), courseType=r.get('course_type'), format=r.get('format'),
            innovativeTeaching=r.get('innovative_teaching') or None,
            lecturers=[s.strip() for s in str(r.get('lecturers') or '').split(',') if s.strip()],
            modules=split(r.get('modules')),
            teachingLanguage=r.get('teaching_language'),
            examInEnglishPossible=r.get('exam_in_english_possible') if isinstance(r.get('exam_in_english_possible'), bool) else None,
            hours=dict(lecture=h['lecture'], interactive=h['interactive'], assessed=h['assessed'], lab=h['lab'], project=h['project'],
                       supervisedTotal=h['supervised_total'], selfStudy=h['self_study'], total=total),
            prerequisitesText=r.get('prerequisites_text') or None,
            shortDescription=r.get('short_description') or '',
            learningOutcomes=lines(r.get('learning_outcomes')),
            assessment=r.get('assessment') or None,
            officialUrl=r.get('official_url'), syllabusUrl=r.get('syllabus_url') or None,
            skillWeights={t['id']: int(r.get(f"w_{t['id']}") or 0) for t in tax},
            level=r.get('level'), technicalThreshold=r.get('technical_threshold'), access=r.get('access'),
            practicalShare=share, practicalOrientation=orientation, workloadClass=workload,
            buildsOn=split(r.get('builds_on')), tags=split(r.get('tags')), notes=r.get('notes') or None,
            academicYear=r.get('academic_year'), retrievedOn=str(r.get('retrieved_on') or ''),
        ))
    return dict(macroSkill=macro, taxonomy=tax, courses=courses)


def write(catalogue, out=OUT):
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_text(json.dumps(catalogue, ensure_ascii=False, indent=2) + '\n')


if __name__ == '__main__':
    src = Path(sys.argv[1]) if len(sys.argv) > 1 else Path(__file__).resolve().parent.parent / 'fashion-course-catalogue.xlsx'
    catalogue = build(load_workbook(src))
    write(catalogue)
    print(f"Wrote {len(catalogue['courses'])} courses and {len(catalogue['taxonomy'])} sub-skills to {OUT}")
