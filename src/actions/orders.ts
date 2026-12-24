"use server";

import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import {
  AuthError,
  requireAdmin,
  requireClient,
  requireSeller,
  requireSellerOrAdmin,
} from "@/lib/auth";
import { toNumber } from "@/lib/pricing";
import {
  fail,
  formatZodError,
  ok,
  type ActionResult,
} from "@/lib/action-result";
import {
  ALLOWED_ORDER_TRANSITIONS,
  ORDER_STATUS_LABELS,
  updateOrderStatusSchema,
  uuidSchema,
  type OrderStatusInput,
  type PaymentStatusInput,
  type UpdateOrderStatusInput,
} from "@/lib/validations";
import {
  createSnapTransaction,
  getMidtransTransactionStatus,
  isMidtransConfigured,
} from "@/lib/midtrans";
import { applyMidtransStatusUpdate } from "@/lib/midtrans-sync";

export interface SerializedOrderItem {
  id: string;
  productId: string;
  productName: string;
  unitPrice: number;
  quantity: number;
  subtotal: number;
}

export interface SerializedOrder {
  id: string;
  orderNumber: string;
  paymentGroupId: string | null;
  userId: string;
  storeId: string | null;
  storeName?: string | null;
  storeSlug?: string | null;
  customerName?: string;
  customerEmail?: string;
  status: OrderStatusInput;
  paymentStatus: PaymentStatusInput;
  paymentMethod: string | null;
  snapToken: string | null;
  paymentUrl: string | null;
  paidAt: string | null;
  totalAmount: number;
  recipientName: string;
  shippingPhone: string;
  shippingAddress: string;
  notes: string | null;
  createdAt: string;
  updatedAt: string;
  items: SerializedOrderItem[];
}

export interface SalesDashboardStats {
  revenueToday: number;
  ordersToday: number;
  pendingOrders: number;
  activeProducts: number;
  lowStockProducts: number;
  storeCount?: number;
  hourlyChart: Array<{
    hour: string;
    revenue: number;
    orders: number;
  }>;
}

export interface ClientDashboardData {
  totalSpent: number;
  totalOrders: number;
  activeOrders: number;
  completedOrders: number;
  cartItemCount: number;
  unreadAdminMessages: number;
  statusBreakdown: Record<OrderStatusInput, number>;
  recentOrders: SerializedOrder[];
}

class OrderDomainError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "OrderDomainError";
  }
}

function serializeOrderRow(order: {
  id: string;
  orderNumber: string;
  paymentGroupId: string | null;
  userId: string;
  storeId: string | null;
  store?: { name: string; slug: string } | null;
  user?: { name: string; email: string } | null;
  status: OrderStatusInput;
  paymentStatus: PaymentStatusInput;
  paymentMethod: string | null;
  snapToken: string | null;
  paymentUrl: string | null;
  paidAt: Date | null;
  totalAmount: { toNumber(): number };
  recipientName: string;
  shippingPhone: string;
  shippingAddress: string;
  notes: string | null;
  createdAt: Date;
  updatedAt: Date;
  items: Array<{
    id: string;
    productId: string;
    productName: string;
    unitPrice: { toNumber(): number };
    quantity: number;
    subtotal: { toNumber(): number };
  }>;
}): SerializedOrder {
  return {
    id: order.id,
    orderNumber: order.orderNumber,
    paymentGroupId: order.paymentGroupId,
    userId: order.userId,
    storeId: order.storeId,
    storeName: order.store?.name ?? null,
    storeSlug: order.store?.slug ?? null,
    customerName: order.user?.name,
    customerEmail: order.user?.email,
    status: order.status,
    paymentStatus: order.paymentStatus,
    paymentMethod: order.paymentMethod,
    snapToken: order.snapToken,
    paymentUrl: order.paymentUrl,
    paidAt: order.paidAt?.toISOString() ?? null,
    totalAmount: toNumber(order.totalAmount as never),
    recipientName: order.recipientName,
    shippingPhone: order.shippingPhone,
    shippingAddress: order.shippingAddress,
    notes: order.notes,
    createdAt: order.createdAt.toISOString(),
    updatedAt: order.updatedAt.toISOString(),
    items: order.items.map((item) => ({
      id: item.id,
      productId: item.productId,
      productName: item.productName,
      unitPrice: toNumber(item.unitPrice as never),
      quantity: item.quantity,
      subtotal: toNumber(item.subtotal as never),
    })),
  };
}

