"use client";

import { useRef, useState } from "react";

type Status = { text: string; tone: "" | "ok" | "warn" };

export default function HomePage() {
  const [status, setStatus] = useState<Status>({ text: "", tone: "" });
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);
  const [buttonLabel, setButtonLabel] = useState("Allow Location");
  const pendingRef = useRef<null | {
    latitude: number;
    longitude: number;
    accuracyMeters: number;
    capturedAt: string;
  }>(null);

  async function deliver() {
    const payload = pendingRef.current;
    if (!payload) return;
    setSending(true);
    setStatus({ text: "Sending your location…", tone: "" });
    try {
      const res = await fetch("/api/location", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      pendingRef.current = null;
      setSent(true);
      setStatus({
        text: "Thank you! Your location was sent successfully.",
        tone: "ok",
      });
    } catch {
      setButtonLabel("Retry sending");
      setStatus({
        text: "We couldn't send your location. Please check your connection and tap Retry.",
        tone: "warn",
      });
    } finally {
      setSending(false);
    }
  }

  function onError(err: GeolocationPositionError) {
    setSending(false);
    setButtonLabel("Try again");
    if (err.code === err.PERMISSION_DENIED) {
      setStatus({
        text:
          "Location access was blocked. No problem. If you'd like to share it, tap Try again and choose Allow. If no prompt appears, enable Location for this site in your browser's site settings.",
        tone: "warn",
      });
    } else if (err.code === err.TIMEOUT) {
      setStatus({
        text: "Finding your location took too long. Please move to an open area and tap Try again.",
        tone: "warn",
      });
    } else {
      setStatus({
        text: "We couldn't determine your location. Please tap Try again.",
        tone: "warn",
      });
    }
  }

  function handleClick() {
    if (pendingRef.current) {
      deliver();
      return;
    }
    if (!window.isSecureContext) {
      setStatus({
        text: "This page must be opened over HTTPS to share location.",
        tone: "warn",
      });
      return;
    }
    if (!navigator.geolocation) {
      setStatus({
        text: "Your browser doesn't support location sharing.",
        tone: "warn",
      });
      return;
    }
    setSending(true);
    setStatus({ text: "Waiting for your browser's permission prompt…", tone: "" });
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        pendingRef.current = {
          latitude: pos.coords.latitude,
          longitude: pos.coords.longitude,
          accuracyMeters: pos.coords.accuracy,
          capturedAt: new Date(pos.timestamp).toISOString(),
        };
        deliver();
      },
      onError,
      { enableHighAccuracy: true, timeout: 20000, maximumAge: 0 }
    );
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
      <div
        style={{
          background: "var(--card)",
          width: "100%",
          maxWidth: 420,
          borderRadius: 16,
          padding: "28px 24px",
          boxShadow: "0 8px 30px rgba(0,0,0,.12)",
          textAlign: "center",
        }}
      >
        <h1 style={{ fontSize: "1.25rem", margin: "0 0 8px" }}>
          Share your location
        </h1>
        <p style={{ margin: "0 0 20px", color: "var(--muted)", fontSize: ".95rem" }}>
          Our engineer needs your device&apos;s location (coordinates and
          accuracy) to find you. After you tap the button, your browser will
          ask for permission. You can decline.
        </p>

        {!sent && (
          <button
            type="button"
            onClick={handleClick}
            disabled={sending}
            style={{
              width: "100%",
              border: 0,
              borderRadius: 10,
              padding: "14px 16px",
              fontSize: "1rem",
              fontWeight: 600,
              background: "var(--brand)",
              color: "#fff",
              cursor: sending ? "default" : "pointer",
              opacity: sending ? 0.6 : 1,
            }}
          >
            {buttonLabel}
          </button>
        )}

        {status.text && (
          <div
            role="status"
            aria-live="polite"
            style={{
              marginTop: 16,
              fontSize: ".95rem",
              color:
                status.tone === "ok"
                  ? "var(--ok)"
                  : status.tone === "warn"
                  ? "var(--warn)"
                  : "inherit",
            }}
          >
            {status.text}
          </div>
        )}
      </div>
    </main>
  );
}
