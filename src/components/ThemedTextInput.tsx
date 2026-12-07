import { ComponentProps } from 'react';
import { Platform, TextInput } from 'react-native';
import { useTheme } from '@/theme/ThemeContext';

/**
 * TextInput in the accent color instead of the system blue: the cursor, the selected text
 * and the drop-shaped handles for moving a selection. Use it instead of TextInput everywhere.
 */
export function ThemedTextInput(props: ComponentProps<typeof TextInput>) {
  const t = useTheme();
  return (
    <TextInput
      placeholderTextColor={t.muted}
      // iOS fades the selection itself; Android paints it as given, so it gets a see-through version,
      // otherwise the selected text would disappear under a solid block
      selectionColor={Platform.OS === 'android' ? `${t.accent}59` : t.accent}
      cursorColor={t.accent}
      selectionHandleColor={t.accent}
      {...props}
    />
  );
}
