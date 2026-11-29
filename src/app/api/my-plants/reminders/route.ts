import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const CARE_TYPES = [
  "watering",
  "fertilising",
  "repotting",
  "pruning",
  "other",
];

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

  const { data: { user } } = await supabase.auth.getUser();

  if (!user) return null;

  return { supabase, user };
}

export async function GET() {
  const context = await getContext();

  if (!context) {
    return json({ error: "Unauthorised" }, 401);
  }

  const { supabase, user } = context;

  const { data: plants, error: plantsError } = await supabase
    .from("user_plants")
    .select("id, plant_name, nickname, location")
    .eq("user_id", user.id);

  if (plantsError) {
    return json({ error: "Unable to load plants" }, 500);
  }

  const ids = (plants ?? []).map(plant => plant.id);

  if (!ids.length) {
    return json({
      reminders: [],
      history: [],
    });
  }

  const { data: reminders, error: remindersError } =
    await supabase
      .from("plant_reminders")
      .select("*")
      .in("plant_id", ids)
      .order("due_date", { ascending: true });

  if (remindersError) {
    return json({ error: "Unable to load reminders" }, 500);
  }

  const { data: history, error: historyError } =
    await supabase
      .from("plant_care_logs")
      .select("*")
      .in("plant_id", ids)
      .order("performed_at", { ascending: false })
      .limit(100);

  if (historyError) {
    return json({ error: "Unable to load care history" }, 500);
  }

  return json({
    reminders: reminders ?? [],
    history: history ?? [],
  });
}

export async function POST(request: NextRequest) {
  const context = await getContext();

  if (!context) {
    return json({ error: "Unauthorised" }, 401);
  }

  const { supabase, user } = context;
  const body = await request.json().catch(() => null);

  const plantId = body?.plant_id;
  const reminderType = body?.reminder_type;
  const dueDate = body?.due_date;

  if (
    typeof plantId !== "string" ||
    !UUID_PATTERN.test(plantId) ||
    typeof reminderType !== "string" ||
    !CARE_TYPES.includes(reminderType) ||
    typeof dueDate !== "string" ||
    !/^\d{4}-\d{2}-\d{2}$/.test(dueDate)
  ) {
    return json({ error: "Invalid reminder details" }, 400);
  }

  const parsedDate = new Date(dueDate);

  if (
    Number.isNaN(parsedDate.getTime()) ||
    parsedDate.toISOString().slice(0, 10) !== dueDate
  ) {
    return json({ error: "Invalid reminder date" }, 400);
  }

  const { data: plant, error: plantError } = await supabase
    .from("user_plants")
    .select("id")
    .eq("id", plantId)
    .eq("user_id", user.id)
    .maybeSingle();

  if (plantError) {
    return json({ error: "Unable to check plant" }, 500);
  }

  if (!plant) {
    return json({ error: "Plant not found" }, 404);
  }

  const { data, error } = await supabase
    .from("plant_reminders")
    .insert({
      plant_id: plantId,
      reminder_type: reminderType,
      due_date: dueDate,
      is_completed: false,
    })
    .select("*")
    .single();

  if (error) {
    return json({ error: "Unable to create reminder" }, 500);
  }

  return json({ reminder: data }, 201);
}

export async function PATCH(request: NextRequest) {
  const context = await getContext();

  if (!context) {
    return json({ error: "Unauthorised" }, 401);
  }

  const { supabase } = context;
  const body = await request.json().catch(() => null);
  const id = body?.id;

  if (
    typeof id !== "string" ||
    !UUID_PATTERN.test(id)
  ) {
    return json({ error: "Invalid reminder ID" }, 400);
  }

  const { data, error } = await supabase.rpc(
    "complete_plant_reminder",
    { p_reminder_id: id }
  );

  if (error) {
    if (
      error.message ===
      "Reminder not found or already completed"
    ) {
      return json({
        error: "Reminder not found or already completed",
      }, 404);
    }

    return json({
      error: "Unable to complete reminder",
    }, 500);
  }

  return json({
    success: true,
    completed_at: data,
  });
}

export async function DELETE(request: NextRequest) {
  const context = await getContext();

  if (!context) {
    return json({ error: "Unauthorised" }, 401);
  }

  const { supabase } = context;
  const id = request.nextUrl.searchParams.get("id");

  if (!id || !UUID_PATTERN.test(id)) {
    return json({ error: "Invalid reminder ID" }, 400);
  }

  const { data, error } = await supabase
    .from("plant_reminders")
    .delete()
    .eq("id", id)
    .eq("is_completed", false)
    .select("id")
    .maybeSingle();

  if (error) {
    return json({ error: "Unable to delete reminder" }, 500);
  }

  if (!data) {
    return json({ error: "Reminder not found" }, 404);
  }

  return json({ success: true });
}
