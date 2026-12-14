import Ionicons from '@expo/vector-icons/Ionicons';
import { useLocalSearchParams } from 'expo-router';
import { Linking, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { notify } from '@/lib/notify';
import { LANGUAGE_LABEL, ORIENTATION_LABEL, getCourse, mainSkill, skillColor, skillLabel, titleCase } from '@/lib/courses';
import { useStore } from '@/lib/store';

export default function CourseDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const course = getCourse(id);
  const { isSelected, toggle } = useStore();

  if (!course) return <Text style={{ padding: 24 }}>Course not found.</Text>;

  const selected = isSelected(course.id);
  const color = skillColor(mainSkill(course));
  const h = course.hours;
  const language =
    (LANGUAGE_LABEL[course.teachingLanguage] ?? course.teachingLanguage) +
    (course.teachingLanguage !== 'en' && course.examInEnglishPossible ? ' (exam possible in English)' : '');

  const onPress = () => {
    const res = toggle(course);
    if (!res.ok) notify("Can't add course", res.reason);
  };

  const hourRows: [string, number | null][] = [
    ['Lectures', h.lecture],
    ['Interactive', h.interactive],
    ['Lab', h.lab],
    ['Project / studio', h.project],
    ['Assessed', h.assessed],
  ];

  return (
    <View style={{ flex: 1, backgroundColor: '#F1F5F9' }}>
      <ScrollView contentContainerStyle={{ padding: 16, gap: 16 }}>
        <View style={[styles.hero, { backgroundColor: color }]}>
          <Text style={styles.heroCode}>
            {course.code} · {course.degreeLevel} · {course.courseType}
          </Text>
          <Text style={styles.heroTitle}>{course.title}</Text>
          <Text style={styles.heroSub}>{course.programme}</Text>
        </View>

        <Text style={styles.groupLabel}>Official facts</Text>
        <View style={styles.card}>
          <Info color={color} icon="calendar-outline" label="When" value={`${course.semester} · programme year ${course.programmeYear} · ${course.academicYear}`} />
          <Info color={color} icon="ribbon-outline" label="Credits" value={`${course.credits} CFU / ECTS`} />
          <Info color={color} icon="language-outline" label="Language" value={language} />
          <Info color={color} icon="people-outline" label="Lecturers" value={course.lecturers.map(titleCase).join(', ')} />
          {course.innovativeTeaching && <Info color={color} icon="bulb-outline" label="Innovative teaching" value={course.innovativeTeaching} />}
          <Info color={color} icon="clipboard-outline" label="Assessment" value={course.assessment ?? 'Not stated'} />
          <Info color={color} icon="git-branch-outline" label="Prerequisites" value={course.prerequisitesText ?? 'Not stated on the syllabus'} />
        </View>

        <View style={styles.card}>
          <Text style={styles.section}>Hours</Text>
          {hourRows
            .filter(([, v]) => v)
            .map(([label, v]) => (
              <View key={label} style={styles.hourRow}>
                <Text style={styles.hourLabel}>{label}</Text>
                <View style={styles.bar}>
                  <View style={[styles.barFill, { width: `${((v ?? 0) / (h.supervisedTotal || 1)) * 100}%`, backgroundColor: color }]} />
                </View>
                <Text style={styles.hourValue}>{v} h</Text>
              </View>
            ))}
          <Text style={styles.small}>
            {h.supervisedTotal != null
              ? `${h.supervisedTotal} h in class + ${h.selfStudy ?? 0} h self-study = ${h.total} h total`
              : `The hours split is not published yet. About ${h.total ?? '?'} h in total, estimated from the credits (1 CFU ≈ 25 h).`}
          </Text>
        </View>

        <View style={styles.card}>
          <Text style={styles.section}>About this course</Text>
          <Text style={styles.desc}>{course.shortDescription || 'No description or syllabus published for this year yet. Check the official course page.'}</Text>
          {course.learningOutcomes.length > 0 && (
            <>
              <Text style={[styles.section, { marginTop: 4 }]}>Learning outcomes</Text>
              {course.learningOutcomes.map((o, i) => (
                <Text key={i} style={styles.bullet}>
                  • {o}
                </Text>
              ))}
            </>
          )}
          {course.modules.length > 0 && (
            <>
              <Text style={[styles.section, { marginTop: 4 }]}>Modules</Text>
              {course.modules.map((m) => (
                <Text key={m} style={styles.bullet}>
                  • {m}
                </Text>
              ))}
            </>
          )}
        </View>

        <Text style={styles.groupLabel}>Team interpretation</Text>
        <View style={[styles.card, styles.interp]}>
          <Text style={styles.small}>These are our team&apos;s judgements, not official Polimi information.</Text>
          {Object.entries(course.skillWeights)
            .filter(([, w]) => w > 0)
            .sort((a, b) => b[1] - a[1])
            .map(([sid, w]) => (
              <View key={sid} style={styles.hourRow}>
                <Text style={[styles.hourLabel, { width: 150 }]}>{skillLabel(sid)}</Text>
                <View style={styles.dots}>
                  {[1, 2, 3].map((n) => (
                    <View key={n} style={[styles.dot, n <= w && { backgroundColor: skillColor(sid) }]} />
                  ))}
                </View>
              </View>
            ))}
          <Text style={styles.small}>
            Level {course.level}/3 ·{' '}
            {course.practicalOrientation && course.practicalShare != null
              ? `${ORIENTATION_LABEL[course.practicalOrientation]} (${Math.round(course.practicalShare * 100)}% practical)`
              : 'practical share unknown'}{' '}
            · {course.workloadClass} workload
          </Text>
          {course.notes && <Text style={styles.desc}>{course.notes}</Text>}
        </View>

        <Pressable style={styles.link} onPress={() => Linking.openURL(course.officialUrl)} accessibilityRole="link">
          <Ionicons name="open-outline" size={18} color="#111827" />
          <Text style={styles.linkText}>Open official course page</Text>
        </Pressable>
        {course.syllabusUrl && (
          <Pressable style={styles.link} onPress={() => Linking.openURL(course.syllabusUrl!)} accessibilityRole="link">
            <Ionicons name="document-text-outline" size={18} color="#111827" />
            <Text style={styles.linkText}>Open full syllabus</Text>
          </Pressable>
        )}
        <Text style={[styles.small, { textAlign: 'center' }]}>Source retrieved {course.retrievedOn}. Always check the official page.</Text>
      </ScrollView>

      <View style={styles.footer}>
        <Pressable
          onPress={onPress}
          accessibilityRole="button"
          style={[styles.button, selected ? styles.buttonRemove : { backgroundColor: '#111827' }]}
        >
          <Text style={[styles.buttonText, selected && { color: '#B91C1C' }]}>
            {selected ? 'Remove from my courses' : 'Add to my courses'}
          </Text>
        </Pressable>
      </View>
    </View>
  );
}

