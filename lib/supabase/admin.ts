import { createClient } from "@supabase/supabase-js";

/**
 * Service-role Supabase client. This bypasses Row Level Security entirely,
 * so it must ONLY ever be imported in server-only code (API routes,
 * Route Handlers) — never in a Client Component, never in anything bundled
 * for the browser. SUPABASE_SERVICE_ROLE_KEY has no NEXT_PUBLIC_ prefix,
 * so Next.js will not expose it to client bundles, but importing this
 * file from client code would still be a mistake — don't.
 */
export function createAdminClient() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    {
      auth: { persistSession: false, autoRefreshToken: false },
    }
  );
}
