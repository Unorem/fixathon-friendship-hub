import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

const FieldSessionContext = createContext<string | null>(null);
export const useFieldSession = () => useContext(FieldSessionContext);

/** One session listener; protected query keys always include the verified session identity. */
export function FieldSessionProvider({ children }: { children: ReactNode }) {
  const [userId, setUserId] = useState<string | null>(null);
  const client = useQueryClient();
  useEffect(() => {
    const { data } = supabase.auth.onAuthStateChange((event, session) => {
      if (!["INITIAL_SESSION", "SIGNED_IN", "SIGNED_OUT", "USER_UPDATED"].includes(event)) return;
      setUserId(session?.user.id ?? null);
      if (event === "SIGNED_OUT") {
        client.removeQueries({ queryKey: ["hydro-field"] });
      } else if (event !== "INITIAL_SESSION") {
        client.invalidateQueries({ queryKey: ["hydro-field"] }).catch(() => undefined);
      }
    });
    return () => data.subscription.unsubscribe();
  }, [client]);
  return <FieldSessionContext.Provider value={userId}>{children}</FieldSessionContext.Provider>;
}
