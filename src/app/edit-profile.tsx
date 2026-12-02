import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { KeyboardAvoidingView, ScrollView } from 'react-native';
import { AppText } from '@/components/AppText';
import { Button } from '@/components/Button';
import { Input } from '@/components/Input';
import { useAuth } from '@/context/AuthContext';
import { showError } from '@/lib/errors';
import { toast } from '@/lib/feedback';
import { supabase } from '@/lib/supabase';
import { useTheme } from '@/theme/ThemeContext';

export default function EditProfileScreen() {
  const t = useTheme();
  const { session } = useAuth();
  const userId = session?.user.id;
  const [name, setName] = useState('');
  const [savedName, setSavedName] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const hasChanges = name.trim() !== savedName;

  useEffect(() => {
    if (!userId) return;
    async function loadName(id: string) {
      const { data, error } = await supabase.from('profiles').select('display_name').eq('id', id).single();
      setIsLoading(false);
      if (error) return showError(error, 'Could not load your profile');
      setName(data.display_name ?? '');
      setSavedName(data.display_name ?? '');
    }
    loadName(userId);
  }, [userId]);

  async function saveName() {
    if (!userId || !hasChanges) return;
    setIsSaving(true);
    const value = name.trim();
    const { error } = await supabase.from('profiles').update({ display_name: value || null }).eq('id', userId);
    setIsSaving(false);
    if (error) return showError(error, 'Could not save your profile');
    toast('success', 'Profile saved');
    router.back();
  }

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: t.bg }} behavior="padding">
      <ScrollView contentContainerStyle={{ padding: 20, gap: 20 }} keyboardShouldPersistTaps="handled">
        <Input label="Name" value={name} onChangeText={setName} editable={!isLoading} placeholder="e.g. Alex"
          maxLength={40} autoCapitalize="words" returnKeyType="done" onSubmitEditing={saveName} />
        <AppText variant="small" muted>
          Shown on your account and used by the agent to address you.
        </AppText>
        <AppText variant="small" muted>E-mail: {session?.user.email}</AppText>
        <Button title="Save" onPress={saveName} loading={isSaving} disabled={isLoading || !hasChanges} />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
