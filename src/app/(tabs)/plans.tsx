import { Ionicons } from '@expo/vector-icons';
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { FlatList, Pressable, View } from 'react-native';
import { AppText } from '@/components/AppText';
import { Card } from '@/components/Card';
import { Screen } from '@/components/Screen';
import { SearchBox } from '@/components/SearchBox';
import { useAuth } from '@/context/AuthContext';
import { showError } from '@/lib/errors';
import { toast } from '@/lib/feedback';
import { supabase } from '@/lib/supabase';
import { useTheme } from '@/theme/ThemeContext';

type PlanListItem = {
  id: string;
  name: string;
  schedule_type: string;
  plan_days: { count: number }[];
};

export default function PlansScreen() {
  const { session } = useAuth();
  const userId = session?.user.id;
  const [plans, setPlans] = useState<PlanListItem[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [isStartingPlan, setIsStartingPlan] = useState(false);

  const load = useCallback(async () => {
    if (!userId) return;
    setLoading(true);
    const [plansRes, activeRes] = await Promise.all([
      supabase
        .from('plans')
        .select('id, name, schedule_type, plan_days(count)')
        .eq('owner_id', userId) // RLS also lets public plans through, here we want only mine
        .eq('is_draft', false)
        .order('created_at', { ascending: false }),
      supabase.from('user_active_plans').select('plan_id').maybeSingle(),
    ]);
    setLoading(false);
    if (plansRes.error) return showError(plansRes.error, 'Could not load plans');
    setPlans(plansRes.data);
    setActiveId(activeRes.data?.plan_id ?? null);
  }, [userId]);

  // Reload every time the screen comes back into focus (e.g. after editing a plan)
  useFocusEffect(useCallback(() => { load(); }, [load]));

  // The editor saves every change right away, so it needs a real plan row: a draft
  // (is_draft = true) that becomes a plan on "Create plan". An unfinished draft is reopened,
  // so there is never more than one per user.
  async function startNewPlan() {
    if (!userId || isStartingPlan) return;
    setIsStartingPlan(true);
    const draftId = (await findDraftId(userId)) ?? (await createDraft());
    setIsStartingPlan(false);
    if (draftId) router.push(`/plan/${draftId}`);
  }

  async function findDraftId(ownerId: string): Promise<string | null> {
    const { data } = await supabase.from('plans').select('id')
      .eq('owner_id', ownerId).eq('is_draft', true).limit(1).maybeSingle();
    if (data) toast('info', 'Continuing your unfinished plan');
    return data?.id ?? null;
  }

  async function createDraft(): Promise<string | null> {
    const { data, error } = await supabase.from('plans')
      .insert({ name: '', schedule_type: 'rotation', is_draft: true })
      .select('id')
      .single();
    if (error) {
      showError(error, 'Could not start a new plan');
      return null;
    }
    await supabase.from('plan_days').insert({ plan_id: data.id, position: 0, name: 'Day 1', is_rest: false });
    return data.id;
  }

  const visiblePlans = sortActiveFirst(filterByName(plans, query), activeId);

  return (
    <Screen scroll={false} title="Plans">
      <FlatList
        data={visiblePlans}
        keyExtractor={(p) => p.id}
        contentContainerStyle={{ padding: 20, paddingTop: 8, gap: 10 }}
        keyboardShouldPersistTaps="handled"
        refreshing={loading}
        onRefresh={load}
        ListHeaderComponent={
          <View style={{ gap: 16, marginBottom: 6 }}>
            <View style={{ flexDirection: 'row', gap: 10 }}>
              <ActionTile icon="add" title="New plan" subtitle="Build your own" isPrimary
                onPress={startNewPlan} />
              <ActionTile icon="compass-outline" title="Explore" subtitle="Ready-made plans"
                onPress={() => router.push('/explore')} />
            </View>

            {plans.length > 0 && (
              <>
                <SearchBox value={query} onChangeText={setQuery} placeholder="Search your plans" />
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', marginTop: 4 }}>
                  <AppText variant="heading">Your plans</AppText>
                  <AppText variant="small" muted>{countLabel(plans.length, 'plan')}</AppText>
                </View>
              </>
            )}
          </View>
        }
        ListEmptyComponent={
          loading ? undefined : (
            <AppText muted>
              {plans.length === 0
                ? 'You have no plans yet. Build your own or copy a ready-made one.'
                : `No plan matches "${query.trim()}".`}
            </AppText>
          )
        }
        renderItem={({ item }) => <PlanRow plan={item} isActive={item.id === activeId} />}
      />
    </Screen>
  );
}

function filterByName(plans: PlanListItem[], query: string): PlanListItem[] {
  const needle = query.trim().toLowerCase();
  return needle ? plans.filter((p) => p.name.toLowerCase().includes(needle)) : plans;
}

function sortActiveFirst(plans: PlanListItem[], activeId: string | null): PlanListItem[] {
  const isActive = (p: PlanListItem) => Number(p.id === activeId);
  return [...plans].sort((a, b) => isActive(b) - isActive(a));
}

/** "1 day", "4 days" */
function countLabel(count: number, noun: string): string {
  return `${count} ${count === 1 ? noun : `${noun}s`}`;
}

function PlanRow({ plan, isActive }: { plan: PlanListItem; isActive: boolean }) {
  const t = useTheme();
  const isRotation = plan.schedule_type === 'rotation';
  const details = [
    isActive ? 'Active' : null,
    isRotation ? 'Rotation' : 'Weekly',
    countLabel(plan.plan_days[0]?.count ?? 0, 'day'),
  ].filter(Boolean).join(' · ');

  return (
    <Pressable onPress={() => router.push(`/plan/${plan.id}`)} accessibilityRole="button">
      {({ pressed }) => (
        <Card style={{ flexDirection: 'row', alignItems: 'center', gap: 12, opacity: pressed ? 0.7 : 1 }}>
          <View style={{ width: 40, height: 40, borderRadius: 12, backgroundColor: isActive ? t.accent : t.bg,
            alignItems: 'center', justifyContent: 'center' }}>
            <Ionicons name={isRotation ? 'repeat-outline' : 'calendar-outline'} size={20}
              color={isActive ? t.onAccent : t.muted} />
          </View>
          <View style={{ flex: 1, gap: 3 }}>
            <AppText numberOfLines={1} style={{ fontFamily: 'Inter_600SemiBold', fontSize: 16 }}>{plan.name}</AppText>
            <AppText variant="small" muted>{details}</AppText>
          </View>
          <Ionicons name="chevron-forward" size={18} color={t.muted} />
        </Card>
      )}
    </Pressable>
  );
}

function ActionTile({ icon, title, subtitle, onPress, isPrimary = false }: {
  icon: React.ComponentProps<typeof Ionicons>['name'];
  title: string;
  subtitle: string;
  onPress: () => void;
  isPrimary?: boolean;
}) {
  const t = useTheme();
  // Only the small icon square carries the accent, like the active plan in the list below
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={title}
      style={({ pressed }) => ({ flex: 1, padding: 14, gap: 14, borderRadius: 16,
        backgroundColor: t.surface, opacity: pressed ? 0.7 : 1 })}>
      <View style={{ width: 40, height: 40, borderRadius: 12, alignItems: 'center', justifyContent: 'center',
        backgroundColor: isPrimary ? t.accent : t.bg }}>
        <Ionicons name={icon} size={20} color={isPrimary ? t.onAccent : t.text} />
      </View>
      <View style={{ gap: 2 }}>
        <AppText style={{ fontFamily: 'Inter_600SemiBold' }}>{title}</AppText>
        <AppText variant="small" muted>{subtitle}</AppText>
      </View>
    </Pressable>
  );
}
