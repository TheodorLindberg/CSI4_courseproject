import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import type { Answers } from '@/engine/types';
import { COURSES, MACRO_SKILL } from '@/lib/courses';
import { PERSONAS } from '@/lib/personas';
import { useStore } from '@/lib/store';

export default function Home() {
  const { answers, setAnswers } = useStore();

  const loadPersona = (a: Answers) => {
    setAnswers(a);
    router.push('/results');
  };

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
      <Text style={styles.kicker}>{MACRO_SKILL}</Text>
      <Text style={styles.h1}>Find the Polimi fashion courses that fit your goals</Text>
      <Text style={styles.p}>
        Answer six short questions about the skills you want, your background and your time. You get a playlist of courses from our
        catalogue of {COURSES.length} Politecnico di Milano courses, with the reason behind each one.
      </Text>

      <View style={styles.steps}>
        {[
          ['flag-outline', 'Pick 1–3 skills you want to build'],
          ['person-outline', 'Tell us your background, time and language'],
          ['list-outline', 'Get a grouped playlist with explanations'],
        ].map(([icon, text]) => (
          <View key={text} style={styles.step}>
            <Ionicons name={icon as keyof typeof Ionicons.glyphMap} size={20} color="#111827" />
            <Text style={styles.stepText}>{text}</Text>
          </View>
        ))}
      </View>

      <Pressable style={styles.primary} onPress={() => router.push('/questionnaire')} accessibilityRole="button">
        <Text style={styles.primaryText}>{answers ? 'Edit my answers' : 'Start'}</Text>
      </Pressable>
      {answers && (
        <Pressable style={styles.secondary} onPress={() => router.push('/results')} accessibilityRole="button">
          <Text style={styles.secondaryText}>See my playlist</Text>
        </Pressable>
      )}

      <Text style={styles.h2}>Demo profiles</Text>
      <Text style={styles.small}>One tap loads an example student and shows their playlist.</Text>
      {PERSONAS.map((p) => (
        <Pressable
          key={p.id}
          style={styles.persona}
          onPress={() => loadPersona(p.answers)}
          accessibilityRole="button"
          accessibilityLabel={`Load demo profile ${p.name}`}
        >
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>{p.name[0]}</Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.personaName}>{p.name}</Text>
            <Text style={styles.small}>{p.summary}</Text>
          </View>
          <Ionicons name="chevron-forward" size={18} color="#94A3B8" />
        </Pressable>
      ))}

      <View style={styles.disclaimer}>
        <Ionicons name="information-circle-outline" size={18} color="#92400E" />
        <Text style={styles.disclaimerText}>
          Recommendations are suggestions based on public course information. They do not guarantee learning outcomes or formal recognition
          of skills. Always check the official course page. Your answers stay on this device and are forgotten when you close the app.
        </Text>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#F8FAFC' },
  content: { padding: 20, gap: 14, paddingBottom: 40 },
  kicker: { fontSize: 13, fontWeight: '700', color: '#64748B', textTransform: 'uppercase', letterSpacing: 0.6 },
  h1: { fontSize: 28, fontWeight: '800', color: '#0F172A', lineHeight: 34 },
  h2: { fontSize: 18, fontWeight: '700', color: '#0F172A', marginTop: 16 },
  p: { fontSize: 16, lineHeight: 23, color: '#334155' },
  small: { fontSize: 13, lineHeight: 18, color: '#64748B' },
  steps: { gap: 10, backgroundColor: '#fff', borderRadius: 14, padding: 16 },
  step: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  stepText: { fontSize: 15, color: '#0F172A', flex: 1 },
  primary: { backgroundColor: '#111827', minHeight: 52, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  primaryText: { color: '#fff', fontSize: 16, fontWeight: '700' },
  secondary: { borderWidth: 1.5, borderColor: '#111827', minHeight: 50, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  secondaryText: { color: '#111827', fontSize: 16, fontWeight: '700' },
  persona: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: '#fff', borderRadius: 14, padding: 14, minHeight: 64 },
  avatar: { width: 40, height: 40, borderRadius: 20, backgroundColor: '#E2E8F0', alignItems: 'center', justifyContent: 'center' },
  avatarText: { fontSize: 18, fontWeight: '700', color: '#0F172A' },
  personaName: { fontSize: 16, fontWeight: '700', color: '#0F172A' },
  disclaimer: { flexDirection: 'row', gap: 10, backgroundColor: '#FFFBEB', borderRadius: 12, padding: 14, marginTop: 10 },
  disclaimerText: { flex: 1, fontSize: 13, lineHeight: 19, color: '#78350F' },
});
