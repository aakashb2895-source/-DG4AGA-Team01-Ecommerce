import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const requiredFields = [
  "label",
  "first_name",
  "last_name",
  "phone",
  "address_line_1",
  "city",
  "postcode",
  "country",
] as const;

const optionalFields = [
  "address_line_2",
  "county",
] as const;

function validateAddress(body: unknown) {
  if (!body || typeof body !== "object") {
    return null;
  }

  const input = body as Record<string, unknown>;
  const address: Record<string, string | null> = {};

  for (const field of requiredFields) {
    const value = input[field];

    if (
      typeof value !== "string" ||
      !value.trim() ||
      value.trim().length > 200
    ) {
      return null;
    }

    address[field] = value.trim();
  }

  for (const field of optionalFields) {
    const value = input[field];

    if (value == null || value === "") {
      address[field] = null;
      continue;
    }

    if (
      typeof value !== "string" ||
      value.trim().length > 200
    ) {
      return null;
    }

    address[field] = value.trim() || null;
  }

  if (
    !/^\+?[0-9 ()-]{7,25}$/.test(address.phone ?? "") ||
    (address.phone ?? "").replace(/\D/g, "").length < 7
  ) {
    return null;
  }

  address.postcode = address.postcode?.toUpperCase() ?? "";

  if (address.country === "United Kingdom") {
    if (
      !/^(GIR\s?0AA|[A-Z]{1,2}\d[A-Z\d]?\s?\d[A-Z]{2})$/
        .test(address.postcode)
    ) {
      return null;
    }
  }

  return address;
}

async function getContext() {
  const supabase = await createClient();

  if (!supabase) return null;

  const { data: { user } } = await supabase.auth.getUser();

  if (!user) return null;

  return { supabase, user };
}

function json(data: unknown, status = 200) {
  return NextResponse.json(data, {
    status,
    headers: {
      "Cache-Control": "private, no-store",
    },
  });
}

export async function GET() {
  const context = await getContext();

  if (!context) {
    return json({ error: "Unauthorised" }, 401);
  }

  const { supabase, user } = context;

  const { data, error } = await supabase
    .from("delivery_addresses")
    .select("*")
    .eq("user_id", user.id)
    .order("is_default", { ascending: false })
    .order("created_at", { ascending: false });

  if (error) {
    return json({ error: "Unable to load addresses" }, 500);
  }

  return json({ addresses: data ?? [] });
}

export async function POST(request: NextRequest) {
  const context = await getContext();

  if (!context) {
    return json({ error: "Unauthorised" }, 401);
  }

  const { supabase, user } = context;

  const body = await request.json().catch(() => null);
  const address = validateAddress(body);

  if (!address) {
    return json({ error: "Invalid address details" }, 400);
  }

  const { count, error: countError } = await supabase
    .from("delivery_addresses")
    .select("id", { count: "exact", head: true })
    .eq("user_id", user.id)
    .eq("is_default", true);

  if (countError) {
    return json({ error: "Unable to check addresses" }, 500);
  }

  const payload = {
    ...address,
    user_id: user.id,
    is_default: count === 0,
  };

  let result = await supabase
    .from("delivery_addresses")
    .insert(payload)
    .select("*")
    .single();

  if (result.error?.code === "23505" && payload.is_default) {
    result = await supabase
      .from("delivery_addresses")
      .insert({ ...payload, is_default: false })
      .select("*")
      .single();
  }

  if (result.error) {
    return json({ error: "Unable to save address" }, 500);
  }

  return json({ address: result.data }, 201);
}

export async function PATCH(request: NextRequest) {
  const context = await getContext();

  if (!context) {
    return json({ error: "Unauthorised" }, 401);
  }

  const { supabase, user } = context;

  const body = await request.json().catch(() => null);
  const id = body?.id;

  if (typeof id !== "string" || !UUID_PATTERN.test(id)) {
    return json({ error: "Invalid address ID" }, 400);
  }

  if (body.action === "set_default") {
    const { data: existing, error: lookupError } = await supabase
      .from("delivery_addresses")
      .select("id")
      .eq("id", id)
      .eq("user_id", user.id)
      .maybeSingle();

    if (lookupError) {
      return json({ error: "Unable to check address" }, 500);
    }

    if (!existing) {
      return json({ error: "Address not found" }, 404);
    }

    const { error } = await supabase.rpc(
      "set_default_delivery_address",
      { p_address_id: id }
    );

    if (error) {
      return json({ error: "Unable to set default address" }, 500);
    }

    return json({ success: true });
  }

  const address = validateAddress(body);

  if (!address) {
    return json({ error: "Invalid address details" }, 400);
  }

  const { data, error } = await supabase
    .from("delivery_addresses")
    .update(address)
    .eq("id", id)
    .eq("user_id", user.id)
    .select("*")
    .maybeSingle();

  if (error) {
    return json({ error: "Unable to update address" }, 500);
  }

  if (!data) {
    return json({ error: "Address not found" }, 404);
  }

  return json({ address: data });
}

export async function DELETE(request: NextRequest) {
  const context = await getContext();

  if (!context) {
    return json({ error: "Unauthorised" }, 401);
  }

  const { supabase } = context;

  const id = request.nextUrl.searchParams.get("id");

  if (!id || !UUID_PATTERN.test(id)) {
    return json({ error: "Invalid address ID" }, 400);
  }

  const { data, error } = await supabase.rpc(
    "delete_delivery_address",
    { p_address_id: id }
  );

  if (error) {
    return json({ error: "Unable to delete address" }, 500);
  }

  if (!data) {
    return json({ error: "Address not found" }, 404);
  }

  return json({ success: true });
}
