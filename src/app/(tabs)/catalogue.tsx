import Ionicons from '@expo/vector-icons/Ionicons';
import { useMemo, useState } from 'react';
import { FlatList, Pressable, ScrollView, StyleSheet, Switch, Text, TextInput, View } from 'react-native';
import { CourseCard } from '@/components/CourseCard';
import { COURSES, MACRO_SKILL, TAXONOMY, skillColor } from '@/lib/courses';

const LEVELS = ['All', 'BSc', 'MSc'] as const;

export default function Catalogue() {
  const [query, setQuery] = useState('');
  const [level, setLevel] = useState<(typeof LEVELS)[number]>('All');
  const [skill, setSkill] = useState<string | null>(null);
  const [englishOnly, setEnglishOnly] = useState(false);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    return COURSES.filter(
      (c) =>
        (level === 'All' || c.degreeLevel === level) &&
        (!skill || (c.skillWeights[skill] ?? 0) >= 2) &&
        (!englishOnly || c.teachingLanguage === 'en') &&
        (!q ||
          c.title.toLowerCase().includes(q) ||
          c.code.includes(q) ||
          c.lecturers.some((l) => l.toLowerCase().includes(q)) ||
          c.tags.some((t) => t.toLowerCase().includes(q))),
    ).sort((a, b) => (skill ? (b.skillWeights[skill] ?? 0) - (a.skillWeights[skill] ?? 0) : 0));
  }, [query, level, skill, englishOnly]);

  return (
    <FlatList
      style={styles.screen}
      data={results}
      keyExtractor={(c) => c.id}
      renderItem={({ item }) => <CourseCard course={item} />}
      keyboardShouldPersistTaps="handled"
      ListHeaderComponent={
        <View>
          <Text style={styles.area}>{MACRO_SKILL}</Text>
          <Coverage />
          <View style={styles.search}>
            <Ionicons name="search" size={18} color="#94A3B8" />
            <TextInput
              value={query}
              onChangeText={setQuery}
              placeholder="Search title, code, teacher or tag"
              placeholderTextColor="#94A3B8"
              style={styles.input}
              clearButtonMode="while-editing"
              accessibilityLabel="Search courses"
            />
          </View>

          <View style={styles.segment}>
            {LEVELS.map((l) => (
              <Pressable
                key={l}
                onPress={() => setLevel(l)}
                accessibilityRole="button"
                accessibilityState={{ selected: level === l }}
                style={[styles.segBtn, level === l && styles.segBtnOn]}
              >
                <Text style={[styles.segText, level === l && styles.segTextOn]}>{l}</Text>
              </Pressable>
            ))}
          </View>

          <Text style={styles.label}>Skill you want to build</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
            <Pressable onPress={() => setSkill(null)} style={[styles.chip, !skill && styles.chipOn]}>
              <Text style={[styles.chipText, !skill && styles.chipTextOn]}>Any</Text>
            </Pressable>
            {TAXONOMY.map((s) => (
              <Pressable key={s.id} onPress={() => setSkill(s.id)} style={[styles.chip, skill === s.id && styles.chipOn]}>
                <Text style={[styles.chipText, skill === s.id && styles.chipTextOn]}>{s.label}</Text>
              </Pressable>
            ))}
          </ScrollView>

          <View style={styles.toggleRow}>
            <Text style={styles.toggleText}>Taught in English only</Text>
            <Switch value={englishOnly} onValueChange={setEnglishOnly} accessibilityLabel="Taught in English only" />
          </View>

          <Text style={styles.count}>
            {results.length} of {COURSES.length} courses
          </Text>
        </View>
      }
      ListEmptyComponent={<Text style={styles.empty}>No courses match these filters.</Text>}
      contentContainerStyle={{ paddingBottom: 24 }}
    />
  );
}

/** How many courses build each sub-skill strongly (weight >= 2), so gaps are visible. */
function Coverage() {
  const counts = TAXONOMY.map((s) => ({ ...s, n: COURSES.filter((c) => (c.skillWeights[s.id] ?? 0) >= 2).length }));
  const max = Math.max(1, ...counts.map((c) => c.n));
  return (
    <View style={styles.coverage}>
      <Text style={styles.coverageTitle}>Coverage: courses that build each skill strongly</Text>
      {counts.map((c) => (
        <View key={c.id} style={styles.covRow} accessibilityLabel={`${c.label}: ${c.n} courses`}>
          <Text style={styles.covLabel} numberOfLines={1}>
            {c.label}
          </Text>
          <View style={styles.covBar}>
            <View style={{ width: `${(c.n / max) * 100}%`, height: '100%', borderRadius: 4, backgroundColor: skillColor(c.id) }} />
          </View>
          <Text style={[styles.covN, c.n <= 1 && { color: '#B91C1C' }]}>{c.n}</Text>
        </View>
      ))}
      <Text style={styles.covNote}>Red = gap (1 or fewer courses). Weights are team interpretations.</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  coverage: { backgroundColor: '#fff', marginHorizontal: 16, marginTop: 10, borderRadius: 14, padding: 14, gap: 7 },
  coverageTitle: { fontSize: 14, fontWeight: '700', color: '#0F172A', marginBottom: 2 },
  covRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  covLabel: { width: 150, fontSize: 12, color: '#334155' },
  covBar: { flex: 1, height: 8, borderRadius: 4, backgroundColor: '#F1F5F9', overflow: 'hidden' },
  covN: { width: 18, textAlign: 'right', fontSize: 13, fontWeight: '700', color: '#0F172A' },
  covNote: { fontSize: 11, color: '#64748B', marginTop: 2 },
  screen: { flex: 1, backgroundColor: '#F1F5F9' },
  area: { marginHorizontal: 16, marginTop: 14, fontSize: 13, color: '#64748B', fontWeight: '600' },
  search: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#fff',
    margin: 16,
    marginTop: 8,
    marginBottom: 10,
    paddingHorizontal: 12,
    borderRadius: 12,
    height: 44,
  },
  input: { flex: 1, fontSize: 15, color: '#0F172A' },
  segment: { flexDirection: 'row', marginHorizontal: 16, backgroundColor: '#E2E8F0', borderRadius: 10, padding: 3 },
  segBtn: { flex: 1, minHeight: 38, alignItems: 'center', justifyContent: 'center', borderRadius: 8 },
  segBtnOn: { backgroundColor: '#fff' },
  segText: { fontSize: 14, color: '#475569', fontWeight: '600' },
  segTextOn: { color: '#0F172A' },
  label: { marginHorizontal: 16, marginTop: 14, fontSize: 12, color: '#64748B', fontWeight: '600' },
  chips: { paddingHorizontal: 16, gap: 8, paddingVertical: 8 },
  chip: { paddingHorizontal: 14, minHeight: 36, justifyContent: 'center', borderRadius: 999, backgroundColor: '#E2E8F0' },
  chipOn: { backgroundColor: '#111827' },
  chipText: { fontSize: 13, color: '#334155', fontWeight: '500' },
  chipTextOn: { color: '#fff' },
  toggleRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginHorizontal: 16, marginTop: 4 },
  toggleText: { fontSize: 14, color: '#0F172A' },
  count: { marginHorizontal: 16, marginVertical: 10, fontSize: 13, color: '#64748B' },
  empty: { textAlign: 'center', color: '#64748B', marginTop: 40 },
});
