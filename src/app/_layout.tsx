import { Inter_400Regular, Inter_600SemiBold, Inter_700Bold, useFonts } from '@expo-google-fonts/inter';
import { SplashScreen, Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { KeyboardProvider } from 'react-native-keyboard-controller';
import { FeedbackHost } from '@/components/FeedbackHost';
import { AuthProvider } from '@/context/AuthContext';
import { ThemeProvider, useIsLight, useTheme, useThemeSettings } from '@/theme/ThemeContext';

SplashScreen.preventAutoHideAsync(); // keep the splash screen until fonts are ready

export default function RootLayout() {
  return (
    <KeyboardProvider>
      <ThemeProvider>
        <AuthProvider>
          <RootNavigator />
        </AuthProvider>
      </ThemeProvider>
    </KeyboardProvider>
  );
}

function RootNavigator() {
  const t = useTheme();
  const isLight = useIsLight();
  const { ready: themeReady } = useThemeSettings();
  const [fontsLoaded] = useFonts({ Inter_400Regular, Inter_600SemiBold, Inter_700Bold });

  useEffect(() => {
    if (fontsLoaded && themeReady) SplashScreen.hideAsync();
  }, [fontsLoaded, themeReady]);

  if (!fontsLoaded || !themeReady) return null;

  return (
    <>
      <StatusBar style={isLight ? 'dark' : 'light'} />
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: t.bg }, // no white flash between screens in dark mode
          headerStyle: { backgroundColor: t.bg },
          headerTintColor: t.text,
          headerTitleStyle: { fontFamily: 'Inter_700Bold', fontSize: 19 },
          headerTitleAlign: 'center', // same as the tab headers (Android puts it on the left by default)
          headerShadowVisible: false,
        }}
      >
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="(auth)" />
        <Stack.Screen name="plan/[id]" options={{ headerShown: true, title: 'Edit plan' }} />
        <Stack.Screen name="explore" options={{ headerShown: true, title: 'Explore' }} />
        <Stack.Screen name="agent-settings" options={{ headerShown: true, title: 'Agent settings' }} />
        <Stack.Screen name="edit-profile" options={{ headerShown: true, title: 'Edit profile' }} />
        <Stack.Screen
          name="exercise-picker"
          options={{ headerShown: true, title: 'Choose exercise', presentation: 'modal' }}
        />
      </Stack>
      <FeedbackHost />
    </>
  );
}
