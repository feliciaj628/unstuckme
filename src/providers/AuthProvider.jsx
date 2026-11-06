import { useCallback, useEffect, useState } from "react";
import { supabase, recoveryAtLoad } from "../lib/supabase";
import { AuthContext } from "./auth";

export default function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [ready, setReady] = useState(!supabase); // no client → nothing to await
  // true while the user arrived from a password-reset email and still has to
  // pick a new password
  const [recovery, setRecovery] = useState(recoveryAtLoad);
  const clearRecovery = useCallback(() => setRecovery(false), []);

  useEffect(() => {
    if (!supabase) return;
    supabase.auth.getSession().then(({ data }) => {
      setUser(data.session?.user ?? null);
      setReady(true);
    });
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      setUser(session?.user ?? null);
      if (event === "PASSWORD_RECOVERY") setRecovery(true);
    });
    return () => subscription.unsubscribe();
  }, []);

  return (
    <AuthContext.Provider value={{ user, ready, recovery, clearRecovery }}>
      {children}
    </AuthContext.Provider>
  );
}
