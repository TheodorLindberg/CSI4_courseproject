import { Redirect, router } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useRecommendations } from '@/lib/useRecommendations';

export default function WhyNot() {
  const result = useRecommendations();
  if (!result) return <Redirect href="/questionnaire" />;

  return (
    <ScrollView style={{ flex: 1, backgroundColor: '#F1F5F9' }} contentContainerStyle={{ padding: 16, gap: 12 }}>
      <Text style={styles.intro}>These courses were left out of your playlist. Change your answers if a reason does not apply to you.</Text>
      {result.excluded.length === 0 && <Text style={styles.intro}>Nothing was left out.</Text>}
      {result.excluded.map(({ course, reasons }) => (
        <Pressable key={course.id} style={styles.card} onPress={() => router.push(`/course/${course.id}`)} accessibilityRole="button">
          <Text style={styles.title}>{course.title}</Text>
          <Text style={styles.meta}>
            {course.degreeLevel} · {course.credits} CFU · {course.teachingLanguage === 'en' ? 'English' : 'Italian'}
          </Text>
          <View style={{ gap: 4, marginTop: 4 }}>
            {reasons.map((r) => (
              <Text key={r} style={styles.reason}>
                ✕ {r}
              </Text>
            ))}
          </View>
        </Pressable>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  intro: { fontSize: 14, color: '#475569', lineHeight: 20 },
  card: { backgroundColor: '#fff', borderRadius: 14, padding: 14 },
  title: { fontSize: 16, fontWeight: '700', color: '#0F172A' },
  meta: { fontSize: 12, color: '#64748B', marginTop: 2 },
  reason: { fontSize: 14, color: '#B91C1C' },
});
