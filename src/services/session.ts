import { useEffect, useState } from 'react';
import type { Session } from '@supabase/supabase-js';
import { supabase } from '../supabaseClient';

export type Role = 'admin' | 'guest';

/**
 * The role comes from the account's *server-controlled* metadata
 * (`app_metadata`), which a user cannot set from the browser. The previous
 * implementation treated "has a session" as "is an admin", which meant any
 * signed-in account could publish to the knowledge base.
 */
export function roleFromUser(
  user: { app_metadata?: Record<string, unknown> | null } | null | undefined
): Role {
  const role = user?.app_metadata?.role;
  return role === 'admin' ? 'admin' : 'guest';
}

export interface SessionState {
  session: Session | null;
  role: Role;
  isAdmin: boolean;
  loading: boolean;
}

export function useSession(): SessionState {
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;

    supabase.auth.getSession().then(({ data }) => {
      if (!active) return;
      setSession(data.session);
      setLoading(false);
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, next) => {
      if (!active) return;
      setSession(next);
      setLoading(false);
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, []);

  const role = roleFromUser(session?.user);

  return { session, role, isAdmin: role === 'admin', loading };
}
