import { useRouter } from 'expo-router';
import * as Linking from 'expo-linking';
import { useEffect, useRef } from 'react';
import { Text, View } from 'react-native';
import { showAlert } from '@/lib/alert';

import { saveSession } from '@/lib/store';
import { supabase } from '@/lib/supabase';

export default function AuthCallback() {
  const router = useRouter();
  const url = Linking.useLinkingURL();
  const handledUrl = useRef<string | null>(null);

  useEffect(() => {
    if (!url || handledUrl.current === url) return;
    handledUrl.current = url;

    let active = true;

    const completeSignIn = async () => {
      const callbackUrl = new URL(url);
      const query = new URLSearchParams(callbackUrl.search);
      const fragment = new URLSearchParams(callbackUrl.hash.slice(1));
      const errorDescription =
        query.get('error_description') ??
        fragment.get('error_description') ??
        query.get('error') ??
        fragment.get('error');

      if (errorDescription) throw new Error(errorDescription);

      const code = query.get('code');
      let session;

      if (code) {
        const { data, error } = await supabase.auth.exchangeCodeForSession(code);
        if (error) throw error;
        session = data.session;
      } else {
        const accessToken = fragment.get('access_token') ?? query.get('access_token');
        const refreshToken = fragment.get('refresh_token') ?? query.get('refresh_token');
        if (!accessToken || !refreshToken) {
          throw new Error('The authentication link is missing its session credentials.');
        }

        const { data, error } = await supabase.auth.setSession({
          access_token: accessToken,
          refresh_token: refreshToken,
        });
        if (error) throw error;
        session = data.session;
      }

      if (!session) throw new Error('Supabase did not return an authenticated session.');

      const user = session.user;
      const { data: existingProfile, error: profileError } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', user.id)
        .maybeSingle();
      if (profileError) throw profileError;

      let profile = existingProfile;
      if (!profile) {
        const metadata = user.user_metadata ?? {};
        const { data: createdProfile, error: createProfileError } = await supabase
          .from('profiles')
          .insert({
            id: user.id,
            full_name: metadata.full_name ?? '',
            email: user.email ?? '',
            phone: metadata.phone ?? '',
            role: metadata.role === 'worker' ? 'worker' : 'client',
            location: metadata.location ?? '',
            specialty: metadata.specialty ?? '',
          })
          .select()
          .single();
        if (createProfileError) throw createProfileError;
        profile = createdProfile;
      }

      await saveSession({
        name: profile.full_name ?? '',
        email: user.email ?? '',
        phone: profile.phone ?? '',
        role: profile.role === 'worker' ? 'worker' : 'client',
        location: profile.location ?? '',
        specialty: profile.specialty ?? '',
      });

      if (active) router.replace('/home');
    };

    void completeSignIn().catch((error: unknown) => {
      if (!active) return;
      showAlert(
        'Authentication failed',
        error instanceof Error ? error.message : 'The authentication link could not be completed.',
      );
      router.replace('/login');
    });

    return () => {
      active = false;
    };
  }, [router, url]);

  return (
    <View className="flex-1 items-center justify-center bg-background px-7">
      <Text className="text-center text-sm text-muted-foreground">
        Completing your sign-in…
      </Text>
    </View>
  );
}
