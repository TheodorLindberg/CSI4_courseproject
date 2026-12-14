import catalogueJson from '../../data/courses.json';
import personasJson from '../../data/personas.json';
import { describe, expect, test } from '@jest/globals';
import { CatalogueSchema, PersonasSchema } from '../../data/schema';
import { DEFAULT_CONFIG } from '../config';
import { hardFilterReasons, inferLevel, recommend, score, skillMatch } from '../recommend';
import type { Answers, Result } from '../types';

const catalogue = CatalogueSchema.parse(catalogueJson);
const { courses, taxonomy } = catalogue;
const personas = PersonasSchema.parse(personasJson);
const persona = (id: string) => personas.find((p) => p.id === id)!.answers;
const course = (id: string) => courses.find((c) => c.id === id)!;
const run = (a: Answers) => recommend(a, courses, taxonomy, DEFAULT_CONFIG);
const recommendedIds = (r: Result) => r.groups.flatMap((g) => g.items.map((i) => i.course.id));
const groupOf = (r: Result, id: string) => r.groups.find((g) => g.items.some((i) => i.course.id === id))?.id;

const base: Answers = {
  goals: { fashion_design: 'high' },
  school: 'fashion',
  degreeLevel: 'BSc',
  designExperience: 'some',
  digitalSkills: 'some',
  orientation: 'any',
  time: 'heavy',
  language: 'it_ok',
  strictAccess: false,
};

describe('engine basics', () => {
  test('skill match is normalised to [0,1]', () => {
    expect(skillMatch(course('fashion-design-laboratory-1'), base)).toBe(1);
    expect(skillMatch(course('sociology-for-fashion'), base)).toBe(0);
  });

  test('total score uses the configured weights', () => {
    const { total, breakdown } = score(course('fashion-design-laboratory-1'), base);
    const sum = Object.values(breakdown).reduce((s, b) => s + b.value * b.weight, 0);
    expect(total).toBeCloseTo(sum, 3);
    expect(total).toBeGreaterThan(0);
    expect(total).toBeLessThanOrEqual(1);
  });

  test('courses with zero skill match are never recommended', () => {
    const r = run(base);
    expect(recommendedIds(r)).not.toContain('sociology-for-fashion');
    expect(r.excluded.find((e) => e.course.id === 'sociology-for-fashion')?.reasons[0]).toMatch(/skills you chose/);
  });

  test('language filter: English only drops Italian courses with a reason', () => {
    const reasons = hardFilterReasons(course('fashion-materials-technologies'), { ...base, language: 'en_only' });
    expect(reasons.join()).toMatch(/Italian/);
  });

  test('language filter: Italian with English exam is allowed when the syllabus says so', () => {
    const a = { ...base, language: 'en_exam' as const };
    expect(hardFilterReasons(course('fashion-materials-technologies'), a)).toEqual([]);
    expect(hardFilterReasons(course('sociology-for-fashion'), a).join()).toMatch(/exam/);
  });

  test('workload filter drops courses more than one class above available time', () => {
    const reasons = hardFilterReasons(course('fashion-craft'), { ...base, time: 'light' });
    expect(reasons.join()).toMatch(/heavy/);
    expect(hardFilterReasons(course('fashion-craft'), { ...base, time: 'medium' })).toEqual([]);
  });

  test('strict access excludes unverified courses', () => {
    const reasons = hardFilterReasons(course('sociology-for-fashion'), { ...base, strictAccess: true });
    expect(reasons.join()).toMatch(/not verified/);
  });

  test('inferred level uses degree and design experience', () => {
    expect(inferLevel({ ...base, degreeLevel: 'BSc', designExperience: 'none' })).toBe(1);
    expect(inferLevel({ ...base, degreeLevel: 'MSc', designExperience: 'strong' })).toBe(3);
  });

  test('not-ready courses go to Later with a course to take first', () => {
    const r = run({ ...base, designExperience: 'none', digitalSkills: 'none' });
    const later = r.groups.find((g) => g.id === 'later')!;
    expect(later.items.map((i) => i.course.id)).toContain('fashion-design-studio');
    expect(later.items.every((i) => i.takeFirst)).toBe(true);
  });

  test('every course appears in at most one group', () => {
    const ids = recommendedIds(run(base));
    expect(new Set(ids).size).toBe(ids.length);
  });

  test('explanations come from real factors', () => {
    const item = run(base).groups.flatMap((g) => g.items)[0];
    expect(item.why.length).toBeGreaterThan(0);
    expect(item.why[0]).toContain(taxonomy.find((t) => t.id === 'fashion_design')!.label);
  });

  test('deterministic', () => {
    expect(JSON.stringify(run(base))).toBe(JSON.stringify(run(base)));
  });
});

describe('demo personas', () => {
  const giulia = run(persona('giulia'));
  const marco = run(persona('marco'));
  const aiko = run(persona('aiko'));

  test('Giulia: branding courses lead, heavy studios are filtered by her light time', () => {
    const top = giulia.groups.flatMap((g) => g.items).sort((a, b) => b.score - a.score)[0];
    expect(['portfolio-digital-branding', 'design-for-branding-strategies', 'digital-fashion-experience-design']).toContain(top.course.id);
    expect(giulia.excluded.map((e) => e.course.id)).toEqual(expect.arrayContaining(['fashion-craft', 'fashion-design-studio']));
  });

  test('Marco: strict access keeps only fashion-programme studios; Fashion Craft is a stretch', () => {
    const ids = recommendedIds(marco);
    expect(ids.every((id) => course(id).access === 'programme_only')).toBe(true);
    expect(groupOf(marco, 'fashion-craft')).toBe('later');
    expect(marco.excluded.find((e) => e.course.id === 'fashion-materials-technologies')?.reasons.join()).toMatch(/not verified/);
  });

  test('Aiko: English only, Fashion Retail Experience recommended, no Italian courses', () => {
    const ids = recommendedIds(aiko);
    expect(ids).toContain('fashion-retail-experience');
    expect(ids.every((id) => course(id).teachingLanguage === 'en')).toBe(true);
  });

  test('the three personas get visibly different playlists', () => {
    const a = recommendedIds(giulia).join();
    const b = recommendedIds(marco).join();
    const c = recommendedIds(aiko).join();
    expect(new Set([a, b, c]).size).toBe(3);
  });

  test.each(['giulia', 'marco', 'aiko'])('%s snapshot', (id) => {
    const r = run(persona(id));
    expect({
      groups: r.groups.map((g) => ({ id: g.id, items: g.items.map((i) => `${i.course.id} ${i.score}`) })),
      excluded: r.excluded.map((e) => e.course.id),
    }).toMatchSnapshot();
  });
});
