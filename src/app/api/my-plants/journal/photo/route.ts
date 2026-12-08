import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { randomUUID } from "node:crypto";

export const runtime = "nodejs";

const BUCKET = "plant-journal";
const MAX_SIZE = 5 * 1024 * 1024;

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const ALLOWED_TYPES: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};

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

async function validImage(file: File) {
  const bytes = new Uint8Array(
    await file.slice(0, 12).arrayBuffer()
  );

  if (file.type === "image/jpeg") {
    return bytes[0] === 255 &&
      bytes[1] === 216 &&
      bytes[2] === 255;
  }

  if (file.type === "image/png") {
    return [137, 80, 78, 71, 13, 10, 26, 10]
      .every((value, index) => bytes[index] === value);
  }

  if (file.type === "image/webp") {
    return String.fromCharCode(...bytes.slice(0, 4)) === "RIFF" &&
      String.fromCharCode(...bytes.slice(8, 12)) === "WEBP";
  }

  return false;
}

export async function POST(request: NextRequest) {
  const context = await getContext();

  if (!context) {
    return json({ error: "Unauthorised" }, 401);
  }

  const { supabase, user } = context;

  const form = await request.formData().catch(() => null);

  if (!form) {
    return json({ error: "Invalid upload request" }, 400);
  }

  const entryId = form.get("entry_id");
  const file = form.get("photo");

  if (
    typeof entryId !== "string" ||
    !UUID_PATTERN.test(entryId) ||
    !(file instanceof File)
  ) {
    return json({ error: "Invalid photo details" }, 400);
  }

  if (file.size === 0 || file.size > MAX_SIZE) {
    return json({
      error: "Photo must be smaller than or equal to 5 MB.",
    }, 400);
  }

  if (
    !Object.hasOwn(ALLOWED_TYPES, file.type) ||
    !(await validImage(file))
  ) {
    return json({
      error: "Only valid JPG, PNG and WEBP images are allowed.",
    }, 400);
  }

  const { data: entry, error: lookupError } =
    await supabase
      .from("plant_journal")
      .select("id, plant_id, image_url")
      .eq("id", entryId)
      .maybeSingle();

  if (lookupError) {
    return json({ error: "Unable to check entry" }, 500);
  }

  if (!entry) {
    return json({ error: "Entry not found" }, 404);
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
    return json({ error: "Entry not found" }, 404);
  }

  const extension = ALLOWED_TYPES[file.type];

  const path =
    `${user.id}/${entryId}/${randomUUID()}.${extension}`;

  const { error: uploadError } = await supabase.storage
    .from(BUCKET)
    .upload(path, file, {
      contentType: file.type,
      upsert: false,
    });

  if (uploadError) {
    return json({ error: "Unable to upload photo" }, 500);
  }

  let update = supabase
    .from("plant_journal")
    .update({ image_url: path })
    .eq("id", entryId)
    .eq("plant_id", plant.id);

  update = entry.image_url === null
    ? update.is("image_url", null)
    : update.eq("image_url", entry.image_url);

  const { data: updated, error: updateError } =
    await update.select("id").maybeSingle();

  if (updateError || !updated) {
    const { error: cleanupError } = await supabase.storage
      .from(BUCKET)
      .remove([path]);

    if (cleanupError) {
      console.warn("Journal upload cleanup failed");
    }

    return json({
      error: "Unable to attach photo. Please try again.",
    }, updateError ? 500 : 409);
  }

  let cleanupPending = false;

  if (
    typeof entry.image_url === "string" &&
    entry.image_url.startsWith(`${user.id}/${entryId}/`)
  ) {
    const { error: cleanupError } = await supabase.storage
      .from(BUCKET)
      .remove([entry.image_url]);

    cleanupPending = Boolean(cleanupError);

    if (cleanupPending) {
      console.warn("Previous journal photo cleanup failed");
    }
  }

  const { data: photo } = await supabase.storage
    .from(BUCKET)
    .createSignedUrl(path, 3600);

  return json({
    success: true,
    photo_url: photo?.signedUrl ?? null,
    cleanup_pending: cleanupPending,
  }, 201);
}
