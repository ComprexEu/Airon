import { Redirect, Tabs } from 'expo-router';
import { View } from 'react-native';
import { OfflineBanner } from '@/components/OfflineBanner';
import { tabIcon } from '@/components/TabIcon';
import { useAuth } from '@/context/AuthContext';
import { useTheme } from '@/theme/ThemeContext';

export default function TabsLayout() {
  const t = useTheme();
  const { session, loading } = useAuth();

  if (loading) return null; // still checking the session
  if (!session) return <Redirect href="/login" />; // no session -> sign in

  return (
    <View style={{ flex: 1, backgroundColor: t.bg }}>
      <OfflineBanner />
      <Tabs
      screenOptions={{
        headerShown: false,
        tabBarHideOnKeyboard: true, // the tab bar would sit between the keyboard and the chat input
        sceneStyle: { backgroundColor: t.bg },
        tabBarStyle: { backgroundColor: t.surface, borderTopColor: t.line },
        tabBarActiveTintColor: t.accent,
        tabBarInactiveTintColor: t.muted,
        tabBarLabelStyle: { fontFamily: 'Inter_600SemiBold' },
      }}
    >
      <Tabs.Screen name="plans" options={{ title: 'Plans', tabBarIcon: tabIcon('clipboard-outline') }} />
      <Tabs.Screen name="progress" options={{ title: 'Progress', tabBarIcon: tabIcon('trending-up-outline') }} />
      <Tabs.Screen name="index" options={{ title: 'Today', tabBarIcon: tabIcon('barbell-outline') }} />
      <Tabs.Screen name="agent" options={{ title: 'Agent', tabBarIcon: tabIcon('sparkles-outline') }} />
      <Tabs.Screen name="account" options={{ title: 'Account', tabBarIcon: tabIcon('person-circle-outline') }} />
      </Tabs>
    </View>
  );
}
