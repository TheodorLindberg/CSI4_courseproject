// Pure, deterministic recommender. No React imports.
import { DEFAULT_CONFIG, type Config } from './config';
import type { Answers, Course, Exclusion, Factor, GroupId, Recommendation, Result, ScoreBreakdown, SubSkill, Workload } from './types';

const WORKLOADS: Workload[] = ['light', 'medium', 'heavy'];
const ORIENTATIONS = ['theory', 'mixed', 'hands_on'] as const;
const EXP = { none: 0, some: 1, strong: 2 } as const;
const LEVEL_WORD = { 1: 'intro', 2: 'intermediate', 3: 'advanced' } as const;
const ORIENT_WORD = { theory: 'theory-based', mixed: 'mix of theory and practice', hands_on: 'hands-on' } as const;

/** BSc/MSc + design experience → 1..3. */
export function inferLevel(a: Answers): number {
  const base = a.degreeLevel === 'MSc' ? 2 : 1;
  const adj = a.designExperience === 'strong' ? 1 : a.designExperience === 'none' && a.degreeLevel === 'MSc' ? -1 : 0;
  return Math.min(3, Math.max(1, base + adj));
}

/** 0 none, 1 basic design/digital skills, 2 studio + pattern/3D skills. Compared with course.technicalThreshold. */
export function userTechnical(a: Answers): number {
  let t: number = EXP[a.designExperience];
  if (a.digitalSkills === 'strong') t = Math.max(t, 1);
  return t;
}

// ---------- Step 1: hard filters ----------
export function hardFilterReasons(c: Course, a: Answers): string[] {
  const reasons: string[] = [];
  if (a.language === 'en_only' && c.teachingLanguage !== 'en') reasons.push('Taught in Italian and you asked for English only');
  if (a.language === 'en_exam' && c.teachingLanguage !== 'en' && c.examInEnglishPossible !== true)
    reasons.push('Taught in Italian and the syllabus does not say the exam can be taken in English');
  if (a.strictAccess) {
    if (c.access === 'unverified') reasons.push('Access for students from other programmes is not verified');
    if (c.access === 'programme_only' && a.school !== 'fashion') reasons.push('Reserved for students of the fashion programmes');
    if (c.access === 'school_restricted' && a.school !== 'fashion' && a.school !== 'design_other')
      reasons.push('Restricted to School of Design students');
  }
  if (c.workloadClass) {
    const diff = WORKLOADS.indexOf(c.workloadClass) - WORKLOADS.indexOf(a.time);
    if (diff > 1) reasons.push(`Workload is ${c.workloadClass} (${c.hours.total ?? '?'} h) but you have ${a.time} time`);
  }
  return reasons;
}

// ---------- Step 2: soft score ----------
export function skillMatch(c: Course, a: Answers, cfg: Config = DEFAULT_CONFIG): number {
  const goals = Object.entries(a.goals);
  const max = goals.reduce((s, [, p]) => s + cfg.priorityValue[p] * cfg.maxSkillWeight, 0);
  if (max === 0) return 0;
  return goals.reduce((s, [id, p]) => s + cfg.priorityValue[p] * (c.skillWeights[id] ?? 0), 0) / max;
}

export function score(c: Course, a: Answers, cfg: Config = DEFAULT_CONFIG): { total: number; breakdown: ScoreBreakdown } {
  const level = 1 - Math.abs(c.level - inferLevel(a)) / 2;
  let format = cfg.formatNoPreference;
  if (a.orientation !== 'any' && c.practicalOrientation) {
    const d = Math.abs(ORIENTATIONS.indexOf(c.practicalOrientation) - ORIENTATIONS.indexOf(a.orientation));
    format = d === 0 ? 1 : d === 1 ? cfg.formatAdjacent : 0;
  }
  let workload = 0.5;
  if (c.workloadClass) {
    const d = Math.abs(WORKLOADS.indexOf(c.workloadClass) - WORKLOADS.indexOf(a.time));
    workload = d === 0 ? 1 : d === 1 ? cfg.workloadOneOff : 0;
  }
  const values: Record<Factor, number> = { skill: skillMatch(c, a, cfg), level, format, workload };
  const breakdown = Object.fromEntries(
    (Object.keys(values) as Factor[]).map((f) => [f, { value: values[f], weight: cfg.weights[f], contribution: values[f] * cfg.weights[f] }]),
  ) as ScoreBreakdown;
  const total = Object.values(breakdown).reduce((s, b) => s + b.contribution, 0);
  return { total: Math.round(total * 1000) / 1000, breakdown };
}

