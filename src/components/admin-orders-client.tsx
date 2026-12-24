"use client";

import { useCallback, useState } from "react";
import { toast } from "sonner";
import { Card } from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { LiveIndicator } from "@/components/live-indicator";
import {
  OrderStatusBadge,
  PaymentStatusBadge,
} from "@/components/order-status-badge";
import { useRealtimeOrders } from "@/hooks/use-realtime";
import {
  getAllOrdersAction,
  getSellerOrdersAction,
  updateOrderStatusAction,
  type SerializedOrder,
} from "@/actions/orders";
import {
  ALLOWED_ORDER_TRANSITIONS,
  ORDER_STATUS_LABELS,
  type OrderStatusInput,
} from "@/lib/validations";
import { formatRupiah } from "@/lib/pricing";
import type { RealtimeOrderRow } from "@/lib/supabase";

export function AdminOrdersClient({
  initialOrders,
  storeId,
  storeName,
}: {
  initialOrders: SerializedOrder[];
  storeId?: string;
  storeName?: string;
}) {
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  const handleOrderEvent = useCallback(
    (event: "INSERT" | "UPDATE", row: RealtimeOrderRow) => {
      if (event === "INSERT") {
        toast.success(`Pesanan baru masuk: ${row.order_number}`);
        const loader = storeId
          ? getSellerOrdersAction()
          : getAllOrdersAction();
        void loader.then((res) => {
          if (res.success) setOrders(res.data);
        });
      }
    },

    [storeId],
  );

  const { orders, setOrders, status } = useRealtimeOrders({
    initialOrders,
    storeId,
    isAdmin: !storeId,
    onOrderEvent: handleOrderEvent,
  });

  async function handleStatusChange(
    orderId: string,
    nextStatus: OrderStatusInput,
  ) {
    setUpdatingId(orderId);
    const result = await updateOrderStatusAction({
      orderId,
      status: nextStatus,
    });
    setUpdatingId(null);

    if (!result.success) {
      toast.error(result.error);
      return;
    }

    setOrders((prev) =>
      prev.map((o) =>
        o.id === orderId ? { ...o, status: result.data.status } : o,
      ),
    );
    toast.success(
      `Status pesanan diubah menjadi ${ORDER_STATUS_LABELS[result.data.status]}.`,
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-zinc-950">
            {storeName ? `Pesanan Toko — ${storeName}` : "Manajemen Pesanan"}
          </h1>
          <p className="text-sm text-zinc-500">
            Perubahan status langsung terkirim ke layar Pembeli secara real-time.
          </p>
        </div>
        <LiveIndicator status={status} />
      </div>

      <Card className="overflow-hidden rounded-2xl border-0 bg-white py-0 shadow-none">
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>No. Pesanan</TableHead>
                <TableHead>Pembeli</TableHead>
                <TableHead>Item</TableHead>
                <TableHead>Total</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Ubah Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {orders.length === 0 ? (
                <TableRow>
                  <TableCell
                    colSpan={6}
                    className="py-12 text-center text-sm text-muted-foreground"
                  >
                    Belum ada pesanan masuk.
                  </TableCell>
                </TableRow>
              ) : (
                orders.map((order) => {
                  const allowedNext = ALLOWED_ORDER_TRANSITIONS[order.status];
                  const isTerminal = allowedNext.length === 0;
                  return (
                    <TableRow key={order.id}>
                      <TableCell>
                        <p className="font-mono text-xs font-bold">
                          {order.orderNumber}
                        </p>
                        {!storeId && order.storeName ? (
                          <p className="text-[11px] font-medium text-orange-600">
                            {order.storeName}
                          </p>
                        ) : null}
                        <p className="text-[11px] text-muted-foreground">
                          {new Date(order.createdAt).toLocaleString("id-ID", {
                            dateStyle: "short",
                            timeStyle: "short",
                          })}
                        </p>
                      </TableCell>
                      <TableCell>
                        <p className="text-sm font-medium">
                          {order.customerName ?? order.recipientName}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {order.shippingPhone}
                        </p>
                      </TableCell>
                      <TableCell className="max-w-52">
                        <p className="truncate text-xs">
                          {order.items
                            .map((i) => `${i.productName} (×${i.quantity})`)
                            .join(", ")}
                        </p>
                      </TableCell>
                      <TableCell className="font-bold text-orange-500 tabular-nums">
                        {formatRupiah(order.totalAmount)}
                      </TableCell>
                      <TableCell>
                        <div className="flex flex-wrap gap-1.5">
                          <PaymentStatusBadge status={order.paymentStatus} />
                          <OrderStatusBadge status={order.status} />
                        </div>
                      </TableCell>
                      <TableCell className="text-right">
                        {isTerminal ? (
                          <span className="text-xs text-muted-foreground">
                            Final
                          </span>
                        ) : (
                          <Select
                            value={order.status}
                            disabled={updatingId === order.id}
                            onValueChange={(value) => {
                              if (!value || value === order.status) return;
                              void handleStatusChange(
                                order.id,
                                value as OrderStatusInput,
                              );
                            }}
                          >
                            <SelectTrigger className="ml-auto w-36">
                              <SelectValue>
                                {ORDER_STATUS_LABELS[order.status]}
                              </SelectValue>
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value={order.status}>
                                {ORDER_STATUS_LABELS[order.status]}
                              </SelectItem>
                              {allowedNext.map((next) => (
                                <SelectItem key={next} value={next}>
                                  → {ORDER_STATUS_LABELS[next]}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        )}
                      </TableCell>
                    </TableRow>
                  );
                })
              )}
            </TableBody>
          </Table>
        </div>
      </Card>
    </div>
  );
}
