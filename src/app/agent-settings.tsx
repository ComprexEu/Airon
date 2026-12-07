import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { KeyboardAvoidingView, Pressable, ScrollView, View } from 'react-native';
import { ThemedTextInput } from '@/components/ThemedTextInput';
import { AppText } from '@/components/AppText';
import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { SettingsGroup, SettingsRow } from '@/components/SettingsList';
import { useAuth } from '@/context/AuthContext';
import { showError } from '@/lib/errors';
import { confirm, toast } from '@/lib/feedback';
import { supabase } from '@/lib/supabase';
import { useTheme } from '@/theme/ThemeContext';

/** The same limit as the check constraint on profiles.agent_instructions. */
const MAX_INSTRUCTIONS_LENGTH = 1000;

const SUGGESTED_LINES = [
  'My goal is to build muscle.',
  'My goal is to get stronger in squat, bench press and deadlift.',
  'I can train 3 days a week, about 60 minutes.',
  'I train at home with dumbbells and a pull-up bar.',
  'I am a beginner.',
  'Avoid exercises that load the lower back.',
  'Always answer in Polish.',
  'Keep answers very short.',
];

function appendLine(text: string, line: string): string {
  const joined = text.trim() ? `${text.trim()}\n${line}` : line;
  return joined.slice(0, MAX_INSTRUCTIONS_LENGTH);
}

export default function AgentSettingsScreen() {
  const t = useTheme();
  const { session } = useAuth();
  const userId = session?.user.id;
  const [instructions, setInstructions] = useState('');
  const [savedInstructions, setSavedInstructions] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [isClearing, setIsClearing] = useState(false);
  const hasChanges = instructions.trim() !== savedInstructions;

  useEffect(() => {
    if (!userId) return;
    async function loadInstructions(id: string) {
      const { data, error } = await supabase.from('profiles').select('agent_instructions').eq('id', id).single();
      setIsLoading(false);
      if (error) return showError(error, 'Could not load the instructions');
      setInstructions(data.agent_instructions);
      setSavedInstructions(data.agent_instructions);
    }
    loadInstructions(userId);
  }, [userId]);

  async function saveInstructions() {
    if (!userId) return;
    setIsSaving(true);
    const value = instructions.trim();
    const { error } = await supabase.from('profiles').update({ agent_instructions: value }).eq('id', userId);
    setIsSaving(false);
    if (error) return showError(error, 'Could not save the instructions');
    setSavedInstructions(value);
    toast('success', 'Instructions saved', 'The agent will use them from the next message.');
    router.back();
  }

  async function confirmClearChat() {
    const isConfirmed = await confirm({ title: 'Clear the chat?', isDestructive: true, confirmText: 'Clear',
      message: 'All messages with the agent will be deleted. Your instructions stay.' });
    if (isConfirmed) clearChat();
  }

  async function clearChat() {
    if (!userId) return;
    setIsClearing(true);
    const { error } = await supabase.from('agent_messages').delete().eq('user_id', userId);
    setIsClearing(false);
    if (error) return showError(error, 'Could not clear the chat');
    toast('success', 'Chat cleared');
  }

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: t.bg }} behavior="padding">
      <ScrollView contentContainerStyle={{ padding: 20, gap: 16 }} keyboardShouldPersistTaps="handled">
        <AppText muted>
          Tell the agent about yourself and how it should answer. It reads this before every reply.
        </AppText>

        <Card style={{ gap: 8 }}>
          <ThemedTextInput
            value={instructions}
            onChangeText={setInstructions}
            editable={!isLoading}
            multiline
            maxLength={MAX_INSTRUCTIONS_LENGTH}
            placeholder="e.g. My goal is to build muscle. I train 4 days a week at the gym."
            placeholderTextColor={t.muted}
            accessibilityLabel="Agent instructions"
            style={{ minHeight: 140, maxHeight: 260, textAlignVertical: 'top', color: t.text,
              fontFamily: 'Inter_400Regular', fontSize: 15 }}
          />
          <AppText variant="small" muted style={{ textAlign: 'right' }}>
            {instructions.length}/{MAX_INSTRUCTIONS_LENGTH}
          </AppText>
        </Card>

        <AppText variant="small" muted>Tap to add:</AppText>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          {SUGGESTED_LINES.map((line) => (
            <Pressable key={line} onPress={() => setInstructions((current) => appendLine(current, line))}
              accessibilityRole="button"
              style={({ pressed }) => ({ paddingHorizontal: 12, paddingVertical: 8, borderRadius: 10, borderWidth: 1,
                borderColor: t.line, opacity: pressed ? 0.6 : 1 })}>
              <AppText variant="small">{line}</AppText>
            </Pressable>
          ))}
        </View>

        <Button title="Save" onPress={saveInstructions} loading={isSaving} disabled={isLoading || !hasChanges} />
        {instructions !== '' && (
          <Button title="Clear" variant="outline" onPress={() => setInstructions('')} />
        )}

        <AppText variant="heading" style={{ marginTop: 8 }}>Chat</AppText>
        <SettingsGroup>
          <SettingsRow icon="chatbubbles-outline" label="Clear chat" detail="Deletes all messages with the agent"
            isDestructive isBusy={isClearing} onPress={confirmClearChat} />
        </SettingsGroup>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
