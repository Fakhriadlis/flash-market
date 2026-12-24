import { getSellerOrdersAction } from "@/actions/orders";
import { AdminOrdersClient } from "@/components/admin-orders-client";
import { getCurrentUser } from "@/lib/auth";
import { isAppConfigured } from "@/lib/env";

export const dynamic = "force-dynamic";

export default async function SellerOrdersPage() {
  if (!isAppConfigured()) {
    return <AdminOrdersClient initialOrders={[]} />;
  }

  const [user, res] = await Promise.all([
    getCurrentUser(),
    getSellerOrdersAction(),
  ]);

  return (
    <AdminOrdersClient
      initialOrders={res.success ? res.data : []}
      storeId={user?.store?.id}
      storeName={user?.store?.name}
    />
  );
}
