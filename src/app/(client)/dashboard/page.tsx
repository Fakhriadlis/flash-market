import { redirect } from "next/navigation";
import { getClientDashboardAction } from "@/actions/orders";
import { ClientDashboardLive } from "@/components/client-dashboard-live";
import { EnvSetupBanner } from "@/components/env-setup-banner";
import { getCurrentUser } from "@/lib/auth";
import { isAppConfigured } from "@/lib/env";

export const dynamic = "force-dynamic";

export default async function ClientDashboardPage() {
  if (!isAppConfigured()) {
    return (
      <div className="space-y-4">
        <h1 className="text-2xl font-bold tracking-tight">Dashboard Akun</h1>
        <EnvSetupBanner />
      </div>
    );
  }

  const user = await getCurrentUser();
  if (!user) {
    redirect("/login?next=/dashboard");
  }

  if (user.role === "ADMIN") {
    redirect("/admin/dashboard");
  }
  if (user.role === "SELLER") {
    redirect("/seller/dashboard");
  }

  const dashboardResult = await getClientDashboardAction();

  if (!dashboardResult.success) {
    return (
      <div className="space-y-4">
        <h1 className="text-2xl font-bold tracking-tight">Dashboard Akun</h1>
        <div className="rounded-xl border border-destructive/30 bg-destructive/10 p-4 text-sm text-destructive">
          {dashboardResult.error}
        </div>
      </div>
    );
  }

  return (
    <ClientDashboardLive user={user} initialData={dashboardResult.data} />
  );
}
