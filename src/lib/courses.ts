import catalogueJson from '@/data/courses.json';
import { CatalogueSchema, type Course, type SubSkill } from '@/data/schema';

export type { Course, SubSkill };

// Validated at startup: a bad import fails loudly instead of rendering wrong data.
const catalogue = CatalogueSchema.parse(catalogueJson);

export const MACRO_SKILL: string = catalogue.macroSkill;
export const TAXONOMY: SubSkill[] = catalogue.taxonomy;
export const COURSES: Course[] = catalogue.courses;

/** Demo rule only: a full-time academic year is 60 CFU. */
export const MAX_CREDITS = 60;

const SKILL_COLORS = ['#7C3AED', '#0E7490', '#2563EB', '#BE185D', '#C2410C', '#15803D', '#4D7C0F'];
export const skillColor = (id: string) => SKILL_COLORS[Math.max(0, TAXONOMY.findIndex((s) => s.id === id)) % SKILL_COLORS.length];
export const skillLabel = (id: string) => TAXONOMY.find((s) => s.id === id)?.label ?? id;

/** The sub-skill with the highest team-assigned weight. */
export const mainSkill = (c: Course) =>
  Object.entries(c.skillWeights).sort((a, b) => b[1] - a[1])[0]?.[0] ?? TAXONOMY[0].id;

export const strongSkills = (c: Course) =>
  Object.entries(c.skillWeights)
    .filter(([, w]) => w >= 2)
    .sort((a, b) => b[1] - a[1])
    .map(([id]) => id);

export const LANGUAGE_LABEL: Record<string, string> = { it: 'Italian', en: 'English', mixed: 'Mixed' };
export const ORIENTATION_LABEL: Record<string, string> = { theory: 'Theory', mixed: 'Mixed', hands_on: 'Hands-on' };

export const titleCase = (s: string) => s.replace(/\w\S*/g, (w) => w[0].toUpperCase() + w.slice(1).toLowerCase());

export const getCourse = (id: string) => COURSES.find((c) => c.id === id);
