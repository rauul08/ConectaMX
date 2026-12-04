import type { User } from '@supabase/supabase-js';
import { useEffect, useState } from 'react';

import { supabase } from '@/lib/supabase';

type AuthUserState = {
  user: User | null;
  loading: boolean;
  error: unknown | null;
};

export function useAuthUser(): AuthUserState {
  const [state, setState] = useState<AuthUserState>({
    user: null,
    loading: true,
    error: null,
  });

  useEffect(() => {
    let active = true;
    let receivedAuthEvent = false;
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      receivedAuthEvent = true;
      if (active) {
        setState({ user: session?.user ?? null, loading: false, error: null });
      }
    });

    const loadSession = async () => {
      try {
        const { data, error } = await supabase.auth.getSession();
        if (!active || receivedAuthEvent) return;
        if (error) {
          setState({ user: null, loading: false, error });
          return;
        }
        setState({ user: data.session?.user ?? null, loading: false, error: null });
      } catch (error) {
        if (active && !receivedAuthEvent) {
          setState({ user: null, loading: false, error });
        }
      }
    };

    void loadSession();
    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, []);

  return state;
}
