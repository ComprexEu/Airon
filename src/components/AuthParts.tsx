import { Link } from 'expo-router';
import { View } from 'react-native';
import { AppText } from './AppText';

// Parts shared by the sign-in and sign-up screens.

/** A centered title and a line under it. */
export function AuthHeader({ title, subtitle }: { title: string; subtitle: string }) {
  return (
    <View style={{ alignItems: 'center', gap: 6, marginBottom: 12 }}>
      <AppText variant="title" style={{ textAlign: 'center' }}>{title}</AppText>
      <AppText muted style={{ textAlign: 'center' }}>{subtitle}</AppText>
    </View>
  );
}

/** "No account yet? Sign up" under the form, with the action in bold. */
export function AuthSwitchLink({ href, question, action }: {
  href: '/login' | '/register'; question: string; action: string;
}) {
  return (
    <Link href={href} replace style={{ alignSelf: 'center', padding: 8 }}>
      <AppText muted>
        {question} <AppText style={{ fontFamily: 'Inter_600SemiBold' }}>{action}</AppText>
      </AppText>
    </Link>
  );
}
