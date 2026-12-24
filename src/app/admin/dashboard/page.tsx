import {
  getSalesDashboardStatsAction,
  type SalesDashboardStats,
} from "@/actions/orders";
import { AdminDashboardClient } from "@/components/admin-dashboard-client";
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

export default async function AdminDashboardPage() {
  if (!isAppConfigured()) {
    return <AdminDashboardClient initialStats={EMPTY_STATS} />;
  }

  const res = await getSalesDashboardStatsAction();
  return (
    <AdminDashboardClient initialStats={res.success ? res.data : EMPTY_STATS} />
  );
}