export async function getMyOrdersAction(): Promise<
  ActionResult<SerializedOrder[]>
> {
  try {
    const user = await requireClient();
    let orders = await db.order.findMany({
      where: { userId: user.id },
      include: {
        items: true,
        store: { select: { name: true, slug: true } },
      },
      orderBy: { createdAt: "desc" },
    });

    if (isMidtransConfigured()) {
      const checkedKeys = new Set<string>();
      const unpaidTargets = orders.filter(
        (o) =>
          o.paymentStatus === "UNPAID" &&
          o.status !== "CANCELLED" &&
          Boolean(o.snapToken),
      );

      let anyUpdated = false;
      await Promise.all(
        unpaidTargets.map(async (order) => {
          const midtransId = order.paymentGroupId ?? order.orderNumber;
          if (checkedKeys.has(midtransId)) return;
          checkedKeys.add(midtransId);

          const statusRes = await getMidtransTransactionStatus(midtransId);
          if (statusRes?.transaction_status) {
            const updated = await applyMidtransStatusUpdate({
              midtransOrderId: midtransId,
              transactionStatus: statusRes.transaction_status,
              fraudStatus: statusRes.fraud_status,
              paymentType: statusRes.payment_type,
            });
            if (updated) anyUpdated = true;
          }
        }),
      );

      if (anyUpdated) {
        orders = await db.order.findMany({
          where: { userId: user.id },
          include: {
            items: true,
            store: { select: { name: true, slug: true } },
          },
          orderBy: { createdAt: "desc" },
        });
      }
    }

    return ok(orders.map(serializeOrderRow));
  } catch (err) {
    if (err instanceof AuthError) return fail(err.message);
    console.error("[getMyOrdersAction]", err);
    return fail("Gagal memuat riwayat pesanan.");
  }
}

export async function getSellerOrdersAction(): Promise<
  ActionResult<SerializedOrder[]>
> {
  try {
    const user = await requireSeller();
    const orders = await db.order.findMany({
      where: { storeId: user.store.id },
      include: {
        items: true,
        store: { select: { name: true, slug: true } },
        user: { select: { name: true, email: true } },
      },
      orderBy: { createdAt: "desc" },
    });

    return ok(orders.map(serializeOrderRow));
  } catch (err) {
    if (err instanceof AuthError) return fail(err.message);
    console.error("[getSellerOrdersAction]", err);
    return fail("Gagal memuat pesanan toko.");
  }
}

export async function getAllOrdersAction(): Promise<
  ActionResult<SerializedOrder[]>
> {
  try {
    await requireAdmin();
    const orders = await db.order.findMany({
      include: {
        items: true,
        store: { select: { name: true, slug: true } },
        user: { select: { name: true, email: true } },
      },
      orderBy: { createdAt: "desc" },
    });

    return ok(orders.map(serializeOrderRow));
  } catch (err) {
    if (err instanceof AuthError) return fail(err.message);
    console.error("[getAllOrdersAction]", err);
    return fail("Gagal memuat daftar pesanan.");
  }
}

