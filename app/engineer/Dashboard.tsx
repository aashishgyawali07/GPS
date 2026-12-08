"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import type { LocationRow } from "./types";

export default function Dashboard({
  initialRows,
  loadError,
  userEmail,
}: {
  initialRows: LocationRow[];
  loadError: string | null;
  userEmail: string | null;
}) {
  const router = useRouter();
  const [rows, setRows] = useState<LocationRow[]>(initialRows);
  const [live, setLive] = useState(false);

  useEffect(() => {
    const supabase = createClient();

    const channel = supabase
      .channel("locations-realtime")
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "locations" },
        (payload) => {
          setRows((prev) => [payload.new as LocationRow, ...prev].slice(0, 200));
        }
      )
      .subscribe((status) => {
        setLive(status === "SUBSCRIBED");
      });

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  async function handleSignOut() {
    const supabase = createClient();
    await supabase.auth.signOut();
    router.push("/engineer/login");
    router.refresh();
  }

  return (
    <main style={{ maxWidth: 960, margin: "0 auto", padding: "32px 20px" }}>
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          marginBottom: 24,
          gap: 12,
          flexWrap: "wrap",
        }}
      >
        <div>
          <h1 style={{ fontSize: "1.4rem", margin: 0 }}>Shared locations</h1>
          <p style={{ color: "var(--muted)", fontSize: ".9rem", margin: "4px 0 0" }}>
            {userEmail ? `Signed in as ${userEmail}` : "Signed in"} ·{" "}
            <span style={{ color: live ? "var(--ok)" : "var(--muted)" }}>
              {live ? "● live" : "○ connecting…"}
            </span>
          </p>
        </div>
        <button
          onClick={handleSignOut}
          style={{
            border: "1px solid var(--border)",
            background: "transparent",
            color: "var(--ink)",
            borderRadius: 8,
            padding: "8px 14px",
            cursor: "pointer",
          }}
        >
          Sign out
        </button>
      </div>

      {loadError && (
        <p style={{ color: "var(--warn)" }}>Couldn&apos;t load locations: {loadError}</p>
      )}

      {!loadError && rows.length === 0 && (
        <p style={{ color: "var(--muted)" }}>
          No locations have been shared yet. New entries will appear here
          automatically.
        </p>
      )}

      {rows.length > 0 && (
        <div style={{ overflowX: "auto" }}>
          <table style={{ width: "100%", borderCollapse: "collapse", fontSize: ".92rem" }}>
            <thead>
              <tr style={{ textAlign: "left", borderBottom: "1px solid var(--border)" }}>
                <th style={{ padding: "8px 10px" }}>Received</th>
                <th style={{ padding: "8px 10px" }}>Coordinates</th>
                <th style={{ padding: "8px 10px" }}>Accuracy</th>
                <th style={{ padding: "8px 10px" }}>Map</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.id} style={{ borderBottom: "1px solid var(--border)" }}>
                  <td style={{ padding: "8px 10px", whiteSpace: "nowrap" }}>
                    {new Date(row.created_at).toLocaleString()}
                  </td>
                  <td style={{ padding: "8px 10px", whiteSpace: "nowrap" }}>
                    {row.latitude.toFixed(6)}, {row.longitude.toFixed(6)}
                  </td>
                  <td style={{ padding: "8px 10px" }}>
                    {row.accuracy_meters != null
                      ? `±${Math.round(row.accuracy_meters)} m`
                      : "—"}
                  </td>
                  <td style={{ padding: "8px 10px" }}>
                    <a
                      href={row.maps_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      style={{ color: "var(--brand)" }}
                    >
                      Open in Google Maps
                    </a>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </main>
  );
}
