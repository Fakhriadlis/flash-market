import { redirect } from "next/navigation";
import { getMyOrdersAction } from "@/actions/orders";
import { EnvSetupBanner } from "@/components/env-setup-banner";
import { OrdersLiveClient } from "@/components/orders-live-client";
import { getCurrentUser } from "@/lib/auth";
import { isAppConfigured } from "@/lib/env";

export const dynamic = "force-dynamic";

export default async function OrdersPage() {
  if (!isAppConfigured()) {
    return (
      <div className="space-y-4">
        <h1 className="text-2xl font-bold tracking-tight">Pesanan Saya</h1>
        <EnvSetupBanner />
      </div>
    );
  }

  const user = await getCurrentUser();
  if (!user) {
    redirect("/login?next=/orders");
  }

  if (user.role === "ADMIN") {
    redirect("/admin/orders");
  }
  if (user.role === "SELLER") {
    redirect("/seller/orders");
  }

  const ordersResult = await getMyOrdersAction();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Pesanan Saya</h1>
        <p className="text-sm text-muted-foreground">
          Status pesanan diperbarui secara otomatis setiap kali Admin memproses pesanan Anda.
        </p>
      </div>

      {ordersResult.success ? (
        <OrdersLiveClient userId={user.id} initialOrders={ordersResult.data} />
      ) : (
        <div className="rounded-xl border border-destructive/30 bg-destructive/10 p-4 text-sm text-destructive">
          {ordersResult.error}
        </div>
      )}
    </div>
  );
}
