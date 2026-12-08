import { NextRequest, NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type LocationPayload = {
  latitude: unknown;
  longitude: unknown;
  accuracyMeters?: unknown;
  capturedAt?: unknown;
};

function isFiniteNumber(v: unknown): v is number {
  return typeof v === "number" && Number.isFinite(v);
}

export async function POST(req: NextRequest) {
  let body: LocationPayload;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const { latitude, longitude, accuracyMeters, capturedAt } = body;

  if (!isFiniteNumber(latitude) || !isFiniteNumber(longitude)) {
    return NextResponse.json(
      { error: "latitude and longitude must be finite numbers." },
      { status: 400 }
    );
  }
  if (latitude < -90 || latitude > 90 || longitude < -180 || longitude > 180) {
    return NextResponse.json(
      { error: "latitude/longitude out of range." },
      { status: 400 }
    );
  }

  const accuracy = isFiniteNumber(accuracyMeters) ? accuracyMeters : null;
  const captured =
    typeof capturedAt === "string" && !Number.isNaN(Date.parse(capturedAt))
      ? capturedAt
      : new Date().toISOString();

  const mapsUrl = `https://www.google.com/maps?q=${latitude},${longitude}`;

  const supabase = createAdminClient();
  const { error } = await supabase.from("locations").insert({
    latitude,
    longitude,
    accuracy_meters: accuracy,
    maps_url: mapsUrl,
    captured_at: captured,
    user_agent: req.headers.get("user-agent") ?? null,
  });

  if (error) {
    console.error("Supabase insert failed:", error);
    return NextResponse.json(
      { error: "Could not store location." },
      { status: 500 }
    );
  }

  return NextResponse.json({ ok: true, mapsUrl });
}
