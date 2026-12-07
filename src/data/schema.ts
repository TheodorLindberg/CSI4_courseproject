import { z } from 'zod';

const hours = z.number().nonnegative().nullable();

export const SubSkillSchema = z.object({ id: z.string(), label: z.string(), description: z.string() });

export const CourseSchema = z.object({
  id: z.string().regex(/^[a-z0-9-]+$/),
  isSample: z.boolean(),
  // --- facts (verified from official pages) ---
  title: z.string().min(1),
  code: z.string(),
  degreeLevel: z.enum(['BSc', 'MSc', 'Any']),
  school: z.string().nullable(),
  programme: z.string().nullable(),
  track: z.string().nullable(),
  programmeYear: z.number().nullable(),
  semester: z.string().nullable(),
  campus: z.string().nullable(),
  credits: z.number().positive(),
  courseType: z.string().nullable(),
  format: z.enum(['curricular', 'passion_in_action', 'mooc', 'workshop', 'innovative_teaching']),
  innovativeTeaching: z.string().nullable(),
  lecturers: z.array(z.string()),
  modules: z.array(z.string()),
  teachingLanguage: z.enum(['it', 'en', 'mixed']),
  examInEnglishPossible: z.boolean().nullable(),
  hours: z.object({
    lecture: hours,
    interactive: hours,
    assessed: hours,
    lab: hours,
    project: hours,
    supervisedTotal: hours,
    selfStudy: hours,
    total: hours,
  }),
  prerequisitesText: z.string().nullable(),
  shortDescription: z.string(),
  learningOutcomes: z.array(z.string()),
  assessment: z.string().nullable(),
  software: z.string().nullable(),
  officialUrl: z.string().url(),
  syllabusUrl: z.string().url().nullable(),
  // --- team interpretations ---
  skillWeights: z.record(z.string(), z.union([z.literal(0), z.literal(1), z.literal(2), z.literal(3)])),
  level: z.union([z.literal(1), z.literal(2), z.literal(3)]),
  technicalThreshold: z.union([z.literal(0), z.literal(1), z.literal(2)]),
  access: z.enum(['open_to_all', 'school_restricted', 'programme_only', 'unverified']),
  practicalShare: z.number().min(0).max(1).nullable(),
  practicalOrientation: z.enum(['theory', 'mixed', 'hands_on']).nullable(),
  workloadClass: z.enum(['light', 'medium', 'heavy']).nullable(),
  buildsOn: z.array(z.string()),
  tags: z.array(z.string()),
  notes: z.string().nullable(),
  // --- provenance ---
  academicYear: z.string(),
  retrievedOn: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
});

export const CatalogueSchema = z.object({
  macroSkill: z.string(),
  taxonomy: z.array(SubSkillSchema).min(1),
  courses: z.array(CourseSchema),
});

export type SubSkill = z.infer<typeof SubSkillSchema>;
export type Course = z.infer<typeof CourseSchema>;
export type Catalogue = z.infer<typeof CatalogueSchema>;

// --- questionnaire answers and demo personas ---
const experience = z.enum(['none', 'some', 'strong']);
export const AnswersSchema = z.object({
  goals: z.record(z.string(), z.enum(['high', 'medium'])),
  school: z.enum(['fashion', 'design_other', 'architecture', 'management', 'engineering', 'other']),
  degreeLevel: z.enum(['BSc', 'MSc']),
  designExperience: experience,
  digitalSkills: experience,
  orientation: z.enum(['theory', 'mixed', 'hands_on', 'any']),
  time: z.enum(['light', 'medium', 'heavy']),
  language: z.enum(['en_only', 'en_exam', 'it_ok']),
  strictAccess: z.boolean(),
});
export const PersonasSchema = z.array(z.object({ id: z.string(), name: z.string(), summary: z.string(), answers: AnswersSchema }));
