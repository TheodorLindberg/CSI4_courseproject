import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { notify } from '@/lib/notify';
import type { Factor, Recommendation } from '@/engine/types';
import { LANGUAGE_LABEL, ORIENTATION_LABEL, mainSkill, skillColor } from '@/lib/courses';
import { useStore } from '@/lib/store';

const FACTOR_LABEL: Record<Factor, string> = { skill: 'Skill match', level: 'Level fit', format: 'Format fit', workload: 'Workload fit' };

export function ResultCard({ rec }: { rec: Recommendation }) {
  const { course: c, score, breakdown } = rec;
  const [open, setOpen] = useState(false);
  const { isSelected, toggle } = useStore();
  const selected = isSelected(c.id);
  const color = skillColor(mainSkill(c));

  const onToggle = () => {
    const res = toggle(c);
    if (!res.ok) notify("Can't add course", res.reason);
  };

  return (
    <View style={styles.card}>
      <Pressable onPress={() => router.push(`/course/${c.id}`)} accessibilityRole="button" accessibilityLabel={`Open ${c.title}`}>
        <View style={styles.top}>
          <View style={{ flex: 1, gap: 4 }}>
            <Text style={styles.title}>{c.title}</Text>
            <View style={styles.chips}>
              <Chip text={c.degreeLevel} />
              <Chip text={`${c.credits} CFU · ${c.hours.total} h`} />
              <Chip text={LANGUAGE_LABEL[c.teachingLanguage]} hi={c.teachingLanguage === 'en'} />
              {c.practicalOrientation && <Chip text={ORIENTATION_LABEL[c.practicalOrientation]} />}
            </View>
          </View>
          <Pressable
            onPress={onToggle}
            hitSlop={8}
            accessibilityRole="button"
            accessibilityLabel={selected ? `Remove ${c.title} from my plan` : `Add ${c.title} to my plan`}
            style={[styles.add, selected && styles.addOn]}
          >
            <Ionicons name={selected ? 'bookmark' : 'bookmark-outline'} size={20} color={selected ? '#fff' : '#111827'} />
          </Pressable>
        </View>

        <View style={styles.scoreRow} accessibilityLabel={`Match ${Math.round(score * 100)} percent`}>
          <View style={styles.bar}>
            <View style={[styles.barFill, { width: `${score * 100}%`, backgroundColor: color }]} />
          </View>
          <Text style={styles.score}>{Math.round(score * 100)}%</Text>
        </View>

        {rec.why.length > 0 && <Text style={styles.why}>{rec.why.join(' · ')}</Text>}
        {rec.caveats.map((cv) => (
          <View key={cv} style={styles.caveat}>
            <Ionicons name="alert-circle-outline" size={14} color="#92400E" />
            <Text style={styles.caveatText}>{cv}</Text>
          </View>
        ))}
      </Pressable>

      <Pressable onPress={() => setOpen(!open)} style={styles.toggle} accessibilityRole="button" accessibilityState={{ expanded: open }}>
        <Text style={styles.toggleText}>{open ? 'Hide' : 'Show'} score breakdown</Text>
        <Ionicons name={open ? 'chevron-up' : 'chevron-down'} size={16} color="#475569" />
      </Pressable>
      {open && (
        <View style={{ gap: 6 }}>
          {(Object.keys(breakdown) as Factor[]).map((f) => (
            <View key={f} style={styles.bdRow}>
              <Text style={styles.bdLabel}>{FACTOR_LABEL[f]}</Text>
              <Text style={styles.bdValue}>
                {Math.round(breakdown[f].value * 100)}% × {breakdown[f].weight} = {breakdown[f].contribution.toFixed(2)}
              </Text>
            </View>
          ))}
          <View style={[styles.bdRow, { borderTopWidth: 1, borderTopColor: '#E2E8F0', paddingTop: 6 }]}>
            <Text style={[styles.bdLabel, { fontWeight: '700' }]}>Total</Text>
            <Text style={[styles.bdValue, { fontWeight: '700' }]}>{score.toFixed(2)}</Text>
          </View>
        </View>
      )}
    </View>
  );
}

function Chip({ text, hi }: { text: string; hi?: boolean }) {
  return (
    <View style={[styles.chip, hi && { backgroundColor: '#DBEAFE' }]}>
      <Text style={[styles.chipText, hi && { color: '#1D4ED8' }]}>{text}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: '#fff', borderRadius: 14, padding: 14, gap: 8, marginHorizontal: 16, marginBottom: 12 },
  top: { flexDirection: 'row', gap: 10, alignItems: 'flex-start' },
  title: { fontSize: 17, fontWeight: '700', color: '#0F172A' },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  chip: { backgroundColor: '#F1F5F9', borderRadius: 999, paddingHorizontal: 8, paddingVertical: 3 },
  chipText: { fontSize: 11, color: '#475569', fontWeight: '600' },
  add: { width: 44, height: 44, borderRadius: 22, borderWidth: 1.5, borderColor: '#111827', alignItems: 'center', justifyContent: 'center' },
  addOn: { backgroundColor: '#111827' },
  scoreRow: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 8 },
  bar: { flex: 1, height: 8, borderRadius: 4, backgroundColor: '#E2E8F0', overflow: 'hidden' },
  barFill: { height: '100%', borderRadius: 4 },
  score: { width: 40, textAlign: 'right', fontSize: 13, fontWeight: '700', color: '#0F172A' },
  why: { fontSize: 14, color: '#0F172A', lineHeight: 20, marginTop: 6 },
  caveat: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 4 },
  caveatText: { fontSize: 12, color: '#92400E', flex: 1 },
  toggle: { flexDirection: 'row', alignItems: 'center', gap: 4, minHeight: 36 },
  toggleText: { fontSize: 13, color: '#475569', fontWeight: '600' },
  bdRow: { flexDirection: 'row', justifyContent: 'space-between' },
  bdLabel: { fontSize: 13, color: '#334155' },
  bdValue: { fontSize: 13, color: '#334155', fontVariant: ['tabular-nums'] },
});
