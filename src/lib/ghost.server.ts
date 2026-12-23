import { createClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";

export function publicServerClient() {
  return createClient<Database>(
    process.env["SUPABASE_URL"] || import.meta.env.VITE_SUPABASE_URL,
    process.env["SUPABASE_PUBLISHABLE_KEY"] || import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY,
    { auth: { storage: undefined, persistSession: false, autoRefreshToken: false } },
  );
}
