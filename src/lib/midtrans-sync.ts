import { db } from "@/lib/db";

export async function applyMidtransStatusUpdate(params: {
  midtransOrderId: string;
  transactionStatus: string;
  fraudStatus?: string;
  paymentType?: string;
}): Promise<boolean> {
  const {
    midtransOrderId,
    transactionStatus: txStatus,
    fraudStatus,
    paymentType,
  } = params;

  let changed = false;

  await db.$transaction(async (tx) => {
    const orders = await tx.order.findMany({
      where: {
        OR: [
          { orderNumber: midtransOrderId },
          { paymentGroupId: midtransOrderId },
        ],
      },
      include: {
        items: { orderBy: { productId: "asc" } },
      },
    });

    if (orders.length === 0) {
      return;
    }

    const isPaid =
      txStatus === "settlement" ||
      (txStatus === "capture" && fraudStatus !== "challenge");
    const isExpired = txStatus === "expire";
    const isFailed = txStatus === "cancel" || txStatus === "deny";
    const isRefund = txStatus === "refund" || txStatus === "partial_refund";

    if (isPaid) {
      const updated = await tx.order.updateMany({
        where: {
          id: { in: orders.map((o) => o.id) },
          paymentStatus: { not: "PAID" },
        },
        data: {
          paymentStatus: "PAID",
          paymentMethod: paymentType ?? null,
          paidAt: new Date(),
        },
      });
      changed = updated.count > 0;
      return;
    }

    if (isRefund) {
      const updated = await tx.order.updateMany({
        where: {
          id: { in: orders.map((o) => o.id) },
          paymentStatus: { not: "REFUNDED" },
        },
        data: {
          paymentStatus: "REFUNDED",
        },
      });
      changed = updated.count > 0;
      return;
    }

    if (isExpired || isFailed) {
      const nextPaymentStatus = isExpired ? "EXPIRED" : "FAILED";

      for (const order of orders) {
        const cancelled = await tx.order.updateMany({
          where: {
            id: order.id,
            status: { not: "CANCELLED" },
            paymentStatus: { not: "PAID" },
          },
          data: {
            status: "CANCELLED",
            paymentStatus: nextPaymentStatus,
            paymentMethod: paymentType ?? order.paymentMethod,
          },
        });

        if (cancelled.count > 0) {
          changed = true;
          for (const item of order.items) {
            await tx.product.update({
              where: { id: item.productId },
              data: { stock: { increment: item.quantity } },
            });
          }
        }
      }
      return;
    }

    if (txStatus === "pending" && paymentType) {
      await tx.order.updateMany({
        where: { id: { in: orders.map((o) => o.id) } },
        data: {
          paymentMethod: paymentType,
        },
      });
    }
  });

  return changed;
}
