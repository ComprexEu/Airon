import { Ionicons } from '@expo/vector-icons';
import { Pressable, View } from 'react-native';
import { useTheme } from '@/theme/ThemeContext';
import { AppText } from './AppText';

export type ScheduleType = 'rotation' | 'weekly';

export const SCHEDULE_TYPES: { key: ScheduleType; icon: 'repeat-outline' | 'calendar-outline'; title: string; text: string }[] = [
  { key: 'rotation', icon: 'repeat-outline', title: 'Rotation',
    text: 'Days repeat in order (e.g. Upper, Lower, Rest), no matter the weekday.' },
  { key: 'weekly', icon: 'calendar-outline', title: 'Weekly',
    text: 'Each workout has a fixed weekday. Days without a workout are rest days.' },
];

export function ScheduleTypeOption({ icon, title, text, isSelected, onSelect }: {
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