// ---------- Step 5: explanations ----------
function explain(c: Course, a: Answers, b: ScoreBreakdown, taxonomy: SubSkill[]): string[] {
  const label = (id: string) => taxonomy.find((s) => s.id === id)?.label ?? id;
  const phrases: Record<Factor, () => string | null> = {
    skill: () => {
      const best = Object.entries(a.goals)
        .map(([id, p]) => ({ id, p, w: c.skillWeights[id] ?? 0 }))
        .sort((x, y) => y.w * (y.p === 'high' ? 2 : 1) - x.w * (x.p === 'high' ? 2 : 1))[0];
      if (!best || best.w === 0) return null;
      const strength = best.w === 3 ? 'Strong on' : best.w === 2 ? 'Builds' : 'Touches on';
      return `${strength} ${label(best.id)}${best.p === 'high' ? ' (a top goal)' : ''}`;
    },
    level: () =>
      b.level.value === 1
        ? `${LEVEL_WORD[c.level as 1 | 2 | 3]} level matches your experience`
        : `${LEVEL_WORD[c.level as 1 | 2 | 3]} level, close to yours`,
    format: () =>
      a.orientation === 'any' || !c.practicalOrientation
        ? null
        : b.format.value === 1
          ? `${ORIENT_WORD[c.practicalOrientation]}, as you prefer`
          : `${ORIENT_WORD[c.practicalOrientation]}`,
    workload: () =>
      c.workloadClass ? `${c.workloadClass} workload (${c.hours.total} h)${b.workload.value === 1 ? ' fits your time' : ''}` : null,
  };
  return (Object.keys(b) as Factor[])
    .filter((f) => b[f].contribution > 0)
    .sort((x, y) => b[y].contribution - b[x].contribution)
    .map((f) => phrases[f]())
    .filter((s): s is string => !!s)
    .slice(0, 2);
}

function caveats(c: Course, a: Answers): string[] {
  const out: string[] = [];
  if (c.teachingLanguage === 'it') out.push(c.examInEnglishPossible ? 'Taught in Italian, exam possible in English' : 'Taught in Italian');
  if (c.access === 'unverified') out.push('Access not verified – check with your programme');
  if (c.access === 'programme_only' && a.school !== 'fashion') out.push('Usually reserved for fashion programme students');
  if (c.degreeLevel !== 'Any' && c.degreeLevel !== a.degreeLevel) out.push(`Listed in the ${c.degreeLevel} programme`);
  if (c.isSample) out.push('Sample data');
  return out;
}

// ---------- main ----------
export function recommend(answers: Answers, courses: Course[], taxonomy: SubSkill[], cfg: Config = DEFAULT_CONFIG): Result {
  const excluded: Exclusion[] = [];
  const candidates: Recommendation[] = [];
  const tech = userTechnical(answers);

  for (const c of courses) {
    const reasons = hardFilterReasons(c, answers);
    if (reasons.length) {
      excluded.push({ course: c, reasons });
      continue;
    }
    const { total, breakdown } = score(c, answers, cfg);
    if (breakdown.skill.value === 0) {
      excluded.push({ course: c, reasons: ['Does not build any of the skills you chose'] });
      continue;
    }
    if (total < cfg.minScore) continue;
    candidates.push({
      course: c,
      score: total,
      breakdown,
      ready: tech >= c.technicalThreshold,
      takeFirst: null,
      why: explain(c, answers, breakdown, taxonomy),
      caveats: caveats(c, answers),
    });
  }

  const byScore = (x: Recommendation, y: Recommendation) => y.score - x.score || x.course.id.localeCompare(y.course.id);
  candidates.sort(byScore);

  // Step 3: readiness → point to a course that builds the missing skill
  for (const r of candidates.filter((r) => !r.ready)) {
    const pool = candidates.filter((x) => x.ready && x.course.id !== r.course.id);
    const viaBuildsOn = r.course.buildsOn.map((id) => pool.find((x) => x.course.id === id)).find(Boolean);
    const fallback = pool
      .filter((x) => x.course.technicalThreshold === 0)
      .sort((x, y) => (y.course.skillWeights.fashion_design ?? 0) - (x.course.skillWeights.fashion_design ?? 0) || byScore(x, y))[0];
    r.takeFirst = (viaBuildsOn ?? fallback)?.course ?? courses.find((c) => r.course.buildsOn.includes(c.id)) ?? null;
    if (r.takeFirst) r.caveats.unshift(`Take “${r.takeFirst.title}” first`);
  }

  // Step 4: playlist grouping (each course in exactly one group)
  const groupOf = (r: Recommendation): GroupId =>
    !r.ready ? 'later' : r.course.level === 1 ? 'start' : r.course.practicalOrientation === 'hands_on' ? 'apply' : 'deeper';
  const meta: Record<GroupId, [string, string]> = {
    start: ['Start here', 'Intro level, ready for you now'],
    deeper: ['Go deeper', 'Intermediate and advanced, theory-led'],
    apply: ['Apply it', 'Hands-on studios and projects'],
    later: ['Later (stretch)', 'Worth it once you have the basics'],
  };
  const order: GroupId[] = ['start', 'deeper', 'apply', 'later'];
  const groups = order.map((id) => ({ id, title: meta[id][0], subtitle: meta[id][1], items: candidates.filter((r) => groupOf(r) === id) }));

  return { groups, excluded, debug: { inferredLevel: inferLevel(answers), userTechnical: tech, considered: courses.length } };
}
