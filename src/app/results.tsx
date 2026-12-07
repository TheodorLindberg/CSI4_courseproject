import Ionicons from '@expo/vector-icons/Ionicons';
import { Redirect, router } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { ResultCard } from '@/components/ResultCard';
import { DEFAULT_CONFIG } from '@/engine/config';
import type { GroupId } from '@/engine/types';
import { skillLabel } from '@/lib/courses';
import { useStore } from '@/lib/store';
import { useRecommendations } from '@/lib/useRecommendations';

const LANG = { en_only: 'English only', en_exam: 'Italian OK with English exam', it_ok: 'Italian OK' };
const ICON: Record<GroupId, keyof typeof Ionicons.glyphMap> = {
  start: 'play-circle-outline',
  deeper: 'layers-outline',
  apply: 'construct-outline',
  later: 'time-outline',
};

export default function Results() {
  const { answers } = useStore();
  const result = useRecommendations();
  const [expanded, setExpanded] = useState<Partial<Record<GroupId, boolean>>>({});

  if (!answers || !result) return <Redirect href="/questionnaire" />;
  const total = result.groups.reduce((s, g) => s + g.items.length, 0);

  return (
    <ScrollView style={styles.screen} contentContainerStyle={{ paddingBottom: 40 }}>
      <View style={styles.summary}>
        <Text style={styles.summaryTitle}>Based on your answers</Text>
        <Text style={styles.summaryText}>
          Goals:{' '}
          {Object.entries(answers.goals)
            .map(([id, p]) => `${skillLabel(id)} (${p})`)
            .join(', ')}
        </Text>
        <Text style={styles.summaryText}>
          {answers.degreeLevel} · {answers.time} time · {LANG[answers.language]}
          {answers.strictAccess ? ' · only verified access' : ''}
        </Text>
        <Pressable style={styles.refine} onPress={() => router.push('/questionnaire')} accessibilityRole="button">
          <Ionicons name="options-outline" size={16} color="#111827" />
          <Text style={styles.refineText}>Refine answers</Text>
        </Pressable>
      </View>

      {total === 0 && (
        <Text style={styles.empty}>No course passes your filters. Try allowing Italian or turning off the access filter.</Text>
      )}

      {result.groups
        .filter((g) => g.items.length > 0)
        .map((g) => {
          const show = expanded[g.id] ? g.items : g.items.slice(0, DEFAULT_CONFIG.groupCap);
          return (
            <View key={g.id} style={{ marginTop: 18 }}>
              <View style={styles.groupHead}>
                <Ionicons name={ICON[g.id]} size={22} color="#111827" />
                <View>
                  <Text style={styles.groupTitle} accessibilityRole="header">
                    {g.title}
                  </Text>
                  <Text style={styles.groupSub}>{g.subtitle}</Text>
                </View>
              </View>
              {show.map((r) => (
                <ResultCard key={r.course.id} rec={r} />
              ))}
              {g.items.length > DEFAULT_CONFIG.groupCap && (
                <Pressable onPress={() => setExpanded({ ...expanded, [g.id]: !expanded[g.id] })} style={styles.more}>
                  <Text style={styles.moreText}>{expanded[g.id] ? 'Show less' : `Show ${g.items.length - DEFAULT_CONFIG.groupCap} more`}</Text>
                </Pressable>
              )}
            </View>
          );
        })}

      <Pressable style={styles.whyNot} onPress={() => router.push('/why-not')} accessibilityRole="button">
        <Ionicons name="eye-off-outline" size={18} color="#111827" />
        <Text style={styles.whyNotText}>Why not these? ({result.excluded.length} courses left out)</Text>
        <Ionicons name="chevron-forward" size={16} color="#64748B" />
      </Pressable>
      <Text style={styles.footnote}>
        Suggestions only, based on public course information and our team&apos;s interpretations. Always check the official page.
      </Text>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#F1F5F9' },
  summary: { backgroundColor: '#fff', margin: 16, marginBottom: 0, borderRadius: 14, padding: 16, gap: 4 },
  summaryTitle: { fontSize: 13, fontWeight: '700', color: '#64748B', textTransform: 'uppercase', letterSpacing: 0.5 },
  summaryText: { fontSize: 14, color: '#0F172A', lineHeight: 20 },
  refine: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    alignSelf: 'flex-start',
    marginTop: 8,
    minHeight: 40,
    paddingHorizontal: 14,
    borderRadius: 999,
    borderWidth: 1.5,
    borderColor: '#111827',
  },
  refineText: { fontSize: 14, fontWeight: '700', color: '#111827' },
  empty: { margin: 24, textAlign: 'center', color: '#64748B', fontSize: 15 },
  groupHead: { flexDirection: 'row', alignItems: 'center', gap: 10, marginHorizontal: 16, marginBottom: 10 },
  groupTitle: { fontSize: 19, fontWeight: '800', color: '#0F172A' },
  groupSub: { fontSize: 13, color: '#64748B' },
  more: { alignSelf: 'center', minHeight: 44, justifyContent: 'center', paddingHorizontal: 16 },
  moreText: { fontSize: 14, fontWeight: '700', color: '#111827' },
  whyNot: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: '#fff',
    marginHorizontal: 16,
    marginTop: 12,
    borderRadius: 14,
    padding: 16,
    minHeight: 52,
  },
  whyNotText: { flex: 1, fontSize: 15, fontWeight: '600', color: '#0F172A' },
  footnote: { margin: 16, fontSize: 12, color: '#64748B', textAlign: 'center' },
});
