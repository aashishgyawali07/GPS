import { createServerSupabaseClient } from "@/lib/supabase/server";
import Dashboard from "./Dashboard";
import type { LocationRow } from "./types";

export const dynamic = "force-dynamic";

export default async function EngineerDashboardPage() {
  const supabase = await createServerSupabaseClient();

  // Middleware already guarantees an authenticated session reaches this
  // route; RLS (see supabase/schema.sql) additionally guarantees this
  // query only ever returns rows to an `authenticated` role.
  const { data, error } = await supabase
    .from("locations")
    .select("id, latitude, longitude, accuracy_meters, maps_url, captured_at, created_at")
    .order("created_at", { ascending: false })
    .limit(200);

  const {
    data: { user },
  } = await supabase.auth.getUser();

  return (
    <Dashboard
      initialRows={(data as LocationRow[]) ?? []}
      loadError={error?.message ?? null}
      userEmail={user?.email ?? null}
    />
  );
}