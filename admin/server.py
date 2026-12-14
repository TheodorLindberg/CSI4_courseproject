"""Course review tool: a small local web server to view and edit the course catalogue, the skill ratings,
the review status of each course and the demo personas.

    python3 admin/server.py                # then open http://localhost:8787
    python3 admin/server.py --port 9000 --xlsx ../fashion-course-catalogue.xlsx

The spreadsheet stays the source of truth. Saving writes the edited cells into the .xlsx (formulas, dropdowns and
formatting are kept), keeps a timestamped backup, regenerates src/data/courses.json and writes src/data/personas.json.
Only the Python standard library and openpyxl are needed; the playlist preview also uses Node (23.6 or newer).
"""
import argparse
import copy
import datetime as dt
import json
import re
import shutil
import subprocess
import sys
import threading
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

try:
    from openpyxl import load_workbook
    from openpyxl.worksheet.datavalidation import DataValidation
except ImportError:
    sys.exit('openpyxl is missing for this Python (%s). Install it with `%s -m pip install openpyxl`, '
             'or run the server with a Python that has it.' % (sys.executable, sys.executable))

ROOT = Path(__file__).resolve().parent.parent          # course-picker/
sys.path.insert(0, str(ROOT / 'scripts'))
import import_catalogue  # noqa: E402

PERSONAS = ROOT / 'src' / 'data' / 'personas.json'
INDEX = Path(__file__).resolve().parent / 'index.html'
PREVIEW = Path(__file__).resolve().parent / 'preview.mjs'
LOCK = threading.Lock()

REVIEW_COLUMNS = ['review_status', 'reviewed_by', 'reviewed_on', 'review_comment']
REVIEW_STATUSES = ['todo', 'needs_changes', 'reviewed']
NUMERIC = re.compile(r'^(credits|programme_year|level|technical_threshold|hours_.*|w_.*)$')
BOOLEAN = {'is_sample', 'exam_in_english_possible'}
LONG_TEXT = {'short_description', 'learning_outcomes', 'assessment', 'prerequisites_text', 'notes', 'modules',
             'review_comment', 'english_support', 'lecturers', 'innovative_teaching'}
FACT_COLUMNS = ['title', 'code', 'degree_level', 'school', 'programme', 'track', 'programme_year', 'semester', 'campus',
                'credits', 'course_type', 'format', 'innovative_teaching', 'lecturers', 'modules', 'teaching_language',
                'exam_in_english_possible', 'english_support', 'prerequisites_text', 'short_description',
                'learning_outcomes', 'assessment']
RATING_COLUMNS = ['level', 'technical_threshold', 'access', 'builds_on', 'target_audience', 'tags', 'notes']
PROVENANCE = ['official_url', 'syllabus_url', 'academic_year', 'retrieved_on']
PERSONA_ENUMS = {
    'school': ['fashion', 'design_other', 'architecture', 'management', 'engineering', 'other'],
    'degreeLevel': ['BSc', 'MSc'],
    'designExperience': ['none', 'some', 'strong'],
    'digitalSkills': ['none', 'some', 'strong'],
    'orientation': ['theory', 'mixed', 'hands_on', 'any'],
    'time': ['light', 'medium', 'heavy'],
    'language': ['en_only', 'en_exam', 'it_ok'],
}


# ---------------------------------------------------------------- spreadsheet helpers
def headers(ws):
    return [c.value for c in ws[1]]


def ensure_review_columns(xlsx, backup_dir):
    """Add review_status / reviewed_by / reviewed_on / review_comment columns at the end of Courses (once)."""
    wb = load_workbook(xlsx)
    ws = wb['Courses']
    head = headers(ws)
    missing = [c for c in REVIEW_COLUMNS if c not in head]
    if not missing:
        return
    backup(xlsx, backup_dir, 'before-review-columns')
    last = len(head)
    for i, name in enumerate(missing, start=1):
        col = last + i
        cell = ws.cell(1, col, name)
        cell._style = copy.copy(ws.cell(1, last)._style)
        for r in range(2, ws.max_row + 1):
            ws.cell(r, col)._style = copy.copy(ws.cell(r, 1)._style)
        ws.column_dimensions[cell.column_letter].width = 40 if name == 'review_comment' else 16
        if name == 'review_status':
            dv = DataValidation(type='list', formula1='"%s"' % ','.join(REVIEW_STATUSES), allow_blank=True)
            dv.add(f'{cell.column_letter}2:{cell.column_letter}{ws.max_row}')
            ws.add_data_validation(dv)
    wb.save(xlsx)
    print('Added review columns to the Courses sheet:', ', '.join(missing))


