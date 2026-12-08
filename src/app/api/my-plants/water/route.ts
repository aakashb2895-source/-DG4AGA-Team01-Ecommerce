import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function json(data: unknown, status = 200) {
  return NextResponse.json(data, {
    status,
    headers: {
      "Cache-Control": "private, no-store",
    },
  });
}

export async function POST(request: NextRequest) {
  const supabase = await createClient();

  if (!supabase) {
    return json({ error: "Service unavailable" }, 503);
  }

  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    return json({ error: "Unauthorised" }, 401);
  }

  const body = await request.json().catch(() => null);
  const id = body?.id;

  if (typeof id !== "string" || !UUID_PATTERN.test(id)) {
    return json({ error: "Invalid plant ID" }, 400);
  }

  const { data, error } = await supabase.rpc(
    "mark_plant_watered",
    { p_plant_id: id }
  );

  if (error) {
    if (error.message === "Plant not found") {
      return json({ error: "Plant not found" }, 404);
    }

    return json({ error: "Unable to record watering" }, 500);
  }

  return json({
    success: true,
    last_watered_at: data,
  });
}
