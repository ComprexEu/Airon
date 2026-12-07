import { useState } from 'react';
import { showError } from '@/lib/errors';
import { supabase } from '@/lib/supabase';
import { Screen } from '@/components/Screen';
import { AuthHeader, AuthSwitchLink } from '@/components/AuthParts';
import { Input } from '@/components/Input';
import { Button } from '@/components/Button';

export default function LoginScreen() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  async function signIn() {
    setLoading(true);
    const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
    setLoading(false);
    if (error) showError(error, 'Could not sign in');
    // on success the (auth) layout redirects after the session changes
  }

  return (
    <Screen centered>
      <AuthHeader title="Welcome back" subtitle="Sign in to see your plans." />
      <Input
        label="Email"
        value={email}
        onChangeText={setEmail}
        autoCapitalize="none"
        keyboardType="email-address"
        autoComplete="email"
      />
      <Input label="Password" value={password} onChangeText={setPassword} secureTextEntry
        autoComplete="current-password" returnKeyType="go" onSubmitEditing={signIn} />
      <Button title="Sign in" onPress={signIn} loading={loading} />
      <AuthSwitchLink href="/register" question="No account yet?" action="Sign up" />
    </Screen>
  );
}
