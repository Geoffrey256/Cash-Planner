import { useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import type { Session } from "@supabase/supabase-js";

import { supabase } from "@/integrations/supabase/client";

/**
 * Reads the signed-in session once, then keeps it in sync with auth changes.
 * Returns `loading` until the first session read settles so the shell can
 * avoid flashing the sign-in screen at a user who is already signed in.
 */
export function useAuth() {
  const queryClient = useQueryClient();
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    let owner: string | null = null;

    supabase.auth.getSession().then(({ data }) => {
      if (!active) return;
      owner = data.session?.user.id ?? null;
      setSession(data.session);
      setLoading(false);
    });

    const { data: subscription } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      if (!active) return;
      const nextOwner = nextSession?.user.id ?? null;
      if (owner !== nextOwner) queryClient.clear();
      owner = nextOwner;
      setSession(nextSession);
      setLoading(false);
    });

    return () => {
      active = false;
      subscription.subscription.unsubscribe();
    };
  }, [queryClient]);

  return {
    session,
    loading,
    userId: session?.user.id ?? null,
    email: session?.user.email ?? null,
  };
}