def dropdown_options(wb):
    """Map Courses column name -> allowed values, read from the sheet's own dropdowns (data validations)."""
    ws = wb['Courses']
    head = headers(ws)
    lists = wb['Lists']
    out = {}
    for dv in ws.data_validations.dataValidation:
        f = (dv.formula1 or '').strip()
        values = None
        m = re.match(r"^=?'?Lists'?!\$?([A-Z]+)\$?(\d+):\$?([A-Z]+)\$?(\d+)$", f)
        if m:
            col, r1, r2 = m.group(1), int(m.group(2)), int(m.group(4))
            values = [lists[f'{col}{r}'].value for r in range(r1, r2 + 1)]
            values = [str(v) if not isinstance(v, bool) else ('TRUE' if v else 'FALSE') for v in values if v is not None]
        elif f.startswith('"'):
            values = f.strip('"').split(',')
        if not values:
            continue
        for rng in str(dv.sqref).split():
            letter = re.match(r'([A-Z]+)', rng).group(1)
            idx = next((i for i, c in enumerate(ws[1]) if c.column_letter == letter), None)
            if idx is not None and head[idx]:
                out[head[idx]] = values
    return out


def column_meta(wb):
    ws = wb['Courses']
    head = headers(ws)
    opts = dropdown_options(wb)
    formula_cols = {h for h, c in zip(head, ws[2]) if isinstance(c.value, str) and c.value.startswith('=')}
    meta = []
    for i, name in enumerate(head):
        if not name:
            continue
        if name in formula_cols:
            group = 'calculated'
        elif name.startswith('w_'):
            group = 'ratings'
        elif name.startswith('hours_'):
            group = 'hours'
        elif name in REVIEW_COLUMNS:
            group = 'review'
        elif name in RATING_COLUMNS:
            group = 'interpretation'
        elif name in PROVENANCE:
            group = 'provenance'
        elif name in ('id', 'is_sample'):
            group = 'identity'
        else:
            group = 'facts'
        kind = 'formula' if group == 'calculated' else 'bool' if name in BOOLEAN else 'select' if name in opts \
            else 'number' if NUMERIC.match(name) else 'longtext' if name in LONG_TEXT else 'text'
        meta.append(dict(name=name, index=i + 1, group=group, kind=kind, options=opts.get(name)))
    return meta


def to_json_value(v):
    if isinstance(v, (dt.datetime, dt.date)):
        return v.strftime('%Y-%m-%d')
    if isinstance(v, float) and v.is_integer():
        return int(v)
    return v


def course_rows(wb):
    ws = wb['Courses']
    head = headers(ws)
    rows = []
    for r in range(2, ws.max_row + 1):
        if not ws.cell(r, 1).value:
            continue
        values = {h: to_json_value(ws.cell(r, i + 1).value) for i, h in enumerate(head)
                  if h and not (isinstance(ws.cell(r, i + 1).value, str) and str(ws.cell(r, i + 1).value).startswith('='))}
        rows.append(dict(row=r, values=values))
    return rows


def verification(wb):
    ws = wb['Verification']
    fields = [h for h in headers(ws)[1:] if h]
    data = {}
    for r in range(2, ws.max_row + 1):
        data[r] = {f: ws.cell(r, i + 2).value for i, f in enumerate(fields)}
    return fields, data


def coerce(name, raw):
    """UI values arrive as strings; store them with the right type in the sheet."""
    if raw is None:
        return None
    if isinstance(raw, str):
        raw = raw.replace('\r\n', '\n')
        if raw.strip() == '':
            return None
    if name in BOOLEAN:
        if isinstance(raw, bool):
            return raw
        return {'TRUE': True, 'FALSE': False, 'true': True, 'false': False}.get(str(raw).strip())
    if NUMERIC.match(name):
        try:
            f = float(raw)
        except (TypeError, ValueError):
            raise ValueError(f'{name}: "{raw}" is not a number')
        return int(f) if f.is_integer() and not name.startswith('hours_') and name != 'credits' else f
    if name == 'code':
        return str(raw).strip()
    return raw if not isinstance(raw, str) else raw.rstrip()


