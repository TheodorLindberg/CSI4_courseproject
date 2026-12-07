import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { notify } from '@/lib/notify';
import { Course, LANGUAGE_LABEL, ORIENTATION_LABEL, mainSkill, skillColor, skillLabel } from '@/lib/courses';
import { useStore } from '@/lib/store';

export function CourseCard({ course }: { course: Course }) {
  const { isSelected, toggle } = useStore();
  const selected = isSelected(course.id);
  const skill = mainSkill(course);
  const color = skillColor(skill);

  const onToggle = () => {
    const res = toggle(course);
    if (!res.ok) notify("Can't add course", res.reason);
  };

  return (
    <View style={styles.card}>
      <Pressable
        onPress={() => router.push(`/course/${course.id}`)}
        accessibilityRole="link"
        accessibilityLabel={`${course.title}, ${course.credits} credits, ${course.degreeLevel}`}
        style={({ pressed }) => [styles.main, pressed && { opacity: 0.85 }]}
      >
        <View style={[styles.stripe, { backgroundColor: color }]} />
        <View style={styles.body}>
          <View style={styles.row}>
            <Text style={[styles.code, { color }]}>
              {course.degreeLevel} · {skillLabel(skill)}
            </Text>
            <Text style={styles.credits}>{course.credits} CFU</Text>
          </View>
          <Text style={styles.title}>{course.title}</Text>
          <Text style={styles.meta}>
            {course.semester} · Year {course.programmeYear}
          </Text>
          <View style={styles.chips}>
            <Chip
              icon="language-outline"
              text={LANGUAGE_LABEL[course.teachingLanguage] ?? course.teachingLanguage}
              highlight={course.teachingLanguage === 'en'}
            />
            {course.practicalOrientation && <Chip icon="construct-outline" text={ORIENTATION_LABEL[course.practicalOrientation]} />}
            {course.hours.total != null && <Chip icon="time-outline" text={`${course.hours.total} h`} />}
          </View>
        </View>
      </Pressable>
        <Pressable
          onPress={onToggle}
          hitSlop={10}
          accessibilityRole="button"
          accessibilityLabel={selected ? `Remove ${course.title}` : `Add ${course.title}`}
          style={[styles.addBtn, selected && styles.addBtnOn]}
        >
          <Ionicons name={selected ? 'checkmark' : 'add'} size={22} color={selected ? '#fff' : '#111827'} />
        </Pressable>
    </View>
  );
}

function Chip({ icon, text, highlight }: { icon: keyof typeof Ionicons.glyphMap; text: string; highlight?: boolean }) {
  return (
    <View style={[styles.chip, highlight && styles.chipHi]}>
      <Ionicons name={icon} size={11} color={highlight ? '#1D4ED8' : '#475569'} />
      <Text style={[styles.chipText, highlight && { color: '#1D4ED8' }]}>{text}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    borderRadius: 14,
    marginHorizontal: 16,
    marginBottom: 12,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOpacity: 0.06,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
    elevation: 2,
  },
  main: { flex: 1, flexDirection: 'row', alignItems: 'center' },
  stripe: { width: 5, alignSelf: 'stretch' },
  body: { flex: 1, padding: 14, gap: 4 },
  row: { flexDirection: 'row', justifyContent: 'space-between', gap: 8 },
  code: { fontSize: 11, fontWeight: '700', letterSpacing: 0.3, flexShrink: 1 },
  credits: { fontSize: 12, color: '#475569', fontWeight: '700' },
  title: { fontSize: 16, fontWeight: '600', color: '#0F172A' },
  meta: { fontSize: 12, color: '#64748B' },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 4 },
  chip: { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: '#F1F5F9', borderRadius: 999, paddingHorizontal: 8, paddingVertical: 3 },
  chipHi: { backgroundColor: '#DBEAFE' },
  chipText: { fontSize: 11, color: '#475569', fontWeight: '500' },
  addBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    borderWidth: 1.5,
    borderColor: '#111827',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 14,
  },
  addBtnOn: { backgroundColor: '#111827' },
});
