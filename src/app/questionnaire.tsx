import { router } from 'expo-router';
import { ReactNode, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Switch, Text, View } from 'react-native';
import type { Answers, Priority } from '@/engine/types';
import { TAXONOMY } from '@/lib/courses';
import { useStore } from '@/lib/store';

const DEFAULTS: Answers = {
  goals: {},
  school: 'design_other',
  degreeLevel: 'BSc',
  designExperience: 'none',
  digitalSkills: 'none',
  orientation: 'any',
  time: 'medium',
  language: 'it_ok',
  strictAccess: false,
};

const STEPS = ['Goal', 'Background', 'Experience', 'Format', 'Time', 'Constraints'];

export default function Questionnaire() {
  const { answers, setAnswers } = useStore();
  const [a, setA] = useState<Answers>(answers ?? DEFAULTS);
  const [step, setStep] = useState(0);
  const set = <K extends keyof Answers>(k: K, v: Answers[K]) => setA((prev) => ({ ...prev, [k]: v }));

  const goalCount = Object.keys(a.goals).length;
  const cycleGoal = (id: string) => {
    const cur = a.goals[id];
    const next: Priority | undefined = !cur ? 'high' : cur === 'high' ? 'medium' : undefined;
    if (!cur && goalCount >= 3) return;
    const goals = { ...a.goals };
    if (next) goals[id] = next;
    else delete goals[id];
    set('goals', goals);
  };

  const finish = () => {
    setAnswers(a);
    router.replace('/results');
  };
  const canNext = step !== 0 || goalCount > 0;

  return (
    <View style={styles.screen}>
      <View style={styles.progressWrap} accessibilityLabel={`Step ${step + 1} of ${STEPS.length}`}>
        <View style={styles.progress}>
          <View style={[styles.progressFill, { width: `${((step + 1) / STEPS.length) * 100}%` }]} />
        </View>
        <Text style={styles.stepLabel}>
          Step {step + 1} of {STEPS.length} · {STEPS[step]}
        </Text>
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        {step === 0 && (
          <Question title="Which skills do you want to build?" hint="Choose 1–3. Tap once for high priority, twice for medium, three times to remove.">
            {TAXONOMY.map((s) => {
              const p = a.goals[s.id];
              return (
                <Pressable
                  key={s.id}
                  onPress={() => cycleGoal(s.id)}
                  accessibilityRole="button"
                  accessibilityState={{ selected: !!p }}
                  accessibilityLabel={`${s.label}${p ? `, ${p} priority` : ''}`}
                  style={[styles.option, p && styles.optionOn, !p && goalCount >= 3 && { opacity: 0.45 }]}
                >
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.optionTitle, p && styles.optionTitleOn]}>{s.label}</Text>
                    <Text style={[styles.optionHint, p && { color: '#CBD5E1' }]}>{s.description}</Text>
                  </View>
                  {p && (
                    <View style={[styles.badge, p === 'medium' && { backgroundColor: '#64748B' }]}>
                      <Text style={styles.badgeText}>{p === 'high' ? 'High' : 'Medium'}</Text>
                    </View>
                  )}
                </Pressable>
              );
            })}
          </Question>
        )}

        {step === 1 && (
          <>
            <Question title="Where do you study?">
              <Choices
                value={a.school}
                onChange={(v) => set('school', v)}
                options={[
                  ['fashion', 'Fashion Design / Design for the Fashion System'],
                  ['design_other', 'Another Design programme'],
                  ['architecture', 'Architecture'],
                  ['management', 'Management'],
                  ['engineering', 'Engineering'],
                  ['other', 'Other / exchange'],
                ]}
              />
            </Question>
            <Question title="Which level?">
              <Choices value={a.degreeLevel} onChange={(v) => set('degreeLevel', v)} options={[['BSc', 'Bachelor (BSc)'], ['MSc', 'Master (MSc)']]} row />
            </Question>
          </>
        )}

        {step === 2 && (
          <>
            <Question title="Design studio experience" hint="Design studios, sketching, pattern making, prototyping.">
              <Choices
                value={a.designExperience}
                onChange={(v) => set('designExperience', v)}
                options={[
                  ['none', 'None yet'],
                  ['some', 'Some – I have done a design studio'],
                  ['strong', 'Strong – I make collections or prototypes'],
                ]}
              />
            </Question>
            <Question title="Digital design tools" hint="Illustrator/Photoshop, Clo3D, Rhino, 3D modelling.">
              <Choices
                value={a.digitalSkills}
                onChange={(v) => set('digitalSkills', v)}
                options={[
                  ['none', 'None'],
                  ['some', 'Some'],
                  ['strong', 'Comfortable'],
                ]}
                row
              />
            </Question>
          </>
        )}

        {step === 3 && (
          <Question title="How do you like to learn?">
            <Choices
              value={a.orientation}
              onChange={(v) => set('orientation', v)}
              options={[
                ['theory', 'Theory – lectures and reading'],
                ['mixed', 'A mix of theory and practice'],
                ['hands_on', 'Hands-on – studios and projects'],
                ['any', 'No preference'],
              ]}
            />
          </Question>
        )}

        {step === 4 && (
          <Question title="How much time do you have this semester?" hint="1 CFU ≈ 25 hours including self-study.">
            <Choices
              value={a.time}
              onChange={(v) => set('time', v)}
              options={[
                ['light', 'Light – about 6 CFU (≈150 h)'],
                ['medium', 'Medium – up to 12 CFU (≈300 h)'],
                ['heavy', 'Heavy – a big studio (15–18 CFU)'],
              ]}
            />
          </Question>
        )}

        {step === 5 && (
          <>
            <Question title="Language">
              <Choices
                value={a.language}
                onChange={(v) => set('language', v)}
                options={[
                  ['en_only', 'English only'],
                  ['en_exam', 'Italian lectures OK if I can take the exam in English'],
                  ['it_ok', 'Italian is fine'],
                ]}
              />
            </Question>
            <View style={styles.toggle}>
              <View style={{ flex: 1 }}>
                <Text style={styles.optionTitle}>Only courses I can surely access</Text>
                <Text style={styles.optionHint}>Hides courses whose access for your programme we could not verify.</Text>
              </View>
              <Switch value={a.strictAccess} onValueChange={(v) => set('strictAccess', v)} accessibilityLabel="Only courses I can surely access" />
            </View>
          </>
        )}
      </ScrollView>

      <View style={styles.footer}>
        {step > 0 && (
          <Pressable style={[styles.navBtn, styles.backBtn]} onPress={() => setStep(step - 1)} accessibilityRole="button">
            <Text style={styles.backText}>Back</Text>
          </Pressable>
        )}
        <Pressable
          style={[styles.navBtn, styles.nextBtn, !canNext && { opacity: 0.4 }]}
          disabled={!canNext}
          onPress={() => (step < STEPS.length - 1 ? setStep(step + 1) : finish())}
          accessibilityRole="button"
        >
          <Text style={styles.nextText}>{step < STEPS.length - 1 ? 'Next' : 'Show my playlist'}</Text>
        </Pressable>
      </View>
    </View>
  );
}

