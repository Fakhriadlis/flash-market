"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  CheckCircle2,
  Clock,
  MessageCircle,
  PackageCheck,
  ShoppingBag,
  ShoppingCart,
  Wallet,
  Zap,
} from "lucide-react";
import { toast } from "sonner";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { LiveIndicator } from "@/components/live-indicator";
import {
  OrderStatusBadge,
  OrderStatusStepper,
  PaymentStatusBadge,
} from "@/components/order-status-badge";
import {
  getClientDashboardAction,
  type ClientDashboardData,
} from "@/actions/orders";
import {
  createBrowserSupabaseClient,
  REALTIME_CHANNELS,
  REALTIME_TABLES,
  type RealtimeOrderRow,
} from "@/lib/supabase";
import type { AuthenticatedUser } from "@/lib/auth";
import type { RealtimeStatus } from "@/hooks/use-realtime";
import { formatRupiah } from "@/lib/pricing";
import { ORDER_STATUS_LABELS, type OrderStatusInput } from "@/lib/validations";
import { cn } from "@/lib/utils";

interface ClientDashboardLiveProps {
  user: AuthenticatedUser;
  initialData: ClientDashboardData;
}

const STATUS_BAR_STYLES: Record<OrderStatusInput, string> = {
  PENDING: "bg-zinc-400",
  PROCESSING: "bg-orange-400",
  SHIPPED: "bg-orange-500",
  COMPLETED: "bg-emerald-500",
  CANCELLED: "bg-rose-500",
};

const STATUS_ORDER: OrderStatusInput[] = [
  "PENDING",
  "PROCESSING",
  "SHIPPED",
  "COMPLETED",
  "CANCELLED",
];

