import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { StoreProvider } from '@/lib/store';

export default function RootLayout() {
  return (
    <StoreProvider>
      <StatusBar style="dark" />
      <Stack screenOptions={{ headerTintColor: '#111827', headerBackTitle: 'Back' }}>
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="questionnaire" options={{ title: 'Your goals' }} />
        <Stack.Screen name="results" options={{ title: 'Your playlist' }} />
        <Stack.Screen name="why-not" options={{ title: 'Why not these?' }} />
        <Stack.Screen name="course/[id]" options={{ title: 'Course details' }} />
      </Stack>
    </StoreProvider>
  );
}
