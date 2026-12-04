import * as Linking from 'expo-linking';

export function getAuthRedirectUrl(): string {
  const url = Linking.createURL('/auth/callback');
  return url.replace(':///auth/callback', '://auth/callback');
}
