import { Ionicons } from '@expo/vector-icons';
import { Pressable, View } from 'react-native';
import { ThemedTextInput } from './ThemedTextInput';
import { useTheme } from '@/theme/ThemeContext';

type Props = { value: string; onChangeText: (text: string) => void; placeholder: string };

/** Search field used on the Plans and Progress screens, so both look the same. */
export function SearchBox({ value, onChangeText, placeholder }: Props) {
  const t = useTheme();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, height: 44, paddingHorizontal: 12,
      borderRadius: 12, borderWidth: 1, borderColor: t.line, backgroundColor: t.surface }}>
      <Ionicons name="search" size={16} color={t.muted} />
      <ThemedTextInput value={value} onChangeText={onChangeText} placeholder={placeholder}
        placeholderTextColor={t.muted} autoCorrect={false} accessibilityLabel={placeholder}
        style={{ flex: 1, color: t.text, fontFamily: 'Inter_400Regular', fontSize: 15 }} />
      {value !== '' && (
        <Pressable onPress={() => onChangeText('')} hitSlop={10} accessibilityRole="button" accessibilityLabel="Clear search">
          <Ionicons name="close-circle" size={16} color={t.muted} />
        </Pressable>
      )}
    </View>
  );
}
