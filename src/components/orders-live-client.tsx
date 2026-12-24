"use client";

import { useCallback, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { CreditCard, PackageCheck, Store, XCircle } from "lucide-react";
import { toast } from "sonner";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { Button, buttonVariants } from "@/components/ui/button";
import { LiveIndicator } from "@/components/live-indicator";
import {
  OrderStatusBadge,
  OrderStatusStepper,
  PaymentStatusBadge,
} from "@/components/order-status-badge";
import { useRealtimeOrders } from "@/hooks/use-realtime";
import { formatRupiah } from "@/lib/pricing";
import { openMidtransSnap } from "@/lib/midtrans-client";
import { ORDER_STATUS_LABELS, PAYMENT_STATUS_LABELS } from "@/lib/validations";
import {
  cancelUnpaidOrderAction,
  retryOrderPaymentAction,
  type SerializedOrder,
} from "@/actions/orders";
import type { RealtimeOrderRow } from "@/lib/supabase";
import { cn } from "@/lib/utils";

interface OrdersLiveClientProps {
  userId: string;
  initialOrders: SerializedOrder[];
}

export function OrdersLiveClient({
  userId,
  initialOrders,
}: OrdersLiveClientProps) {
  const router = useRouter();
  const [busyOrderId, setBusyOrderId] = useState<string | null>(null);

  const handleOrderEvent = useCallback(
    (event: "INSERT" | "UPDATE", row: RealtimeOrderRow) => {
      if (event === "UPDATE") {
        toast.info(
          `Pesanan ${row.order_number}: ${ORDER_STATUS_LABELS[row.status]} · ${PAYMENT_STATUS_LABELS[row.payment_status]}`,
        );
      }
    },
    [],
  );

  const { orders, setOrders, status } = useRealtimeOrders({
    initialOrders,
    userId,
    onOrderEvent: handleOrderEvent,
  });

  async function handlePayNow(order: SerializedOrder) {
    setBusyOrderId(order.id);
    const res = await retryOrderPaymentAction(order.id);
    setBusyOrderId(null);

    if (!res.success) {
      toast.error(res.error);
      return;
    }

    await openMidtransSnap({
      snapToken: res.data.snapToken,
      paymentUrl: res.data.paymentUrl,
      onSuccess: () => {
        toast.success("Pembayaran berhasil.");
        router.refresh();
      },
      onPending: () => {
        toast.info("Menunggu konfirmasi pembayaran...");
        router.refresh();
      },
      onError: () => {
        toast.error("Pembayaran gagal. Silakan coba lagi.");
      },
    });
  }

  async function handleCancelOrder(orderId: string) {
    setBusyOrderId(orderId);
    const res = await cancelUnpaidOrderAction(orderId);
    setBusyOrderId(null);

    if (!res.success) {
      toast.error(res.error);
      return;
    }

    setOrders((prev) =>
      prev.map((o) =>
        o.id === orderId
          ? { ...o, status: "CANCELLED", paymentStatus: "FAILED" }
          : o,
      ),
    );
    toast.success("Pesanan dibatalkan dan stok produk telah dikembalikan.");
    router.refresh();
  }

  if (orders.length === 0) {
    return (
      <div className="space-y-4">
        <div className="flex justify-end">
          <LiveIndicator status={status} label="LIVE" />
        </div>
        <div className="rounded-lg border border-dashed border-zinc-300 bg-white px-6 py-20 text-center">
          <PackageCheck className="mx-auto mb-3 size-11 text-zinc-300" />
          <h2 className="text-lg font-semibold text-zinc-950">
            Belum ada pesanan
          </h2>
          <p className="mt-1 text-sm text-zinc-500">
            Pesanan Anda akan muncul di sini dan statusnya terupdate otomatis.
          </p>
          <Link
            href="/"
            className={cn(
              buttonVariants(),
              "mt-5 rounded-md bg-orange-500 text-white hover:bg-orange-600",
            )}
          >
            Mulai Belanja
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-end">
        <LiveIndicator status={status} label="LIVE" />
      </div>

      {orders.map((order) => (
        <Card
          key={order.id}
          className="rounded-2xl border border-zinc-200/80 bg-white shadow-none"
        >
          <CardHeader className="flex flex-col gap-3 pb-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <p className="font-mono text-sm font-bold text-zinc-950">
                  {order.orderNumber}
                </p>
                {order.storeName && order.storeSlug ? (
                  <Link
                    href={`/stores/${order.storeSlug}`}
                    className="inline-flex items-center gap-1 rounded-md border border-zinc-200 bg-zinc-50 px-2 py-0.5 text-[11px] font-medium text-zinc-700 hover:border-zinc-300 hover:text-zinc-950"
                  >
                    <Store className="size-3 text-zinc-400" />
                    {order.storeName}
                  </Link>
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
              <PaymentStatusBadge status={order.paymentStatus} />
              <OrderStatusBadge status={order.status} />
            </div>
          </CardHeader>

          <CardContent className="space-y-5">
            <OrderStatusStepper status={order.status} />

            <Separator className="bg-zinc-200" />

            <div className="space-y-2">
              {order.items.map((item) => (
                <div
                  key={item.id}
                  className="flex items-center justify-between text-sm"
                >
                  <div>
                    <span className="font-medium text-zinc-950">
                      {item.productName}
                    </span>
                    <span className="ml-2 text-xs tabular-nums text-zinc-500">
                      × {item.quantity} ({formatRupiah(item.unitPrice)})
                    </span>
                  </div>
                  <span className="font-semibold tabular-nums text-zinc-950">
                    {formatRupiah(item.subtotal)}
                  </span>
                </div>
              ))}
            </div>

            <Separator className="bg-zinc-200" />

            <div className="flex flex-col justify-between gap-3 text-sm sm:flex-row sm:items-end">
              <div className="text-xs text-zinc-500">
                <p className="font-medium text-zinc-950">
                  {order.recipientName} · {order.shippingPhone}
                </p>
                <p>{order.shippingAddress}</p>
                {order.notes ? (
                  <p className="mt-0.5 italic">Catatan: {order.notes}</p>
                ) : null}
              </div>
              <div className="flex flex-col items-end gap-2">
                <div className="text-right">
                  <p className="text-xs text-zinc-500">Total Pesanan</p>
                  <p className="text-lg font-bold tabular-nums text-orange-500">
                    {formatRupiah(order.totalAmount)}
                  </p>
                </div>

                {order.paymentStatus === "UNPAID" &&
                order.status === "PENDING" ? (
                  <div className="flex flex-wrap items-center gap-2">
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={busyOrderId === order.id}
                      onClick={() => handleCancelOrder(order.id)}
                      className="gap-1.5 rounded-full border-zinc-200 text-rose-600 hover:border-rose-200 hover:bg-rose-50 hover:text-rose-700"
                    >
                      <XCircle className="size-3.5" />
                      Batalkan
                    </Button>
                    <Button
                      size="sm"
                      disabled={busyOrderId === order.id}
                      onClick={() => handlePayNow(order)}
                      className="gap-1.5 rounded-full bg-orange-500 px-4 text-white hover:bg-orange-600"
                    >
                      <CreditCard className="size-3.5" />
                      {busyOrderId === order.id
                        ? "Memuat..."
                        : "Bayar Sekarang"}
                    </Button>
                  </div>
                ) : null}
              </div>
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