function Question({ title, hint, children }: { title: string; hint?: string; children: ReactNode }) {
  return (
    <View style={{ gap: 10, marginBottom: 18 }}>
      <Text style={styles.title} accessibilityRole="header">
        {title}
      </Text>
      {hint && <Text style={styles.hint}>{hint}</Text>}
      {children}
    </View>
  );
}

function Choices<T extends string>({ value, onChange, options, row }: { value: T; onChange: (v: T) => void; options: [T, string][]; row?: boolean }) {
  return (
    <View style={row ? { flexDirection: 'row', gap: 8, flexWrap: 'wrap' } : { gap: 8 }}>
      {options.map(([v, label]) => (
        <Pressable
          key={v}
          onPress={() => onChange(v)}
          accessibilityRole="radio"
          accessibilityState={{ checked: value === v }}
          style={[styles.option, row && { flexGrow: 1 }, value === v && styles.optionOn]}
        >
          <Text style={[styles.optionTitle, value === v && styles.optionTitleOn]}>{label}</Text>
        </Pressable>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#F8FAFC' },
  progressWrap: { padding: 16, paddingBottom: 8, gap: 6, backgroundColor: '#F8FAFC' },
  progress: { height: 6, borderRadius: 3, backgroundColor: '#E2E8F0', overflow: 'hidden' },
  progressFill: { height: '100%', backgroundColor: '#111827' },
  stepLabel: { fontSize: 12, color: '#64748B', fontWeight: '600' },
  content: { padding: 16, paddingTop: 8 },
  title: { fontSize: 22, fontWeight: '800', color: '#0F172A' },
  hint: { fontSize: 14, color: '#64748B', lineHeight: 20 },
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    minHeight: 48,
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: 12,
    backgroundColor: '#fff',
    borderWidth: 1.5,
    borderColor: '#E2E8F0',
  },
  optionOn: { backgroundColor: '#111827', borderColor: '#111827' },
  optionTitle: { fontSize: 15, fontWeight: '600', color: '#0F172A' },
  optionTitleOn: { color: '#fff' },
  optionHint: { fontSize: 12, color: '#64748B', marginTop: 2 },
  badge: { backgroundColor: '#16A34A', borderRadius: 999, paddingHorizontal: 10, paddingVertical: 4 },
  badgeText: { color: '#fff', fontSize: 12, fontWeight: '700' },
  toggle: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: '#fff', borderRadius: 12, padding: 14 },
  footer: { flexDirection: 'row', gap: 10, padding: 16, paddingBottom: 32, borderTopWidth: 1, borderTopColor: '#E2E8F0', backgroundColor: '#fff' },
  navBtn: { minHeight: 50, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  backBtn: { paddingHorizontal: 22, borderWidth: 1.5, borderColor: '#111827' },
  backText: { fontSize: 16, fontWeight: '700', color: '#111827' },
  nextBtn: { flex: 1, backgroundColor: '#111827' },
  nextText: { fontSize: 16, fontWeight: '700', color: '#fff' },
});
