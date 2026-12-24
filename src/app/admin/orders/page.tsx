import { getAllOrdersAction } from "@/actions/orders";
import { AdminOrdersClient } from "@/components/admin-orders-client";
import { isAppConfigured } from "@/lib/env";

export const dynamic = "force-dynamic";

export default async function AdminOrdersPage() {
  if (!isAppConfigured()) {
    return <AdminOrdersClient initialOrders={[]} />;
  }

  const res = await getAllOrdersAction();
  return <AdminOrdersClient initialOrders={res.success ? res.data : []} />;
}
