/** All tunables for the recommender. Change numbers here, not in the engine. */
export const DEFAULT_CONFIG = {
  weights: { skill: 0.5, level: 0.2, format: 0.15, workload: 0.15 },
  priorityValue: { high: 2, medium: 1 },
  maxSkillWeight: 3,
  /** Partial credit for an orientation one step away (theory↔mixed↔hands_on) or "no preference". */
  formatAdjacent: 0.5,
  formatNoPreference: 0.5,
  workloadOneOff: 0.5,
  /** Max courses per playlist group before "show more". */
  groupCap: 3,
  /** Drop recommendations whose total score is below this. */
  minScore: 0,
};

export type Config = typeof DEFAULT_CONFIG;
