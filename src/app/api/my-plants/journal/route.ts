import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const BUCKET = "plant-journal";

function json(data: unknown, status = 200) {
  return NextResponse.json(data, {
    status,
    headers: {
      "Cache-Control": "private, no-store",
    },
  });
}

async function getContext() {
  const supabase = await createClient();

  if (!supabase) return null;

  const { data: { user } } =
    await supabase.auth.getUser();

  if (!user) return null;

  return { supabase, user };
}

function validateEntry(body: unknown) {
  if (!body || typeof body !== "object") return null;

  const input = body as Record<string, unknown>;

  if (
    typeof input.plant_id !== "string" ||
    !UUID_PATTERN.test(input.plant_id) ||
    typeof input.title !== "string" ||
    !input.title.trim() ||
    input.title.trim().length > 150 ||
    typeof input.entry_date !== "string" ||
    !/^\d{4}-\d{2}-\d{2}$/.test(input.entry_date)
  ) {
    return null;
  }

  const date = new Date(input.entry_date);

  if (
    Number.isNaN(date.getTime()) ||
    date.toISOString().slice(0, 10) !== input.entry_date
  ) {
    return null;
  }

  if (
    input.notes != null &&
    (
      typeof input.notes !== "string" ||
      input.notes.length > 3000
    )
  ) {
    return null;
  }

  return {
    plant_id: input.plant_id,
    title: input.title.trim(),
    notes:
      typeof input.notes === "string"
        ? input.notes.trim() || null
        : null,
    entry_date: input.entry_date,
  };
}

export async function GET() {
  const context = await getContext();

  if (!context) {
    return json({ error: "Unauthorised" }, 401);
  }

  const { supabase, user } = context;

  const { data: plants, error: plantError } =
    await supabase
      .from("user_plants")
      .select("id, plant_name, nickname")
      .eq("user_id", user.id);

  if (plantError) {
    return json({ error: "Unable to load plants" }, 500);
  }

  if (!plants?.length) {
    return json({ entries: [] });
  }

  const { data, error } = await supabase
    .from("plant_journal")
    .select("*")
    .in("plant_id", plants.map(p => p.id))
    .order("entry_date", { ascending: false })
    .order("created_at", { ascending: false });

  if (error) {
    return json({ error: "Unable to load journal" }, 500);
  }

  const entries = await Promise.all(
    (data ?? []).map(async entry => {
      const plant = plants.find(
        p => p.id === entry.plant_id
      );

      let photo_url = null;

      if (
        typeof entry.image_url === "string" &&
        entry.image_url.startsWith(`${user.id}/`)
      ) {
        const { data: photo } = await supabase.storage
          .from(BUCKET)
          .createSignedUrl(entry.image_url, 3600);

        photo_url = photo?.signedUrl ?? null;
      }

      return {
        ...entry,
        plant_name: plant?.plant_name,
        nickname: plant?.nickname,
        photo_url,
      };
    })
  );

  return json({ entries });
}

export async function POST(request: NextRequest) {
  const context = await getContext();

  if (!context) {
    return json({ error: "Unauthorised" }, 401);
  }

  const { supabase, user } = context;

  const body = await request.json().catch(() => null);
  const entry = validateEntry(body);

  if (!entry) {
    return json({ error: "Invalid journal details" }, 400);
  }

  const { data: plant, error: plantError } =
    await supabase
      .from("user_plants")
      .select("id")
      .eq("id", entry.plant_id)
      .eq("user_id", user.id)
      .maybeSingle();

  if (plantError) {
    return json({ error: "Unable to check plant" }, 500);
  }

  if (!plant) {
    return json({ error: "Plant not found" }, 404);
  }

  const { data, error } = await supabase
    .from("plant_journal")
    .insert(entry)
    .select("*")
    .single();

  if (error) {
    return json({ error: "Unable to save entry" }, 500);
  }

  return json({ entry: data }, 201);
}

export async function PATCH(request: NextRequest) {
  const context = await getContext();

  if (!context) {
    return json({ error: "Unauthorised" }, 401);
  }

  const { supabase, user } = context;

  const body = await request.json().catch(() => null);
  const entry = validateEntry(body);

  if (
    !entry ||
    typeof body?.id !== "string" ||
    !UUID_PATTERN.test(body.id)
  ) {
    return json({ error: "Invalid journal details" }, 400);
  }

  const { data: plant, error: plantError } =
    await supabase
      .from("user_plants")
      .select("id")
      .eq("id", entry.plant_id)
      .eq("user_id", user.id)
      .maybeSingle();

  if (plantError) {
    return json({ error: "Unable to check plant" }, 500);
  }

  if (!plant) {
    return json({ error: "Plant not found" }, 404);
  }

  const { data, error } = await supabase
    .from("plant_journal")
    .update({
      title: entry.title,
      notes: entry.notes,
      entry_date: entry.entry_date,
    })
    .eq("id", body.id)
    .eq("plant_id", entry.plant_id)
    .select("*")
    .maybeSingle();

  if (error) {
    return json({ error: "Unable to update entry" }, 500);
  }

  if (!data) {
    return json({ error: "Entry not found" }, 404);
  }

  return json({ entry: data });
}

export async function DELETE(request: NextRequest) {
  const context = await getContext();

  if (!context) {
    return json({ error: "Unauthorised" }, 401);
  }

  const { supabase, user } = context;
  const id = request.nextUrl.searchParams.get("id");

  if (!id || !UUID_PATTERN.test(id)) {
    return json({ error: "Invalid entry ID" }, 400);
  }

  const { data: entry, error: lookupError } =
    await supabase
      .from("plant_journal")
      .select("id, image_url")
      .eq("id", id)
      .maybeSingle();

  if (lookupError) {
    return json({ error: "Unable to check entry" }, 500);
  }

  if (!entry) {
    return json({ error: "Entry not found" }, 404);
  }

  if (
    typeof entry.image_url === "string" &&
    entry.image_url.startsWith(`${user.id}/`)
  ) {
    const { error: photoError } = await supabase.storage
      .from(BUCKET)
      .remove([entry.image_url]);

    if (photoError) {
      return json({ error: "Unable to remove photo" }, 500);
    }
  }

  const { data, error } = await supabase
    .from("plant_journal")
    .delete()
    .eq("id", id)
    .select("id")
    .maybeSingle();

  if (error) {
    return json({ error: "Unable to delete entry" }, 500);
  }

  if (!data) {
    return json({ error: "Entry not found" }, 404);
  }

  return json({ success: true });
}
