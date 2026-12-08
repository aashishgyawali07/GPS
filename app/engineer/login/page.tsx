"use client";

import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

export default function EngineerLoginPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);

    const supabase = createClient();
    const { error: signInError } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (signInError) {
      setError(signInError.message);
      setLoading(false);
      return;
    }

    const next = searchParams.get("next") || "/engineer";
    router.push(next);
    router.refresh();
  }

  return (
    <main
      style={{
        minHeight: "100vh",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: 16,
      }}
    >
      <form
        onSubmit={handleSubmit}
        style={{
          background: "var(--card)",
          width: "100%",
          maxWidth: 380,
          borderRadius: 16,
          padding: "28px 24px",
          boxShadow: "0 8px 30px rgba(0,0,0,.12)",
        }}
      >
        <h1 style={{ fontSize: "1.25rem", margin: "0 0 20px" }}>
          Engineer sign in
        </h1>

        <label style={{ display: "block", fontSize: ".9rem", marginBottom: 6 }}>
          Email
        </label>
        <input
          type="email"
          required
          autoComplete="username"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          style={{
            width: "100%",
            padding: "10px 12px",
            borderRadius: 8,
            border: "1px solid var(--border)",
            marginBottom: 14,
            background: "transparent",
            color: "var(--ink)",
          }}
        />

        <label style={{ display: "block", fontSize: ".9rem", marginBottom: 6 }}>
          Password
        </label>
        <input
          type="password"
          required
          autoComplete="current-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          style={{
            width: "100%",
            padding: "10px 12px",
            borderRadius: 8,
            border: "1px solid var(--border)",
            marginBottom: 18,
            background: "transparent",
            color: "var(--ink)",
          }}
        />

        {error && (
          <div style={{ color: "var(--warn)", fontSize: ".9rem", marginBottom: 14 }}>
            {error}
          </div>
        )}

        <button
          type="submit"
          disabled={loading}
          style={{
            width: "100%",
            border: 0,
            borderRadius: 10,
            padding: "12px 16px",
            fontSize: "1rem",
            fontWeight: 600,
            background: "var(--brand)",
            color: "#fff",
            cursor: loading ? "default" : "pointer",
            opacity: loading ? 0.6 : 1,
          }}
        >
          {loading ? "Signing in…" : "Sign in"}
        </button>
      </form>
    </main>
  );
}