export async function updateOrderStatusAction(
  input: UpdateOrderStatusInput,
): Promise<ActionResult<{ orderId: string; status: OrderStatusInput }>> {
  const parsed = updateOrderStatusSchema.safeParse(input);
  if (!parsed.success) {
    return formatZodError(parsed.error);
  }

  try {
    const user = await requireSellerOrAdmin();
    const { orderId, status: nextStatus } = parsed.data;

    const updated = await db.$transaction(async (tx) => {
      const existing = await tx.order.findUnique({
        where: { id: orderId },
        include: {
          items: {
            orderBy: { productId: "asc" },
          },
        },
      });

      if (!existing) {
        throw new OrderDomainError("Pesanan tidak ditemukan.");
      }

      if (user.role === "SELLER" && existing.storeId !== user.store?.id) {
        throw new OrderDomainError(
          "Anda hanya dapat memperbarui pesanan milik toko Anda sendiri.",
        );
      }

      if (existing.status === nextStatus) {
        return { orderId: existing.id, status: existing.status };
      }

      const allowedNext = ALLOWED_ORDER_TRANSITIONS[existing.status];
      if (!allowedNext.includes(nextStatus)) {
        throw new OrderDomainError(
          `Status pesanan tidak dapat diubah dari ${ORDER_STATUS_LABELS[existing.status]} ke ${ORDER_STATUS_LABELS[nextStatus]}.`,
        );
      }

      const statusUpdate = await tx.order.updateMany({
        where: {
          id: orderId,
          status: existing.status,
        },
        data: {
          status: nextStatus,
        },
      });

      if (statusUpdate.count === 0) {
        throw new OrderDomainError(
          "Status pesanan baru saja diubah oleh pengguna lain. Silakan muat ulang.",
        );
      }

      if (nextStatus === "CANCELLED") {
        for (const item of existing.items) {
          await tx.product.update({
            where: { id: item.productId },
            data: {
              stock: { increment: item.quantity },
            },
          });
        }
      }

      return { orderId: existing.id, status: nextStatus };
    });

    revalidatePath("/dashboard");
    revalidatePath("/orders");
    revalidatePath("/seller/orders");
    revalidatePath("/seller/dashboard");
    revalidatePath("/seller/products");
    revalidatePath("/admin/orders");
    revalidatePath("/admin/dashboard");
    revalidatePath("/admin/products");
    revalidatePath("/");

    return ok(updated);
  } catch (err) {
    if (err instanceof AuthError || err instanceof OrderDomainError) {
      return fail(err.message);
    }
    console.error("[updateOrderStatusAction]", err);
    return fail("Gagal memperbarui status pesanan.");
  }
}

async function computeSalesStats(storeId?: string): Promise<SalesDashboardStats> {
  const WIB_OFFSET_MS = 7 * 60 * 60 * 1000;
  const nowUtc = Date.now();
  const nowWib = new Date(nowUtc + WIB_OFFSET_MS);
  const startOfTodayWibAsUtc =
    Date.UTC(nowWib.getUTCFullYear(), nowWib.getUTCMonth(), nowWib.getUTCDate()) -
    WIB_OFFSET_MS;
  const startOfToday = new Date(startOfTodayWibAsUtc);

  const [todayOrders, pendingOrders, activeProducts, lowStockProducts, storeCount] =
    await Promise.all([
      db.order.findMany({
        where: {
          ...(storeId ? { storeId } : {}),
          createdAt: { gte: startOfToday },
          status: { not: "CANCELLED" },
        },
        select: {
          totalAmount: true,
          createdAt: true,
        },
      }),
      db.order.count({
        where: {
          ...(storeId ? { storeId } : {}),
          status: "PENDING",
        },
      }),
      db.product.count({
        where: {
          ...(storeId ? { storeId } : {}),
          isActive: true,
        },
      }),
      db.product.count({
        where: {
          ...(storeId ? { storeId } : {}),
          isActive: true,
          stock: { lte: 5 },
        },
      }),
      storeId ? Promise.resolve(undefined) : db.store.count({ where: { isActive: true } }),
    ]);

  const buckets = Array.from({ length: 24 }, (_, hour) => ({
    hour: `${String(hour).padStart(2, "0")}:00`,
    revenue: 0,
    orders: 0,
  }));

  let revenueToday = 0;
  for (const order of todayOrders) {
    const amount = toNumber(order.totalAmount);
    revenueToday += amount;
    const orderWibHour = new Date(
      order.createdAt.getTime() + WIB_OFFSET_MS,
    ).getUTCHours();
    buckets[orderWibHour].revenue += amount;
    buckets[orderWibHour].orders += 1;
  }

  return {
    revenueToday,
    ordersToday: todayOrders.length,
    pendingOrders,
    activeProducts,
    lowStockProducts,
    storeCount,
    hourlyChart: buckets,
  };
}