type InfoProps = { icon: keyof typeof Ionicons.glyphMap; label: string; value: string; color: string };

function Info({ icon, label, value, color }: InfoProps) {
  return (
    <View style={styles.info}>
      <Ionicons name={icon} size={20} color={color} style={{ marginTop: 2 }} />
      <View style={{ flex: 1 }}>
        <Text style={styles.infoLabel}>{label}</Text>
        <Text style={styles.infoValue}>{value}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  hero: { borderRadius: 16, padding: 20, gap: 6 },
  heroCode: { color: 'rgba(255,255,255,0.9)', fontWeight: '700', fontSize: 12 },
  heroTitle: { color: '#fff', fontWeight: '800', fontSize: 24 },
  heroSub: { color: '#fff', fontSize: 13, opacity: 0.9 },
  groupLabel: { fontSize: 12, fontWeight: '700', color: '#64748B', textTransform: 'uppercase', letterSpacing: 0.6, marginBottom: -8 },
  card: { backgroundColor: '#fff', borderRadius: 14, padding: 16, gap: 12 },
  interp: { backgroundColor: '#FFFBEB', borderWidth: 1, borderColor: '#FDE68A' },
  info: { flexDirection: 'row', alignItems: 'flex-start', gap: 12 },
  infoLabel: { fontSize: 12, color: '#64748B' },
  infoValue: { fontSize: 15, color: '#0F172A', fontWeight: '500' },
  section: { fontSize: 16, fontWeight: '700', color: '#0F172A' },
  desc: { fontSize: 15, lineHeight: 22, color: '#334155' },
  bullet: { fontSize: 14, lineHeight: 20, color: '#334155' },
  small: { fontSize: 12, color: '#64748B' },
  hourRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  hourLabel: { width: 110, fontSize: 13, color: '#334155' },
  hourValue: { width: 44, fontSize: 13, color: '#334155', textAlign: 'right' },
  bar: { flex: 1, height: 8, backgroundColor: '#E2E8F0', borderRadius: 4, overflow: 'hidden' },
  barFill: { height: '100%', borderRadius: 4 },
  dots: { flexDirection: 'row', gap: 6 },
  dot: { width: 14, height: 14, borderRadius: 7, backgroundColor: '#E5E7EB' },
  link: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    minHeight: 48,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: '#111827',
    backgroundColor: '#fff',
  },
  linkText: { fontSize: 15, fontWeight: '600', color: '#111827' },
  footer: { padding: 16, paddingBottom: 32, backgroundColor: '#fff', borderTopWidth: 1, borderTopColor: '#E2E8F0' },
  button: { borderRadius: 12, minHeight: 50, alignItems: 'center', justifyContent: 'center' },
  buttonRemove: { backgroundColor: '#FEE2E2' },
  buttonText: { color: '#fff', fontWeight: '700', fontSize: 16 },
});
