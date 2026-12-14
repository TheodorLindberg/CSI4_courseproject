import Ionicons from '@expo/vector-icons/Ionicons';
import Constants from 'expo-constants';
import { Tabs } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useStore } from '@/lib/store';

export default function TabLayout() {
  const { selected } = useStore();
  // Keep the tab headers below the status bar / Dynamic Island on iOS. Constants.statusBarHeight is a
  // native fallback in case the safe-area inset is reported as 0 (seen in Expo Go).
  const insets = useSafeAreaInsets();
  const top = Math.max(insets.top, Constants.statusBarHeight ?? 0);
  return (
    <Tabs screenOptions={{ tabBarActiveTintColor: '#111827', headerTitleStyle: { fontWeight: '700' }, headerStatusBarHeight: top }}>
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
