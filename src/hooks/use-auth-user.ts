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
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      if (active) {
        setState({ user: session?.user ?? null, loading: false, error: null });
      }
    });

    const loadUser = async () => {
      try {
        const { data, error } = await supabase.auth.getUser();
        if (!active) return;
        if (error) {
          setState({ user: null, loading: false, error });
          return;
        }
        setState({ user: data.user, loading: false, error: null });
      } catch (error) {
        if (active) setState({ user: null, loading: false, error });
      }
    };

    void loadUser();
    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, []);

  return state;
}
