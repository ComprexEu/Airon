import * as Linking from 'expo-linking';
import * as WebBrowser from 'expo-web-browser';
import { supabase } from './supabase';

// On web the sign-in popup closes itself through this call; on a phone it does nothing
WebBrowser.maybeCompleteAuthSession();

type RedirectResult =
  | { accessToken: string; refreshToken: string }
  | { error: string }
  | null;

/**
 * Reads what Supabase put in the address it sent the browser back to:
 * the tokens (after '#') or an error description (after '?' or '#').
 * Nothing useful in the address -> null.
 */
export function parseAuthRedirect(url: string): RedirectResult {
  const params = new URLSearchParams();
  for (const part of [url.split('#')[1], url.split('?')[1]?.split('#')[0]]) {
    if (!part) continue;
    new URLSearchParams(part).forEach((value, key) => params.set(key, value));
  }
  const error = params.get('error_description') ?? params.get('error');
  if (error) return { error: error.replace(/\+/g, ' ') };
  const accessToken = params.get('access_token');
  const refreshToken = params.get('refresh_token');
  return accessToken && refreshToken ? { accessToken, refreshToken } : null;
}

/**
 * Sign in with Google in the system browser. Works in Expo Go and in a build.
 * Returns 'cancelled' when the user closed the browser, so the screen can stay quiet then.
 * Throws on a real error. On success the session changes and the (auth) layout leaves the login screen.
 */
export async function signInWithGoogle(): Promise<'signed-in' | 'cancelled'> {
  // airon:// in a build, exp://<computer>:8081/--/ in Expo Go: both must be allowed in Supabase (Auth → URL Configuration)
  const redirectTo = Linking.createURL('/');
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: 'google',
    options: { redirectTo, skipBrowserRedirect: true, queryParams: { prompt: 'select_account' } },
  });
  if (error) throw error;

  const result = await WebBrowser.openAuthSessionAsync(data.url, redirectTo);
  if (result.type !== 'success') return 'cancelled';

  const parsed = parseAuthRedirect(result.url);
  if (!parsed) throw new Error('Google did not return a session. Try again.');
  if ('error' in parsed) throw new Error(parsed.error);

  const { error: sessionError } = await supabase.auth.setSession({
    access_token: parsed.accessToken,
    refresh_token: parsed.refreshToken,
  });
  if (sessionError) throw sessionError;
  return 'signed-in';
}