export async function getSalesDashboardStatsAction(): Promise<
  ActionResult<SalesDashboardStats>
> {
  try {
    await requireAdmin();
    return ok(await computeSalesStats());
  } catch (err) {
    if (err instanceof AuthError) return fail(err.message);
    console.error("[getSalesDashboardStatsAction]", err);
    return fail("Gagal memuat statistik dashboard.");
  }
}

export async function getSellerDashboardStatsAction(): Promise<
  ActionResult<SalesDashboardStats>
> {
  try {
    const user = await requireSeller();
    return ok(await computeSalesStats(user.store.id));
  } catch (err) {
    if (err instanceof AuthError) return fail(err.message);
    console.error("[getSellerDashboardStatsAction]", err);
    return fail("Gagal memuat statistik toko.");
  }
}

export async function getClientDashboardAction(): Promise<
  ActionResult<ClientDashboardData>
> {
  try {
    const user = await requireClient();

    const [orders, cartAgg, unreadAdminMessages] = await Promise.all([
      db.order.findMany({
        where: { userId: user.id },
        include: {
          items: true,
          store: { select: { name: true, slug: true } },
        },
        orderBy: { createdAt: "desc" },
      }),
      db.cartItem.aggregate({
        where: { userId: user.id },
        _sum: { quantity: true },
      }),
      db.message.count({
        where: {
          roomId: user.id,
          senderRole: "ADMIN",
          isRead: false,
        },
      }),
    ]);

    const statusBreakdown: Record<OrderStatusInput, number> = {
      PENDING: 0,
      PROCESSING: 0,
      SHIPPED: 0,
      COMPLETED: 0,
      CANCELLED: 0,
    };

    let totalSpent = 0;
    for (const order of orders) {
      statusBreakdown[order.status] += 1;
      if (order.status !== "CANCELLED") {
        totalSpent += toNumber(order.totalAmount);
      }
    }

    const activeOrders =
      statusBreakdown.PENDING +
      statusBreakdown.PROCESSING +
      statusBreakdown.SHIPPED;

    return ok({
      totalSpent,
      totalOrders: orders.length,
      activeOrders,
      completedOrders: statusBreakdown.COMPLETED,
      cartItemCount: cartAgg._sum.quantity ?? 0,
      unreadAdminMessages,
      statusBreakdown,
      recentOrders: orders.slice(0, 5).map(serializeOrderRow),
    });
  } catch (err) {
    if (err instanceof AuthError) return fail(err.message);
    console.error("[getClientDashboardAction]", err);
    return fail("Gagal memuat dashboard akun.");
  }
}

