import { useState } from 'react';
import { showError } from '@/lib/errors';
import { toast } from '@/lib/feedback';
import { supabase } from '@/lib/supabase';
import { Screen } from '@/components/Screen';
import { AuthHeader, AuthSwitchLink } from '@/components/AuthParts';
import { Input } from '@/components/Input';
import { Button } from '@/components/Button';

export default function RegisterScreen() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  async function signUp() {
    if (password.length < 6) {
      toast('info', 'Password too short', 'The password must be at least 6 characters long.');
      return;
    }
    setLoading(true);
    const { error } = await supabase.auth.signUp({
      email: email.trim(),
      password,
      options: { data: { display_name: name.trim() } }, // saved to profiles by the trigger
    });
    setLoading(false);
    if (error) showError(error, 'Could not create the account');
  }

  return (
    <Screen centered>
      <AuthHeader title="Create account" subtitle="Plan your training and track your progress." />
      <Input label="Name" value={name} onChangeText={setName} autoCapitalize="words" autoComplete="name" />
      <Input
        label="Email"
        value={email}
        onChangeText={setEmail}
        autoCapitalize="none"
        keyboardType="email-address"
        autoComplete="email"
      />
      <Input label="Password" value={password} onChangeText={setPassword} secureTextEntry
        autoComplete="new-password" placeholder="At least 6 characters" />
      <Button title="Sign up" onPress={signUp} loading={loading} />
      <AuthSwitchLink href="/login" question="Already have an account?" action="Sign in" />
    </Screen>
  );
}
