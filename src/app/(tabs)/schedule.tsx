import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { notify } from '@/lib/notify';
import { CourseCard } from '@/components/CourseCard';
import { MAX_CREDITS } from '@/lib/courses';
import { useStore } from '@/lib/store';

export default function Schedule() {
  const { selected, totalCredits, clear } = useStore();
  const pct = Math.min(totalCredits / MAX_CREDITS, 1);

  const submit = () =>
    notify(
      'Plan saved for this session',
      `${selected.length} course${selected.length === 1 ? '' : 's'}, ${totalCredits} CFU. This is a prototype: nothing is sent or stored. Add the courses to your study plan in Polimi Online Services.`,
      [{ text: 'Start over', onPress: clear }, { text: 'OK' }],
    );

  return (
    <FlatList
      style={styles.screen}
      data={selected}
      keyExtractor={(c) => c.id}
      renderItem={({ item }) => <CourseCard course={item} />}
      ListHeaderComponent={
        <View style={styles.summary}>
          <Text style={styles.summaryLabel}>Credits in my plan</Text>
          <Text style={styles.summaryValue}>
            {totalCredits} <Text style={styles.summaryMax}>/ {MAX_CREDITS}</Text>
          </Text>
          <View style={styles.bar}>
            <View style={[styles.barFill, { width: `${pct * 100}%` }]} />
          </View>
          <Text style={styles.hint}>
            {totalCredits < MAX_CREDITS ? `${MAX_CREDITS - totalCredits} CFU left of a ${MAX_CREDITS}-CFU year` : 'Full-time year reached ✓'}
          </Text>
        </View>
      }
      ListEmptyComponent={
        <View style={styles.empty}>
          <Ionicons name="school-outline" size={56} color="#CBD5E1" />
          <Text style={styles.emptyTitle}>Nothing saved yet. Bookmark courses from your playlist or the catalogue.</Text>
          <Pressable style={styles.primary} onPress={() => router.navigate('/catalogue')}>
            <Text style={styles.primaryText}>Browse courses</Text>
          </Pressable>
        </View>
      }
      ListFooterComponent={
        selected.length > 0 ? (
          <View style={{ paddingHorizontal: 16, gap: 10 }}>
            <Pressable style={styles.primary} onPress={submit}>
              <Text style={styles.primaryText}>Finish</Text>
            </Pressable>
            <Pressable onPress={clear} style={{ alignItems: 'center', padding: 8 }}>
              <Text style={{ color: '#DC2626', fontWeight: '600' }}>Clear all</Text>
            </Pressable>
          </View>
        ) : undefined
      }
      contentContainerStyle={{ paddingBottom: 24 }}
    />
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#F1F5F9' },
  summary: { backgroundColor: '#111827', margin: 16, borderRadius: 16, padding: 18, gap: 6 },
  summaryLabel: { color: '#C7D2FE', fontSize: 13, fontWeight: '600' },
  summaryValue: { color: '#fff', fontSize: 34, fontWeight: '800' },
  summaryMax: { fontSize: 18, color: '#C7D2FE', fontWeight: '600' },
  bar: { height: 8, backgroundColor: 'rgba(255,255,255,0.25)', borderRadius: 4, overflow: 'hidden' },
  barFill: { height: '100%', backgroundColor: '#fff', borderRadius: 4 },
  hint: { color: '#E0E7FF', fontSize: 12 },
  empty: { alignItems: 'center', gap: 12, marginTop: 40, paddingHorizontal: 16 },
  emptyTitle: { fontSize: 16, color: '#64748B', textAlign: 'center' },
  primary: { backgroundColor: '#111827', borderRadius: 12, paddingVertical: 14, paddingHorizontal: 24, alignItems: 'center' },
  primaryText: { color: '#fff', fontWeight: '700', fontSize: 15 },
});
