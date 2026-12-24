"use client";

import { useEffect, useState } from "react";
import {
  AlertTriangle,
  Banknote,
  Clock,
  Package,
  ShoppingBag,
} from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { toast } from "sonner";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { LiveIndicator } from "@/components/live-indicator";
import {
  getSalesDashboardStatsAction,
  getSellerDashboardStatsAction,
  type SalesDashboardStats,
} from "@/actions/orders";
import {
  createBrowserSupabaseClient,
  REALTIME_CHANNELS,
  REALTIME_TABLES,
} from "@/lib/supabase";
import { formatRupiah } from "@/lib/pricing";
import type { RealtimeStatus } from "@/hooks/use-realtime";

interface AdminDashboardClientProps {
  initialStats: SalesDashboardStats;
  storeId?: string;
  storeName?: string;
}

export function AdminDashboardClient({
  initialStats,
  storeId,
  storeName,
}: AdminDashboardClientProps) {
  const [stats, setStats] = useState<SalesDashboardStats>(initialStats);
  const [status, setStatus] = useState<RealtimeStatus>(
    process.env.NEXT_PUBLIC_SUPABASE_URL &&
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
      ? "connecting"
      : "offline",
  );

  useEffect(() => {
    setStats(initialStats);
  }, [initialStats]);

  useEffect(() => {
    if (
      !process.env.NEXT_PUBLIC_SUPABASE_URL ||
      !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
    ) {
      return;
    }

    const supabase = createBrowserSupabaseClient();
    const refreshStats = () => {
      const loader = storeId
        ? getSellerDashboardStatsAction()
        : getSalesDashboardStatsAction();
      void loader.then((res) => {
        if (res.success) setStats(res.data);
      });
    };

    const channel = supabase
      .channel(
        storeId
          ? `${REALTIME_CHANNELS.SELLER_ORDERS(storeId)}-dashboard`
          : `${REALTIME_CHANNELS.ADMIN_ORDERS}-dashboard`,
      )
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: REALTIME_TABLES.ORDERS,
          ...(storeId ? { filter: `store_id=eq.${storeId}` } : {}),
        },
        (payload) => {
          if (payload.eventType === "INSERT") {
            toast.success("Pesanan baru masuk!");
          }
          refreshStats();
        },
      )
      .on(
        "postgres_changes",
        {
          event: "UPDATE",
          schema: "public",
          table: REALTIME_TABLES.PRODUCTS,
          ...(storeId ? { filter: `store_id=eq.${storeId}` } : {}),
        },
        () => {
          refreshStats();
        },
      )
      .subscribe((state) => {
        if (state === "SUBSCRIBED") setStatus("live");
        else if (state === "CHANNEL_ERROR" || state === "TIMED_OUT") {
          setStatus("offline");
        }
      });

    return () => {
      supabase.removeChannel(channel);
    };
  }, [storeId]);

  const kpis = [
    {
      label: "Omzet Hari Ini",
      value: formatRupiah(stats.revenueToday),
      sub: "Tidak termasuk pesanan batal",
      icon: Banknote,
      highlight: false,
    },
    {
      label: "Total Transaksi Hari Ini",
      value: `${stats.ordersToday} pesanan`,
      sub: "Update otomatis real-time",
      icon: ShoppingBag,
      highlight: false,
    },
    {
      label: "Menunggu Diproses",
      value: `${stats.pendingOrders}`,
      sub: "Pesanan status PENDING",
      icon: Clock,
      highlight: stats.pendingOrders > 0,
    },
    {
      label: "Produk Aktif / Menipis",
      value: `${stats.activeProducts} / ${stats.lowStockProducts}`,
      sub: "Menipis = sisa stok ≤ 5",
      icon: stats.lowStockProducts > 0 ? AlertTriangle : Package,
      highlight: stats.lowStockProducts > 0,
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-zinc-950">
            {storeName ? `Dashboard Toko — ${storeName}` : "Live Sales Dashboard"}
          </h1>
          <p className="text-sm text-zinc-500">
            {storeName
              ? "Pantau omzet & pesanan toko Anda hari ini (WIB) secara real-time."
              : "Pantau omzet & total transaksi hari ini (WIB) secara real-time."}
          </p>
        </div>
        <LiveIndicator status={status} label="LIVE" />
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {kpis.map((kpi) => {
          const Icon = kpi.icon;
          return (
            <Card
              key={kpi.label}
              className="rounded-2xl border-0 bg-white shadow-none"
            >
              <CardContent className="flex items-start justify-between p-5">
                <div className="space-y-1">
                  <p className="text-xs font-medium text-zinc-500">
                    {kpi.label}
                  </p>
                  <p className="text-2xl font-bold tracking-tight tabular-nums text-zinc-950">
                    {kpi.value}
                  </p>
                  <p className="text-xs text-zinc-500">{kpi.sub}</p>
                </div>
                <span
                  className={
                    kpi.highlight
                      ? "rounded-md border border-orange-200 bg-orange-50 p-2 text-orange-600"
                      : "rounded-md border border-zinc-200 bg-zinc-50 p-2 text-zinc-700"
                  }
                >
                  <Icon className="size-4" />
                </span>
              </CardContent>
            </Card>
          );
        })}
      </div>

      <Card className="rounded-2xl border-0 bg-white shadow-none">
        <CardHeader>
          <CardTitle className="text-base text-zinc-950">
            Grafik Omzet Per Jam (Hari Ini — WIB)
          </CardTitle>
          <CardDescription className="text-zinc-500">
            Diperbarui otomatis via Supabase Realtime setiap ada checkout baru.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="h-80 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={stats.hourlyChart}
                margin={{ top: 8, right: 12, left: 0, bottom: 0 }}
              >
                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                <XAxis
                  dataKey="hour"
                  tick={{ fontSize: 11 }}
                  tickLine={false}
                  axisLine={false}
                  interval={2}
                />
                <YAxis
                  tick={{ fontSize: 11 }}
                  tickLine={false}
                  axisLine={false}
                  tickFormatter={(val: number) =>
                    val >= 1_000_000
                      ? `${(val / 1_000_000).toFixed(1)}jt`
                      : val >= 1_000
                        ? `${Math.round(val / 1_000)}rb`
                        : String(val)
                  }
                />
                <Tooltip
                  formatter={(value) => [
                    formatRupiah(Number(value ?? 0)),
                    "Omzet",
                  ]}
                  contentStyle={{
                    borderRadius: "10px",
                    borderColor: "#e4e4e7",
                    fontSize: "12px",
                  }}
                />
                <Bar
                  dataKey="revenue"
                  fill="#f97316"
                  radius={[4, 4, 0, 0]}
                  maxBarSize={36}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
