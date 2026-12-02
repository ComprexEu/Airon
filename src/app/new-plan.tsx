import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, Pressable, ScrollView, View } from 'react-native';
import { AppText } from '@/components/AppText';
import { Button } from '@/components/Button';
import { Input } from '@/components/Input';
import { showError } from '@/lib/errors';
import { toast } from '@/lib/feedback';
import { supabase } from '@/lib/supabase';
import { useTheme } from '@/theme/ThemeContext';

type ScheduleType = 'rotation' | 'weekly';

const SCHEDULE_TYPES: { key: ScheduleType; icon: 'repeat-outline' | 'calendar-outline'; title: string; text: string }[] = [
  { key: 'rotation', icon: 'repeat-outline', title: 'Rotation',
    text: 'Days repeat in order (e.g. Upper, Lower, Rest), no matter the weekday.' },
  { key: 'weekly', icon: 'calendar-outline', title: 'Weekly',
    text: 'Each workout has a fixed weekday (e.g. Monday – Push).' },
];

/** The plan is saved only on "Create plan", so backing out leaves no empty plan behind. */
export default function NewPlanScreen() {
  const t = useTheme();
  const [name, setName] = useState('');
  const [scheduleType, setScheduleType] = useState<ScheduleType>('rotation');
  const [isCreating, setIsCreating] = useState(false);
  const hasName = name.trim() !== '';

  async function createPlan() {
    if (!hasName) return toast('info', 'Name your plan', 'For example "Upper / Lower" or "Push Pull Legs".');
    setIsCreating(true);
    const { data, error } = await supabase
      .from('plans')
      .insert({ name: name.trim(), schedule_type: scheduleType })
      .select('id')
      .single();
    setIsCreating(false);
    if (error) return showError(error, 'Could not create the plan');
    router.replace(`/plan/${data.id}`); // replace: "back" from the editor goes to the plan list, not to this form
  }

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: t.bg }} behavior="padding">
      <ScrollView contentContainerStyle={{ padding: 20, gap: 20 }} keyboardShouldPersistTaps="handled">
        <Input label="Plan name" value={name} onChangeText={setName} placeholder="e.g. Upper / Lower"
          autoFocus maxLength={60} returnKeyType="done" onSubmitEditing={createPlan} />

        <View style={{ gap: 10 }}>
          <AppText variant="small" muted>Type</AppText>
          {SCHEDULE_TYPES.map((option) => (
            <ScheduleTypeOption key={option.key} icon={option.icon} title={option.title} text={option.text}
              isSelected={scheduleType === option.key} onSelect={() => setScheduleType(option.key)} />
          ))}
          <AppText variant="small" muted>You can change the type later in the editor.</AppText>
        </View>

        <View style={{ flexDirection: 'row', gap: 10 }}>
          <View style={{ flex: 1 }}>
            <Button title="Cancel" variant="outline" onPress={() => router.back()} />
          </View>
          <View style={{ flex: 1 }}>
            <Button title="Create plan" onPress={createPlan} loading={isCreating} disabled={!hasName} />
          </View>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

function ScheduleTypeOption({ icon, title, text, isSelected, onSelect }: {
  icon: 'repeat-outline' | 'calendar-outline';
  title: string;
  text: string;
  isSelected: boolean;
  onSelect: () => void;
}) {
  const t = useTheme();
  return (
    <Pressable onPress={onSelect} accessibilityRole="radio" accessibilityState={{ selected: isSelected }}
      style={{ flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14, borderRadius: 16,
        borderWidth: 1.5, borderColor: isSelected ? t.accent : t.line, backgroundColor: t.surface }}>
      <View style={{ width: 40, height: 40, borderRadius: 12, alignItems: 'center', justifyContent: 'center',
        backgroundColor: isSelected ? t.accent : t.bg }}>
        <Ionicons name={icon} size={20} color={isSelected ? t.onAccent : t.muted} />
      </View>
      <View style={{ flex: 1, gap: 2 }}>
        <AppText style={{ fontFamily: 'Inter_600SemiBold' }}>{title}</AppText>
        <AppText variant="small" muted>{text}</AppText>
      </View>
      <Ionicons name={isSelected ? 'radio-button-on' : 'radio-button-off'} size={20}
        color={isSelected ? t.accent : t.muted} />
    </Pressable>
  );
}
