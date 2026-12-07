import type { Course, SubSkill } from '../data/schema';

export type { Course, SubSkill };

export type Priority = 'high' | 'medium';
export type School = 'fashion' | 'design_other' | 'architecture' | 'management' | 'engineering' | 'other';
export type Experience = 'none' | 'some' | 'strong';
export type Orientation = 'theory' | 'mixed' | 'hands_on';
export type Workload = 'light' | 'medium' | 'heavy';
export type LanguagePref = 'en_only' | 'en_exam' | 'it_ok';

export type Answers = {
  goals: Record<string, Priority>; // 1–3 sub-skill ids
  school: School;
  degreeLevel: 'BSc' | 'MSc';
  designExperience: Experience; // design studio / pattern making
  digitalSkills: Experience; // 3D / graphics software
  orientation: Orientation | 'any';
  time: Workload;
  language: LanguagePref;
  strictAccess: boolean;
};

export type Factor = 'skill' | 'level' | 'format' | 'workload';

export type ScoreBreakdown = Record<Factor, { value: number; weight: number; contribution: number }>;

export type GroupId = 'start' | 'deeper' | 'apply' | 'later';

export type Recommendation = {
  course: Course;
  score: number;
  breakdown: ScoreBreakdown;
  ready: boolean;
  takeFirst: Course | null;
  why: string[]; // top contributing factors, plain language
  caveats: string[];
};

export type Exclusion = { course: Course; reasons: string[] };

export type Result = {
  groups: { id: GroupId; title: string; subtitle: string; items: Recommendation[] }[];
  excluded: Exclusion[];
  debug: { inferredLevel: number; userTechnical: number; considered: number };
};
