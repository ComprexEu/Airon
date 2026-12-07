import Constants from 'expo-constants';
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { AppText } from '@/components/AppText';
import { Card } from '@/components/Card';
import { Screen } from '@/components/Screen';
import { SettingsGroup, SettingsRow } from '@/components/SettingsList';
import { useAuth } from '@/context/AuthContext';
import { showError } from '@/lib/errors';
import { confirm } from '@/lib/feedback';
import { supabase } from '@/lib/supabase';
import { weekStreak } from '@/logic/stats';
import { ACCENTS, AccentKey, ThemeMode } from '@/theme/colors';
import { useTheme, useThemeSettings } from '@/theme/ThemeContext';

const MODES: { key: ThemeMode; label: string }[] = [
  { key: 'light', label: 'Light' },
  { key: 'dark', label: 'Dark' },
  { key: 'system', label: 'System' },
];

type Stats = { workouts: number; sets: number; weekStreak: number };

/** "Demo User" -> "DU"; no name -> first letter of the e-mail. */
function initials(name: string | null, email: string | undefined): string {
  const words = (name ?? '').trim().split(/\s+/).filter(Boolean);
  if (words.length > 0) return words.slice(0, 2).map((w) => w[0]).join('').toUpperCase();
  return (email?.[0] ?? '?').toUpperCase();
}

export default function AccountScreen() {
  const { session } = useAuth();
  const userId = session?.user.id;
  const [displayName, setDisplayName] = useState<string | null>(null);
  const [stats, setStats] = useState<Stats | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  useFocusEffect(useCallback(() => {
    if (!userId) return;
    async function loadProfileAndStats(id: string) {
      // A workout is a session with at least one set: "Rested – next" also saves a session, but a rest day is not a workout
      const [profile, workouts, sets] = await Promise.all([
        supabase.from('profiles').select('display_name').eq('id', id).single(),
        supabase.from('workout_sessions')
          .select('started_at, workout_sets!inner(id)', { count: 'exact' })
          .order('started_at', { ascending: false })
          .limit(1, { referencedTable: 'workout_sets' }) // one set id per session is enough to know it had sets
          .limit(500), // the newest 500 workouts are plenty for the streak
        supabase.from('workout_sets').select('*', { count: 'exact', head: true }),
      ]);
      if (profile.error) return showError(profile.error, 'Could not load your profile');
      setDisplayName(profile.data.display_name);
      setStats({
        workouts: workouts.count ?? 0,
        sets: sets.count ?? 0,
        weekStreak: weekStreak((workouts.data ?? []).map((w) => w.started_at)),
      });
    }
    loadProfileAndStats(userId);
  }, [userId]));

  async function confirmDeleteAccount() {
    const isConfirmed = await confirm({ title: 'Delete account?', isDestructive: true, confirmText: 'Delete',
      message: 'Your account and all your data will be deleted. This cannot be undone.' });
    if (isConfirmed) deleteAccount();
  }

  async function deleteAccount() {
    setIsDeleting(true);
    const { error } = await supabase.rpc('delete_my_account');
    if (error) {
      setIsDeleting(false);
      return showError(error, 'Could not delete the account');
    }
    await supabase.auth.signOut(); // the tabs layout then redirects to the login screen
  }

  return (
    <Screen title="Account">
      <ProfileCard name={displayName} email={session?.user.email} onPress={() => router.push('/edit-profile')} />
      {stats && <StatsCard stats={stats} />}
      <AppearanceCard />

      <SettingsGroup>
        <SettingsRow icon="person-outline" label="Edit profile" hasChevron onPress={() => router.push('/edit-profile')} />
        <SettingsRow icon="log-out-outline" label="Sign out" onPress={() => supabase.auth.signOut()} />
        <SettingsRow icon="trash-outline" label="Delete account" isDestructive isBusy={isDeleting}
          onPress={confirmDeleteAccount} />
      </SettingsGroup>

      <AppText variant="small" muted style={{ textAlign: 'center' }}>
        Airon {Constants.expoConfig?.version ?? ''}
      </AppText>
    </Screen>
  );
}