def apply_edits(wb, edits):
    """edits = {"courses": {row: {col: value}}, "verification": {row: {field: status}},
    "taxonomy": {sub_skill_id: {"label": ..., "description": ...}}, "macroSkill": label}. Course rows may be new."""
    ts = wb['Taxonomy']
    tax_rows = {ts.cell(r, 3).value: r for r in range(2, ts.max_row + 1) if ts.cell(r, 3).value}
    for sid, values in (edits.get('taxonomy') or {}).items():
        if sid not in tax_rows:
            raise ValueError(f'Unknown skill {sid}')
        for key, c in (('label', 4), ('description', 5)):
            if key in values:
                ts.cell(tax_rows[sid], c).value = (values[key] or '').strip() or None
    if edits.get('macroSkill') is not None:
        for r in tax_rows.values():
            ts.cell(r, 2).value = edits['macroSkill'].strip() or None
    ws = wb['Courses']
    col = {h: i + 1 for i, h in enumerate(headers(ws)) if h}
    vs = wb['Verification']
    vcol = {h: i + 1 for i, h in enumerate(headers(vs)) if h}
    for row, values in (edits.get('courses') or {}).items():
        r = int(row)
        if r < 2:
            raise ValueError('Invalid row')
        for name, raw in values.items():
            if name not in col:
                raise ValueError(f'Unknown column {name}')
            cell = ws.cell(r, col[name])
            if isinstance(cell.value, str) and cell.value.startswith('='):
                continue  # never overwrite formulas
            cell.value = coerce(name, raw)
    for row, values in (edits.get('verification') or {}).items():
        r = int(row)
        for field, status in values.items():
            if field in vcol:
                vs.cell(r, vcol[field]).value = status or None


def next_empty_row(wb):
    ws = wb['Courses']
    for r in range(2, ws.max_row + 1):
        if not ws.cell(r, 1).value:
            return r
    return None


# ---------------------------------------------------------------- validation (mirrors src/data/schema.ts)
def validate(catalogue, personas):
    errors = []
    skills = {t['id'] for t in catalogue['taxonomy']}
    if not (catalogue.get('macroSkill') or '').strip():
        errors.append('Skills: the overall skill area needs a name')
    labels = [(t['label'] or '').strip().lower() for t in catalogue['taxonomy']]
    for t in catalogue['taxonomy']:
        if not (t['label'] or '').strip():
            errors.append(f"Skill {t['id']}: give it a name")
        elif labels.count(t['label'].strip().lower()) > 1:
            errors.append(f"Skill {t['id']}: another skill has the same name \"{t['label']}\"")
        if not (t['description'] or '').strip():
            errors.append(f"Skill {t['id']}: give it a description (shown in the questionnaire)")
    ids = [c['id'] for c in catalogue['courses']]
    seen = set()
    for c in catalogue['courses']:
        where = c['id'] or c.get('title') or '?'
        if not re.fullmatch(r'[a-z0-9-]+', c['id'] or ''):
            errors.append(f'{where}: id must use only lowercase letters, digits and hyphens')
        if c['id'] in seen:
            errors.append(f'{where}: duplicate id')
        seen.add(c['id'])
        if not c.get('title'):
            errors.append(f'{where}: title is required')
        if not c.get('credits') or c['credits'] <= 0:
            errors.append(f'{where}: credits must be a positive number')
        for field, allowed in [('degreeLevel', ['BSc', 'MSc', 'Any']), ('teachingLanguage', ['it', 'en', 'mixed']),
                               ('format', ['curricular', 'passion_in_action', 'mooc', 'workshop', 'innovative_teaching']),
                               ('access', ['open_to_all', 'school_restricted', 'programme_only', 'unverified']),
                               ('level', [1, 2, 3]), ('technicalThreshold', [0, 1, 2])]:
            if c.get(field) not in allowed:
                errors.append(f'{where}: {field} must be one of {", ".join(map(str, allowed))} (is {c.get(field)!r})')
        weights = c.get('skillWeights') or {}
        if any(w not in (0, 1, 2, 3) for w in weights.values()):
            errors.append(f'{where}: skill weights must be 0, 1, 2 or 3')
        if not any(weights.values()):
            errors.append(f'{where}: give at least one skill a weight above 0')
        for b in c.get('buildsOn') or []:
            if b not in ids:
                errors.append(f'{where}: builds_on refers to unknown course "{b}"')
        if not str(c.get('officialUrl') or '').startswith('https://'):
            errors.append(f'{where}: official_url must start with https://')
        if not re.fullmatch(r'\d{4}-\d{2}-\d{2}', str(c.get('retrievedOn') or '')):
            errors.append(f'{where}: retrieved_on must be a date like 2026-12-14')
    pids = set()
    for p in personas:
        where = f"persona {p.get('name') or p.get('id') or '?'}"
        if not re.fullmatch(r'[a-z0-9-]+', p.get('id') or ''):
            errors.append(f'{where}: id must use only lowercase letters, digits and hyphens')
        if p.get('id') in pids:
            errors.append(f'{where}: duplicate id')
        pids.add(p.get('id'))
        if not p.get('name'):
            errors.append(f'{where}: name is required')
        a = p.get('answers') or {}
        goals = a.get('goals') or {}
        if not 1 <= len(goals) <= 3:
            errors.append(f'{where}: choose 1 to 3 goals')
        for k, v in goals.items():
            if k not in skills or v not in ('high', 'medium'):
                errors.append(f'{where}: invalid goal {k}={v}')
        for k, allowed in PERSONA_ENUMS.items():
            if a.get(k) not in allowed:
                errors.append(f'{where}: {k} must be one of {", ".join(allowed)}')
        if not isinstance(a.get('strictAccess'), bool):
            errors.append(f'{where}: strictAccess must be true or false')
    return errors


