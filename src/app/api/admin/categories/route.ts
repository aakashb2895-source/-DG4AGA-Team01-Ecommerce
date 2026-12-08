import {
  requireAdminApi,
  adminResponse,
} from "@/lib/admin/auth";

export const dynamic = "force-dynamic";

export async function GET() {
  const auth = await requireAdminApi();

  if (!auth.ok) return auth.response;

  const { data, error } = await auth.supabase
    .from("categories")
    .select("id,name,created_at")
    .order("name");

  if (error) {
    return adminResponse(
      { error: "Unable to load categories." },
      500
    );
  }

  return adminResponse({ categories: data });
}

export async function POST(request: Request) {
  const auth = await requireAdminApi();

  if (!auth.ok) return auth.response;

  const body = await request.json().catch(() => null);

  const name =
    typeof body?.name === "string"
      ? body.name.trim()
      : "";

  if (name.length < 2 || name.length > 80) {
    return adminResponse(
      { error: "Category name must contain 2–80 characters." },
      400
    );
  }

  const { data, error } = await auth.supabase
    .from("categories")
    .insert({ name })
    .select("id,name,created_at")
    .single();

  if (error?.code === "23505") {
    return adminResponse(
      { error: "Category already exists." },
      409
    );
  }

  if (error) {
    return adminResponse(
      { error: "Unable to create category." },
      500
    );
  }

  return adminResponse({ category: data }, 201);
}

export async function PATCH(request: Request) {
  const auth = await requireAdminApi();

  if (!auth.ok) return auth.response;

  const body = await request.json().catch(() => null);

  const id =
    typeof body?.id === "string" ? body.id : "";

  const name =
    typeof body?.name === "string"
      ? body.name.trim()
      : "";

  const uuidPattern =
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

  if (
    !uuidPattern.test(id) ||
    name.length < 2 ||
    name.length > 80
  ) {
    return adminResponse(
      { error: "Invalid category details." },
      400
    );
  }

  const { data, error } = await auth.supabase
    .from("categories")
    .update({ name })
    .eq("id", id)
    .select("id,name,created_at")
    .maybeSingle();

  if (error?.code === "23505") {
    return adminResponse(
      { error: "Category already exists." },
      409
    );
  }

  if (error) {
    return adminResponse(
      { error: "Unable to update category." },
      500
    );
  }

  if (!data) {
    return adminResponse(
      { error: "Category not found." },
      404
    );
  }

  return adminResponse({ category: data });
}