function ProfileCard({ name, email, onPress }: { name: string | null; email?: string; onPress: () => void }) {
  const t = useTheme();
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel="Edit profile">
      {({ pressed }) => (
        <Card style={{ flexDirection: 'row', alignItems: 'center', gap: 14, opacity: pressed ? 0.7 : 1 }}>
          <View style={{ width: 56, height: 56, borderRadius: 28, backgroundColor: t.accent,
            alignItems: 'center', justifyContent: 'center' }}>
            <Text style={{ fontFamily: 'Inter_700Bold', fontSize: 18, color: t.onAccent }}>{initials(name, email)}</Text>
          </View>
          <View style={{ flex: 1, gap: 4 }}>
            {name ? (
              <Text numberOfLines={1} style={{ fontFamily: 'Inter_600SemiBold', fontSize: 17, color: t.text }}>{name}</Text>
            ) : null}
            <Text numberOfLines={1} style={{ fontFamily: 'Inter_400Regular', fontSize: 13, color: t.muted }}>{email}</Text>
          </View>
        </Card>
      )}
    </Pressable>
  );
}

function StatsCard({ stats }: { stats: Stats }) {
  const t = useTheme();
  const items = [
    { value: String(stats.workouts), label: 'Workouts' },
    { value: String(stats.sets), label: 'Sets' },
    { value: `${stats.weekStreak} ${stats.weekStreak === 1 ? 'week' : 'weeks'}`, label: 'Streak' },
  ];
  return (
    // gap 0: Card's default gap would sit before each divider and push the columns off-center
    <Card style={{ flexDirection: 'row', paddingVertical: 14, paddingHorizontal: 0, gap: 0 }}>
      {items.map((item, i) => (
        <View key={item.label} style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: 2,
          paddingHorizontal: 6, borderLeftWidth: i > 0 ? 1 : 0, borderLeftColor: t.line }}>
          <Text numberOfLines={1}
            style={{ fontFamily: 'Inter_700Bold', fontSize: 17, lineHeight: 24, color: t.text, textAlign: 'center' }}>
            {item.value}
          </Text>
          <AppText variant="small" muted numberOfLines={1} style={{ textAlign: 'center' }}>{item.label}</AppText>
        </View>
      ))}
    </Card>
  );
}

function AppearanceCard() {
  const t = useTheme();
  const { settings, isLight, setMode, setAccent } = useThemeSettings();
  return (
    <Card style={{ gap: 16 }}>
      <View style={{ flexDirection: 'row', height: 44, borderRadius: 12, backgroundColor: t.bg, padding: 4 }}>
        {MODES.map((mode) => {
          const isSelected = settings.mode === mode.key;
          return (
            <Pressable key={mode.key} onPress={() => setMode(mode.key)} accessibilityRole="button"
              accessibilityState={{ selected: isSelected }}
              style={{ flex: 1, borderRadius: 9, alignItems: 'center', justifyContent: 'center',
                backgroundColor: isSelected ? t.text : 'transparent' }}>
              <Text style={{ fontSize: 14, color: isSelected ? t.bg : t.muted,
                fontFamily: isSelected ? 'Inter_600SemiBold' : 'Inter_400Regular' }}>
                {mode.label}
              </Text>
            </Pressable>
          );
        })}
      </View>

      <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
        {(Object.keys(ACCENTS) as AccentKey[]).map((key) => {
          const isSelected = settings.accent === key;
          return (
            <Pressable key={key} onPress={() => setAccent(key)} accessibilityRole="button"
              accessibilityLabel={`Accent ${ACCENTS[key].name}`} accessibilityState={{ selected: isSelected }}
              style={{ width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center',
                borderWidth: 2, borderColor: isSelected ? t.text : 'transparent' }}>
              <View style={{ width: 36, height: 36, borderRadius: 18,
                backgroundColor: ACCENTS[key][isLight ? 'light' : 'dark'].accent }} />
            </Pressable>
          );
        })}
      </View>
    </Card>
  );
}
