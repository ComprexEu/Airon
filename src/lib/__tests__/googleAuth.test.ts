import { parseAuthRedirect } from '../googleAuth';

// jest moves these mocks above the import
jest.mock('expo-web-browser', () => ({ maybeCompleteAuthSession: jest.fn() }));
jest.mock('expo-linking', () => ({ createURL: jest.fn() }));
jest.mock('../supabase', () => ({ supabase: {} }));

describe('parseAuthRedirect', () => {
  it('reads the tokens after #', () => {
    expect(parseAuthRedirect('airon://#access_token=abc&refresh_token=def&expires_in=3600'))
      .toEqual({ accessToken: 'abc', refreshToken: 'def' });
  });

  it('works with the Expo Go address', () => {
    expect(parseAuthRedirect('exp://192.168.1.10:8081/--/#access_token=a&refresh_token=r'))
      .toEqual({ accessToken: 'a', refreshToken: 'r' });
  });

  it('reads an error from the query', () => {
    expect(parseAuthRedirect('airon://?error=access_denied&error_description=User+cancelled'))
      .toEqual({ error: 'User cancelled' });
  });

  it('reads an error after #', () => {
    expect(parseAuthRedirect('airon://#error=server_error')).toEqual({ error: 'server_error' });
  });

  it('returns null without tokens', () => {
    expect(parseAuthRedirect('airon://')).toBeNull();
    expect(parseAuthRedirect('airon://#access_token=only')).toBeNull();
  });
});