# ---------------------------------------------------------------- server
class App:
    def __init__(self, xlsx, backup_dir):
        self.xlsx = xlsx
        self.backup_dir = backup_dir

    def versions(self):
        # strings: nanosecond timestamps are too large for JavaScript numbers
        return dict(xlsx=str(self.xlsx.stat().st_mtime_ns), personas=str(PERSONAS.stat().st_mtime_ns))

    def state(self):
        wb = load_workbook(self.xlsx)
        catalogue = import_catalogue.build(wb)
        vfields, vdata = verification(wb)
        computed = {c['id']: dict(hours_total=c['hours']['total'], practical_share=c['practicalShare'],
                                  practical_orientation=c['practicalOrientation'], workload_class=c['workloadClass'])
                    for c in catalogue['courses']}
        rows = course_rows(wb)
        return dict(
            file=str(self.xlsx), versions=self.versions(), columns=column_meta(wb), courses=rows,
            computed=computed, verificationFields=vfields,
            verification={r['row']: vdata.get(r['row'], {}) for r in rows},
            verificationOptions=[v for v in (wb['Lists'][f'I{r}'].value for r in range(2, 10)) if v],
            taxonomy=catalogue['taxonomy'], macroSkill=catalogue['macroSkill'], personas=json.loads(PERSONAS.read_text()),
            personaEnums=PERSONA_ENUMS, reviewStatuses=REVIEW_STATUSES, nextRow=next_empty_row(wb),
            excelOpen=(self.xlsx.parent / ('~$' + self.xlsx.name)).exists(),
            errors=validate(catalogue, json.loads(PERSONAS.read_text())),
        )

    def catalogue_with(self, edits):
        wb = load_workbook(self.xlsx)
        apply_edits(wb, edits or {})
        return import_catalogue.build(wb)

    def preview(self, body):
        edits, personas = body.get('edits') or {}, body.get('personas')
        current = self.catalogue_with(edits)
        personas = personas if personas is not None else json.loads(PERSONAS.read_text())
        errors = validate(current, personas)
        saved_cat = import_catalogue.build(load_workbook(self.xlsx))
        saved_personas = json.loads(PERSONAS.read_text())
        return dict(errors=errors, current=run_preview(current, personas),
                    saved=run_preview(saved_cat, saved_personas))

    def save(self, body):
        if body.get('versions') != self.versions():
            raise Conflict('The spreadsheet or personas file changed on disk since you loaded it (for example in Excel). '
                           'Reload the page; your unsaved edits will be lost, so note them first.')
        if (self.xlsx.parent / ('~$' + self.xlsx.name)).exists():
            raise Conflict('The spreadsheet is open in Excel. Close it there first, otherwise Excel may overwrite your save.')
        edits = body.get('edits') or {}
        personas = body.get('personas')
        wb = load_workbook(self.xlsx)
        apply_edits(wb, edits)
        catalogue = import_catalogue.build(wb)
        persona_list = personas if personas is not None else json.loads(PERSONAS.read_text())
        errors = validate(catalogue, persona_list)
        if errors:
            return dict(ok=False, errors=errors)
        if edits.get('courses') or edits.get('verification') or edits.get('taxonomy') or edits.get('macroSkill') is not None:
            backup(self.xlsx, self.backup_dir, 'before-save')
            wb.save(self.xlsx)
        import_catalogue.write(catalogue)
        if personas is not None:
            PERSONAS.write_text(json.dumps(personas, ensure_ascii=False, indent=2) + '\n')
        return dict(ok=True, state=self.state())


