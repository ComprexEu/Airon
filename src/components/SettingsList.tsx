import { Ionicons } from '@expo/vector-icons';
import { Children, Fragment } from 'react';
import { ActivityIndicator, Pressable, View } from 'react-native';
import { useTheme } from '@/theme/ThemeContext';
import { AppText } from './AppText';
import { Card } from './Card';

/** A card of rows with thin lines between them (Account, Agent settings). */
export function SettingsGroup({ children }: { children: React.ReactNode }) {
  const t = useTheme();
  const rows = Children.toArray(children);
  return (
    <Card style={{ padding: 0, gap: 0 }}>
      {rows.map((row, i) => (
        <Fragment key={i}>
          {i > 0 && <View style={{ height: 1, backgroundColor: t.line, marginLeft: 48 }} />}
          {row}
        </Fragment>
      ))}
    </Card>
  );
}

type SettingsRowProps = {
  icon: React.ComponentProps<typeof Ionicons>['name'];
  label: string;
  detail?: string;
  onPress: () => void;
  isDestructive?: boolean;
  isBusy?: boolean;
  hasChevron?: boolean;
};

export function SettingsRow({
  icon, label, detail, onPress, isDestructive = false, isBusy = false, hasChevron = false,
}: SettingsRowProps) {
  const t = useTheme();
  const color = isDestructive ? t.danger : t.text;
  return (
    <Pressable onPress={onPress} disabled={isBusy} accessibilityRole="button" accessibilityLabel={label}
      accessibilityState={{ busy: isBusy }}
      style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 12, padding: 16,
        opacity: pressed || isBusy ? 0.6 : 1 })}>
      <Ionicons name={icon} size={20} color={color} />
      <View style={{ flex: 1, gap: 2 }}>
        <AppText style={{ color, fontFamily: 'Inter_600SemiBold' }}>{label}</AppText>
        {detail ? <AppText variant="small" muted numberOfLines={1}>{detail}</AppText> : null}
      </View>
      {isBusy && <ActivityIndicator color={t.muted} />}
      {hasChevron && !isBusy && <Ionicons name="chevron-forward" size={18} color={t.muted} />}
    </Pressable>
  );
}
