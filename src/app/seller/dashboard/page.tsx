import {
  getSellerDashboardStatsAction,
  type SalesDashboardStats,
} from "@/actions/orders";
import { AdminDashboardClient } from "@/components/admin-dashboard-client";
import { getCurrentUser } from "@/lib/auth";
import { isAppConfigured } from "@/lib/env";

export const dynamic = "force-dynamic";

const EMPTY_STATS: SalesDashboardStats = {
  revenueToday: 0,
  ordersToday: 0,
  pendingOrders: 0,
  activeProducts: 0,
  lowStockProducts: 0,
  hourlyChart: Array.from({ length: 24 }, (_, hour) => ({
    hour: `${String(hour).padStart(2, "0")}:00`,
    revenue: 0,
    orders: 0,
  })),
};

export default async function SellerDashboardPage() {
  if (!isAppConfigured()) {
    return <AdminDashboardClient initialStats={EMPTY_STATS} />;
  }

  const [user, res] = await Promise.all([
    getCurrentUser(),
    getSellerDashboardStatsAction(),
  ]);

  return (
    <AdminDashboardClient
      initialStats={res.success ? res.data : EMPTY_STATS}
      storeId={user?.store?.id}
      storeName={user?.store?.name}
    />
  );
}
