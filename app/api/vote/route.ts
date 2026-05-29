import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

function clientIp(req: Request): string | null {
  const xff = req.headers.get("x-forwarded-for");
  if (xff) return xff.split(",")[0].trim();
  return (
    req.headers.get("x-real-ip") ||
    req.headers.get("cf-connecting-ip") ||
    null
  );
}

export async function POST(req: Request) {
  let body: { competitorId?: string; deviceId?: string };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "BAD_REQUEST" }, { status: 400 });
  }

  const { competitorId, deviceId } = body;
  if (!competitorId || !deviceId) {
    return NextResponse.json({ error: "MISSING_FIELDS" }, { status: 400 });
  }

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("cast_vote", {
    p_competitor_id: competitorId,
    p_device_id: deviceId,
    p_ip: clientIp(req),
  });

  if (error) {
    const msg = error.message || "VOTE_FAILED";
    if (msg.includes("COOLDOWN_ACTIVE")) {
      const secs = parseInt(msg.split("COOLDOWN_ACTIVE:")[1] ?? "30", 10) || 30;
      return NextResponse.json(
        { error: "COOLDOWN_ACTIVE", retryAfter: secs },
        { status: 429 },
      );
    }
    return NextResponse.json({ error: msg }, { status: 400 });
  }

  return NextResponse.json({ counts: data ?? [] });
}
