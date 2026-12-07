// Run with `npm run data:validate` after `npm run data:import`.
import catalogueJson from '../courses.json';
import personasJson from '../personas.json';
import { expect, test } from '@jest/globals';
import { CatalogueSchema, PersonasSchema } from '../schema';

const cat = CatalogueSchema.parse(catalogueJson);
const skillIds = new Set(cat.taxonomy.map((s) => s.id));
const courseIds = new Set(cat.courses.map((c) => c.id));

test('catalogue matches the schema', () => {
  expect(cat.courses.length).toBeGreaterThan(0);
});

test.each(cat.courses.map((c) => [c.id, c] as const))('%s: references are valid', (_id, c) => {
  for (const k of Object.keys(c.skillWeights)) expect(skillIds).toContain(k);
  for (const b of c.buildsOn) expect(courseIds).toContain(b);
  expect(c.officialUrl).toMatch(/^https:\/\//);
  expect(Object.values(c.skillWeights).some((w) => w > 0)).toBe(true);
});

test('ids are unique', () => {
  expect(courseIds.size).toBe(cat.courses.length);
});

test('personas match the schema and use known sub-skills', () => {
  for (const p of PersonasSchema.parse(personasJson)) for (const k of Object.keys(p.answers.goals)) expect(skillIds).toContain(k);
});