export function ClientDashboardLive({
  user,
  initialData,
}: ClientDashboardLiveProps) {
  const [data, setData] = useState<ClientDashboardData>(initialData);
  const [status, setStatus] = useState<RealtimeStatus>(
    process.env.NEXT_PUBLIC_SUPABASE_URL &&
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
      ? "connecting"
      : "offline",
  );

  useEffect(() => {
    setData(initialData);
  }, [initialData]);

  useEffect(() => {
    if (
      !process.env.NEXT_PUBLIC_SUPABASE_URL ||
      !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
    ) {
      return;
    }

    const supabase = createBrowserSupabaseClient();
    const channel = supabase
      .channel(`${REALTIME_CHANNELS.ORDER_STATUS(user.id)}-dashboard`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: REALTIME_TABLES.ORDERS,
          filter: `user_id=eq.${user.id}`,
        },
        (payload) => {
          if (payload.eventType === "UPDATE") {
            const row = payload.new as RealtimeOrderRow;
            toast.info(
              `Status pesanan ${row.order_number} berubah menjadi ${ORDER_STATUS_LABELS[row.status]}`,
            );
          }
          void getClientDashboardAction().then((res) => {
            if (res.success) setData(res.data);
          });
        },
      )
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: REALTIME_TABLES.MESSAGES,
          filter: `room_id=eq.${user.id}`,
        },
        () => {
          void getClientDashboardAction().then((res) => {
            if (res.success) setData(res.data);
          });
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
  }, [user.id]);

  const initials = user.name
    .split(" ")
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("");

  const kpis = [
    {
      label: "Total Belanja",
      value: formatRupiah(data.totalSpent),
      sub: "Pesanan aktif & selesai",
      icon: Wallet,
    },
    {
      label: "Total Pesanan",
      value: `${data.totalOrders}`,
      sub: `${data.completedOrders} pesanan selesai`,
      icon: ShoppingBag,
    },
    {
      label: "Pesanan Berjalan",
      value: `${data.activeOrders}`,
      sub: "Menunggu, diproses, atau dikirim",
      icon: Clock,
    },
    {
      label: "Isi Keranjang",
      value: `${data.cartItemCount} item`,
      sub:
        data.unreadAdminMessages > 0
          ? `${data.unreadAdminMessages} pesan baru dari Admin`
          : "Siap checkout aman",
      icon: ShoppingCart,
    },
  ];

  return (
    <div className="space-y-6">
      <Card className="rounded-2xl border-0 bg-[#F5F5F7] p-6 sm:p-8">
        <div className="flex flex-col justify-between gap-5 lg:flex-row lg:items-center">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <LiveIndicator status={status} label="LIVE" />
              <Badge
                variant="outline"
                className="rounded-full border-zinc-200 bg-white text-[#1D1D1F]"
              >
                Akun Pembeli
              </Badge>
            </div>
            <h1 className="text-2xl font-bold tracking-tight text-[#1D1D1F] sm:text-3xl">
              Halo, {user.name}
            </h1>
            <p className="max-w-xl text-sm text-zinc-500">
              Pantau ringkasan belanja, lacak pengiriman secara real-time, dan
              kelola keranjang Anda dari satu tempat.
            </p>
          </div>

          <div className="flex flex-wrap gap-2.5">
            <Link
              href="/"
              className={cn(
                buttonVariants({ size: "lg" }),
                "h-10 gap-2 rounded-full bg-orange-500 px-5 text-white hover:bg-orange-600",
              )}
            >
              <Zap className="size-4 fill-current" />
              Belanja Flash Sale
            </Link>
            <Link
              href="/cart"
              className={cn(
                buttonVariants({ variant: "outline", size: "lg" }),
                "h-10 gap-2 rounded-full border-zinc-200 bg-white px-5 text-[#1D1D1F] hover:bg-zinc-50",
              )}
            >
              <ShoppingCart className="size-4" />
              Keranjang ({data.cartItemCount})
            </Link>
          </div>
        </div>
      </Card>

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {kpis.map((kpi) => {
          const Icon = kpi.icon;
          return (
            <Card
              key={kpi.label}
              className="rounded-2xl border-0 bg-[#F5F5F7] shadow-none"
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
                <span className="rounded-md border border-zinc-200 bg-zinc-50 p-2 text-zinc-700">
                  <Icon className="size-4" />
                </span>
              </CardContent>
            </Card>
          );
        })}
      </section>

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="rounded-lg border-zinc-200 bg-white shadow-none lg:col-span-2">
          <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0">
            <div>
              <CardTitle className="text-base text-zinc-950">
                Pesanan Terbaru (Live Tracking)
              </CardTitle>
              <CardDescription className="text-zinc-500">
                Status berubah otomatis saat Admin memperbarui pengiriman.
              </CardDescription>
            </div>
            <Link
              href="/orders"
              className={cn(
                buttonVariants({ variant: "ghost", size: "sm" }),
                "gap-1 rounded-md text-orange-600 hover:bg-orange-50 hover:text-orange-700",
              )}
            >
              Lihat Semua
              <ArrowRight className="size-3.5" />
            </Link>
          </CardHeader>
          <CardContent>
            {data.recentOrders.length === 0 ? (
              <div className="rounded-lg border border-dashed border-zinc-300 bg-zinc-50 px-6 py-14 text-center">
                <PackageCheck className="mx-auto mb-2.5 size-9 text-zinc-300" />
                <p className="text-sm font-semibold text-zinc-950">
                  Belum ada pesanan
                </p>
                <p className="mt-1 text-xs text-zinc-500">
                  Setelah checkout, status pengiriman Anda akan tampil live di
                  sini.
                </p>
                <Link
                  href="/"
                  className={cn(
                    buttonVariants({ size: "sm" }),
                    "mt-4 rounded-md bg-orange-500 text-white hover:bg-orange-600",
                  )}
                >
                  Cari Promo Flash Sale
                </Link>
              </div>
            ) : (
              <div className="space-y-4">
                {data.recentOrders.map((order) => (
                  <div
                    key={order.id}
                    className="space-y-3 rounded-lg border border-zinc-200 bg-zinc-50/50 p-4"
                  >
                    <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="font-mono text-sm font-bold text-zinc-950">
                            {order.orderNumber}
                          </p>
                          {order.storeName ? (
                            <span className="rounded-md border border-zinc-200 bg-white px-2 py-0.5 text-[11px] font-medium text-zinc-700">
                              {order.storeName}
                            </span>
                          ) : null}
                        </div>
                        <p className="text-xs text-zinc-500">
                          {new Date(order.createdAt).toLocaleString("id-ID", {
                            dateStyle: "medium",
                            timeStyle: "short",
                          })}
                        </p>
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-bold tabular-nums text-orange-500">
                          {formatRupiah(order.totalAmount)}
                        </span>
                        <PaymentStatusBadge status={order.paymentStatus} />
                        <OrderStatusBadge status={order.status} />
                      </div>
                    </div>

                    <OrderStatusStepper status={order.status} />

                    <p className="truncate text-xs text-zinc-500">
                      {order.items
                        .map((item) => `${item.productName} ×${item.quantity}`)
                        .join(" · ")}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <div className="space-y-6">
          <Card className="rounded-lg border-zinc-200 bg-white shadow-none">
            <CardHeader>
              <CardTitle className="text-base text-zinc-950">
                Ringkasan Status
              </CardTitle>
              <CardDescription className="text-zinc-500">
                Distribusi seluruh pesanan akun Anda.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              {STATUS_ORDER.map((key) => {
                const count = data.statusBreakdown[key];
                const percent =
                  data.totalOrders > 0
                    ? Math.round((count / data.totalOrders) * 100)
                    : 0;
                return (
                  <div key={key} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-medium text-zinc-950">
                        {ORDER_STATUS_LABELS[key]}
                      </span>
                      <span className="tabular-nums text-zinc-500">
                        {count} ({percent}%)
                      </span>
                    </div>
                    <div className="h-1.5 w-full overflow-hidden rounded-sm bg-zinc-100">
                      <div
                        className={cn(
                          "h-full transition-all duration-500",
                          STATUS_BAR_STYLES[key],
                        )}
                        style={{ width: `${percent}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </CardContent>
          </Card>

          <Card className="rounded-lg border-zinc-200 bg-white shadow-none">
            <CardHeader>
              <CardTitle className="text-base text-zinc-950">
                Profil & Aksi Cepat
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center gap-3">
                <Avatar className="size-10 rounded-md">
                  <AvatarFallback className="rounded-md bg-zinc-100 text-sm font-bold text-zinc-950">
                    {initials}
                  </AvatarFallback>
                </Avatar>
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-zinc-950">
                    {user.name}
                  </p>
                  <p className="truncate text-xs text-zinc-500">{user.email}</p>
                </div>
              </div>

              <Separator className="bg-zinc-200" />

              <div className="flex flex-col gap-2">
                <Link
                  href="/"
                  className={cn(
                    buttonVariants({ variant: "outline", size: "sm" }),
                    "justify-between rounded-md border-zinc-200 bg-white text-zinc-950 hover:border-zinc-300 hover:bg-zinc-50",
                  )}
                >
                  <span className="flex items-center gap-2">
                    <Zap className="size-4 text-orange-500" />
                    Katalog Flash Sale
                  </span>
                  <ArrowRight className="size-3.5 text-zinc-400" />
                </Link>
                <Link
                  href="/cart"
                  className={cn(
                    buttonVariants({ variant: "outline", size: "sm" }),
                    "justify-between rounded-md border-zinc-200 bg-white text-zinc-950 hover:border-zinc-300 hover:bg-zinc-50",
                  )}
                >
                  <span className="flex items-center gap-2">
                    <ShoppingCart className="size-4 text-orange-500" />
                    Keranjang Belanja
                  </span>
                  <Badge
                    variant="secondary"
                    className="rounded-md tabular-nums"
                  >
                    {data.cartItemCount}
                  </Badge>
                </Link>
                <Link
                  href="/orders"
                  className={cn(
                    buttonVariants({ variant: "outline", size: "sm" }),
                    "justify-between rounded-md border-zinc-200 bg-white text-zinc-950 hover:border-zinc-300 hover:bg-zinc-50",
                  )}
                >
                  <span className="flex items-center gap-2">
                    <CheckCircle2 className="size-4 text-emerald-600" />
                    Riwayat & Lacak Pesanan
                  </span>
                  <ArrowRight className="size-3.5 text-zinc-400" />
                </Link>
              </div>

              <div className="flex items-start gap-2.5 rounded-md border border-zinc-200 bg-zinc-50 p-3 text-xs text-zinc-500">
                <MessageCircle className="mt-0.5 size-4 shrink-0 text-orange-500" />
                <span>
                  Butuh bantuan soal pesanan? Klik tombol{" "}
                  <strong className="text-zinc-950">Chat Admin</strong> di pojok
                  kanan bawah untuk terhubung real-time.
                  {data.unreadAdminMessages > 0 ? (
                    <span className="mt-1 block font-semibold text-orange-500">
                      Ada {data.unreadAdminMessages} balasan belum dibaca.
                    </span>
                  ) : null}
                </span>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
