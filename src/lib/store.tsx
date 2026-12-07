import { createContext, ReactNode, useContext, useMemo, useState } from 'react';
import type { Answers } from '@/engine/types';
import { COURSES, Course, MAX_CREDITS } from './courses';

// Everything lives in memory only: nothing is persisted (privacy by design).
type Store = {
  answers: Answers | null;
  setAnswers: (a: Answers | null) => void;
  selectedIds: string[];
  selected: Course[];
  totalCredits: number;
  isSelected: (id: string) => boolean;
  toggle: (course: Course) => { ok: boolean; reason?: string };
  clear: () => void;
};

const StoreContext = createContext<Store | null>(null);

export function StoreProvider({ children }: { children: ReactNode }) {
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [answers, setAnswers] = useState<Answers | null>(null);

  const value = useMemo<Store>(() => {
    const selected = COURSES.filter((c) => selectedIds.includes(c.id));
    const totalCredits = selected.reduce((sum, c) => sum + c.credits, 0);
    return {
      answers,
      setAnswers,
      selectedIds,
      selected,
      totalCredits,
      isSelected: (id) => selectedIds.includes(id),
      toggle: (course) => {
        if (selectedIds.includes(course.id)) {
          setSelectedIds((ids) => ids.filter((i) => i !== course.id));
          return { ok: true };
        }
        if (totalCredits + course.credits > MAX_CREDITS)
          return { ok: false, reason: `A full-time year is ${MAX_CREDITS} CFU. Remove a course first.` };
        setSelectedIds((ids) => [...ids, course.id]);
        return { ok: true };
      },
      clear: () => setSelectedIds([]),
    };
  }, [selectedIds, answers]);

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore must be used inside StoreProvider');
  return ctx;
}
