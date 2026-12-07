import Ionicons from '@expo/vector-icons/Ionicons';
import { Tabs } from 'expo-router';
import { useStore } from '@/lib/store';

export default function TabLayout() {
  const { selected } = useStore();
  return (
    <Tabs screenOptions={{ tabBarActiveTintColor: '#111827', headerTitleStyle: { fontWeight: '700' } }}>
      <Tabs.Screen
        name="index"
        options={{
          title: 'Fashion Pathfinder',
          tabBarLabel: 'Recommend',
          tabBarIcon: ({ color, size }) => <Ionicons name="sparkles-outline" color={color as string} size={size} />,
        }}
      />
      <Tabs.Screen
        name="catalogue"
        options={{
          title: 'Catalogue',
          tabBarLabel: 'Catalogue',
          tabBarIcon: ({ color, size }) => <Ionicons name="library-outline" color={color as string} size={size} />,
        }}
      />
      <Tabs.Screen
        name="schedule"
        options={{
          title: 'My plan',
          tabBarLabel: 'My plan',
          tabBarBadge: selected.length > 0 ? selected.length : undefined,
          tabBarBadgeStyle: { backgroundColor: '#111827' },
          tabBarIcon: ({ color, size }) => <Ionicons name="bookmark-outline" color={color as string} size={size} />,
        }}
      />
    </Tabs>
  );
}