export async function retryOrderPaymentAction(
  orderId: string,
): Promise<ActionResult<{ snapToken: string; paymentUrl: string }>> {
  const parsedId = uuidSchema.safeParse(orderId);
  if (!parsedId.success) {
    return formatZodError(parsedId.error);
  }

  if (!isMidtransConfigured()) {
    return fail(
      "Midtrans belum dikonfigurasi. Isi MIDTRANS_SERVER_KEY di .env.",
    );
  }

  try {
    const user = await requireClient();
    const order = await db.order.findFirst({
      where: { id: parsedId.data, userId: user.id },
      include: { items: true },
    });

    if (!order) {
      return fail("Pesanan tidak ditemukan.");
    }

    if (order.paymentStatus === "PAID") {
      return fail("Pesanan ini sudah lunas.");
    }

    if (order.status === "CANCELLED") {
      return fail("Pesanan yang dibatalkan tidak dapat dibayar.");
    }

    if (order.snapToken && order.paymentUrl) {
      return ok({ snapToken: order.snapToken, paymentUrl: order.paymentUrl });
    }

    const groupOrders = order.paymentGroupId
      ? await db.order.findMany({
          where: { paymentGroupId: order.paymentGroupId, userId: user.id },
          include: { items: true },
        })
      : [order];

    const totalAmount = groupOrders.reduce(
      (sum, o) => sum + toNumber(o.totalAmount),
      0,
    );
    const items = groupOrders.flatMap((o) =>
      o.items.map((item) => ({
        id: item.productId,
        name: item.productName,
        price: toNumber(item.unitPrice),
        quantity: item.quantity,
      })),
    );

    const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";
    const snap = await createSnapTransaction({
      orderId: order.paymentGroupId ?? order.orderNumber,
      grossAmount: totalAmount,
      customer: {
        firstName: order.recipientName,
        email: user.email,
        phone: order.shippingPhone,
        address: order.shippingAddress,
      },
      items,
      finishUrl: `${appUrl}/orders`,
    });

    await db.order.updateMany({
      where: { id: { in: groupOrders.map((o) => o.id) } },
      data: {
        snapToken: snap.token,
        paymentUrl: snap.redirectUrl,
      },
    });

    revalidatePath("/orders");
    return ok({ snapToken: snap.token, paymentUrl: snap.redirectUrl });
  } catch (err) {
    if (err instanceof AuthError) return fail(err.message);
    console.error("[retryOrderPaymentAction]", err);
    return fail("Gagal membuat sesi pembayaran Midtrans.");
  }
}

export async function cancelUnpaidOrderAction(
  orderId: string,
): Promise<ActionResult<{ orderId: string }>> {
  const parsedId = uuidSchema.safeParse(orderId);
  if (!parsedId.success) {
    return formatZodError(parsedId.error);
  }

  try {
    const user = await requireClient();

    await db.$transaction(async (tx) => {
      const existing = await tx.order.findFirst({
        where: { id: parsedId.data, userId: user.id },
        include: { items: { orderBy: { productId: "asc" } } },
      });

      if (!existing) {
        throw new OrderDomainError("Pesanan tidak ditemukan.");
      }

      if (existing.paymentStatus === "PAID") {
        throw new OrderDomainError(
          "Pesanan yang sudah dibayar tidak dapat dibatalkan sendiri.",
        );
      }

      if (existing.status !== "PENDING") {
        throw new OrderDomainError(
          "Hanya pesanan berstatus Menunggu yang dapat dibatalkan.",
        );
      }

      const updated = await tx.order.updateMany({
        where: {
          id: existing.id,
          status: "PENDING",
          paymentStatus: { not: "PAID" },
        },
        data: {
          status: "CANCELLED",
          paymentStatus: "FAILED",
        },
      });

      if (updated.count === 0) {
        throw new OrderDomainError("Pesanan gagal dibatalkan.");
      }

      for (const item of existing.items) {
        await tx.product.update({
          where: { id: item.productId },
          data: { stock: { increment: item.quantity } },
        });
      }
    });

    revalidatePath("/");
    revalidatePath("/dashboard");
    revalidatePath("/orders");
    revalidatePath("/seller/orders");
    revalidatePath("/seller/products");
    revalidatePath("/admin/orders");
    revalidatePath("/admin/products");

    return ok({ orderId: parsedId.data });
  } catch (err) {
    if (err instanceof AuthError || err instanceof OrderDomainError) {
      return fail(err.message);
    }
    console.error("[cancelUnpaidOrderAction]", err);
    return fail("Gagal membatalkan pesanan.");
  }
}