class Conflict(Exception):
    pass


def backup(xlsx, backup_dir, label):
    backup_dir.mkdir(parents=True, exist_ok=True)
    stamp = dt.datetime.now().strftime('%Y%m%d-%H%M%S')
    shutil.copy2(xlsx, backup_dir / f'{xlsx.stem}-{stamp}-{label}.xlsx')
    old = sorted(backup_dir.glob(f'{xlsx.stem}-*.xlsx'))
    for f in old[:-30]:  # keep the 30 most recent
        f.unlink()


def run_preview(catalogue, personas):
    try:
        p = subprocess.run(['node', '--no-warnings', str(PREVIEW)], input=json.dumps(dict(catalogue=catalogue, personas=personas)),
                           capture_output=True, text=True, timeout=30, cwd=ROOT)
    except FileNotFoundError:
        return dict(error='Node is not installed, so the playlist preview is unavailable.')
    if p.returncode != 0:
        return dict(error=(p.stderr or 'preview failed')[-2000:])
    return json.loads(p.stdout)


def run_checks():
    p = subprocess.run(['npx', 'jest', '--ci'], capture_output=True, text=True, timeout=300, cwd=ROOT)
    out = (p.stdout + '\n' + p.stderr).strip()
    return dict(ok=p.returncode == 0, output=out[-12000:])


def make_handler(app):
    class Handler(BaseHTTPRequestHandler):
        def log_message(self, fmt, *args):
            pass

        def send(self, code, body, ctype='application/json'):
            data = body if isinstance(body, bytes) else json.dumps(body, ensure_ascii=False, default=str).encode()
            self.send_response(code)
            self.send_header('Content-Type', ctype + '; charset=utf-8')
            self.send_header('Cache-Control', 'no-store')
            self.send_header('Content-Length', str(len(data)))
            self.end_headers()
            self.wfile.write(data)

        def do_GET(self):
            if self.path in ('/', '/index.html'):
                return self.send(200, INDEX.read_bytes(), 'text/html')
            if self.path == '/api/state':
                with LOCK:
                    return self.guard(app.state)
            self.send(404, {'error': 'Not found'})

        def do_POST(self):
            # Reject cross-site form posts: only accept JSON from this page.
            if self.headers.get('Content-Type', '').split(';')[0] != 'application/json':
                return self.send(415, {'error': 'JSON only'})
            length = int(self.headers.get('Content-Length') or 0)
            try:
                body = json.loads(self.rfile.read(length) or b'{}')
            except json.JSONDecodeError:
                return self.send(400, {'error': 'Invalid JSON'})
            routes = {'/api/preview': lambda: app.preview(body), '/api/save': lambda: app.save(body),
                      '/api/check': run_checks}
            if self.path not in routes:
                return self.send(404, {'error': 'Not found'})
            with LOCK:
                self.guard(routes[self.path])

        def guard(self, fn):
            try:
                self.send(200, fn())
            except Conflict as e:
                self.send(409, {'error': str(e)})
            except ValueError as e:
                self.send(400, {'error': str(e)})
            except Exception as e:  # show the problem in the UI instead of a silent failure
                self.send(500, {'error': f'{type(e).__name__}: {e}'})
    return Handler


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument('--xlsx', default=str(ROOT.parent / 'fashion-course-catalogue.xlsx'))
    ap.add_argument('--port', type=int, default=8787)
    ap.add_argument('--host', default='127.0.0.1', help='127.0.0.1 = only this computer (default)')
    args = ap.parse_args()
    xlsx = Path(args.xlsx).resolve()
    if not xlsx.exists():
        sys.exit(f'Spreadsheet not found: {xlsx}')
    backup_dir = xlsx.parent / 'catalogue-backups'
    ensure_review_columns(xlsx, backup_dir)
    app = App(xlsx, backup_dir)
    server = ThreadingHTTPServer((args.host, args.port), make_handler(app))
    print(f'Course review tool: http://localhost:{args.port}', flush=True)
    print(f'Editing {xlsx}  (backups in {backup_dir})')
    print('Press Ctrl+C to stop.')
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        pass


if __name__ == '__main__':
    main()
