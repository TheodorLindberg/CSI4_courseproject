import { useMemo } from 'react';
import { DEFAULT_CONFIG } from '@/engine/config';
import { recommend } from '@/engine/recommend';
import { COURSES, TAXONOMY } from './courses';
import { useStore } from './store';

/** Recomputes whenever the answers change, so refining is instant. */
export function useRecommendations() {
  const { answers } = useStore();
  return useMemo(() => (answers ? recommend(answers, COURSES, TAXONOMY, DEFAULT_CONFIG) : null), [answers]);
}
