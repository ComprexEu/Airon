import { StyleSheet, Text, View } from 'react-native';
import { KeyboardAwareScrollView } from 'react-native-keyboard-controller';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTheme } from '@/theme/ThemeContext';

type Props = {
  children: React.ReactNode;
  scroll?: boolean;
  /** Centered title in a header that stays on top – the same on every tab. */
  title?: string;
  /** Small line under the title, e.g. the plan name. */
  subtitle?: string;
  /** Optional button on the right of the header (an icon). */
  right?: React.ReactNode;
  /** Content in the middle of the screen (sign-in / sign-up). Still scrolls when it does not fit. */
  centered?: boolean;
};

export function Screen({ children, scroll = true, title, subtitle, right, centered }: Props) {
  const t = useTheme();
  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: t.bg }]} edges={['top']}>
      {title !== undefined && (
        <View style={styles.header}>
          <View style={styles.side} />
          <View style={styles.center}>
            <Text numberOfLines={1} accessibilityRole="header"
              style={{ fontFamily: 'Inter_700Bold', fontSize: 20, color: t.text }}>
              {title}
            </Text>
            {subtitle ? (
              <Text numberOfLines={1} style={{ fontFamily: 'Inter_400Regular', fontSize: 12, color: t.muted }}>
                {subtitle}
              </Text>
            ) : null}
          </View>
          <View style={[styles.side, { alignItems: 'flex-end' }]}>{right}</View>
        </View>
      )}
      {scroll ? (
        // Scrolls the focused field above the keyboard (reps, weights, plan fields)
        <KeyboardAwareScrollView contentContainerStyle={[styles.content, centered && styles.centered]} keyboardShouldPersistTaps="handled"
          bottomOffset={24}>
          {children}
        </KeyboardAwareScrollView>
      ) : (
        children
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  header: { height: 56, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16 },
  side: { width: 44, justifyContent: 'center' },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 1 },
  content: { padding: 20, paddingTop: 8, gap: 16 },
  centered: { flexGrow: 1, justifyContent: 'center', paddingBottom: 48 }, // a bit above the middle looks centered
});
