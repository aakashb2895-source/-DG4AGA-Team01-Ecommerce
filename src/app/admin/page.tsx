import { requireAdmin } from "@/lib/auth/server";
import AdminDashboard from "./admin-dashboard";

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  const { user } = await requireAdmin();

  return (
    <AdminDashboard email={user.email ?? ""} />
  );
}
