"use server";

import { Prisma } from "@prisma/client";
import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { AuthError, requireClient } from "@/lib/auth";
import {
  createSnapTransaction,
  isMidtransConfigured,
} from "@/lib/midtrans";
import {
  generateOrderNumber,
  generatePaymentGroupId,
  getEffectivePrice,
  toNumber,
} from "@/lib/pricing";
import {
  fail,
  formatZodError,
  ok,
  type ActionResult,
} from "@/lib/action-result";
import { checkoutSchema, type CheckoutInput } from "@/lib/validations";

class CheckoutDomainError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "CheckoutDomainError";
  }
}

export interface CheckoutResultData {
  orderId: string;
  orderNumber: string;
  orderCount: number;
  totalAmount: number;
  itemCount: number;
  status: "PENDING";
  paymentStatus: "UNPAID";
  snapToken: string | null;
  paymentUrl: string | null;
  paymentError: string | null;
  createdAt: string;
}

export async function checkoutAction(
  input: CheckoutInput,
): Promise<ActionResult<CheckoutResultData>> {
  const parsed = checkoutSchema.safeParse(input);
  if (!parsed.success) {
    return formatZodError(parsed.error);
  }

  try {
    const user = await requireClient();
    const { recipientName, shippingPhone, shippingAddress, notes } = parsed.data;
    const now = new Date();

    const result = await db.$transaction(
      async (tx) => {
        const cartItems = await tx.cartItem.findMany({
          where: { userId: user.id },
          include: {
            product: true,
          },
          orderBy: { productId: "asc" },
        });

        if (cartItems.length === 0) {
          throw new CheckoutDomainError("Keranjang belanja masih kosong.");
        }

        const groupedByStore = new Map<
          string,
          {
            storeId: string | null;
            total: number;
            items: Array<{
              productId: string;
              productName: string;
              unitPrice: Prisma.Decimal;
              quantity: number;
              subtotal: Prisma.Decimal;
            }>;
          }
        >();

        const snapItems: Array<{
          id: string;
          name: string;
          price: number;
          quantity: number;
        }> = [];

        let grandTotalNumber = 0;
        let totalItemCount = 0;

        for (const item of cartItems) {
          if (item.quantity <= 0) {
            throw new CheckoutDomainError(
              `Jumlah produk "${item.product.name}" tidak valid.`,
            );
          }

          const decrementResult = await tx.product.updateMany({
            where: {
              id: item.productId,
              isActive: true,
              stock: { gte: item.quantity },
            },
            data: {
              stock: { decrement: item.quantity },
            },
          });

          if (decrementResult.count === 0) {
            const latest = await tx.product.findUnique({
              where: { id: item.productId },
              select: { name: true, stock: true, isActive: true },
            });

            if (!latest || !latest.isActive) {
              throw new CheckoutDomainError(
                `Produk "${item.product.name}" sudah tidak tersedia.`,
              );
            }

            throw new CheckoutDomainError(
              latest.stock <= 0
                ? `Maaf, stok "${latest.name}" baru saja habis.`
                : `Stok "${latest.name}" tidak mencukupi (tersisa ${latest.stock} unit).`,
            );
          }

          const unitPriceNumber = getEffectivePrice(item.product, now);
          const subtotalNumber = unitPriceNumber * item.quantity;
          grandTotalNumber += subtotalNumber;
          totalItemCount += item.quantity;

          snapItems.push({
            id: item.productId,
            name: item.product.name,
            price: unitPriceNumber,
            quantity: item.quantity,
          });

          const groupKey = item.product.storeId ?? "__unassigned__";
          const currentGroup = groupedByStore.get(groupKey) ?? {
            storeId: item.product.storeId,
            total: 0,
            items: [],
          };

          currentGroup.total += subtotalNumber;
          currentGroup.items.push({
            productId: item.productId,
            productName: item.product.name,
            unitPrice: new Prisma.Decimal(unitPriceNumber.toFixed(2)),
            quantity: item.quantity,
            subtotal: new Prisma.Decimal(subtotalNumber.toFixed(2)),
          });
          groupedByStore.set(groupKey, currentGroup);
        }

        const isMultiStore = groupedByStore.size > 1;
        const paymentGroupId = isMultiStore
          ? generatePaymentGroupId(now)
          : null;

        const createdOrders: Array<{
          id: string;
          orderNumber: string;
          totalAmount: number;
          createdAt: Date;
        }> = [];

        for (const group of groupedByStore.values()) {
          const order = await tx.order.create({
            data: {
              orderNumber: generateOrderNumber(now),
              paymentGroupId,
              userId: user.id,
              storeId: group.storeId,
              status: "PENDING",
              paymentStatus: "UNPAID",
              totalAmount: new Prisma.Decimal(group.total.toFixed(2)),
              recipientName,
              shippingPhone,
              shippingAddress,
              notes: notes && notes.length > 0 ? notes : null,
              items: {
                create: group.items,
              },
            },
            select: {
              id: true,
              orderNumber: true,
              totalAmount: true,
              createdAt: true,
            },
          });

          createdOrders.push({
            id: order.id,
            orderNumber: order.orderNumber,
            totalAmount: toNumber(order.totalAmount),
            createdAt: order.createdAt,
          });
        }

        await tx.cartItem.deleteMany({
          where: { userId: user.id },
        });

        const firstOrder = createdOrders[0];
        return {
          orderIds: createdOrders.map((o) => o.id),
          orderId: firstOrder.id,
          midtransOrderId: paymentGroupId ?? firstOrder.orderNumber,
          orderNumber:
            createdOrders.length === 1
              ? firstOrder.orderNumber
              : `${firstOrder.orderNumber} (+${createdOrders.length - 1} toko lain)`,
          orderCount: createdOrders.length,
          totalAmount: grandTotalNumber,
          itemCount: totalItemCount,
          status: "PENDING" as const,
          createdAt: firstOrder.createdAt.toISOString(),
          slugs: cartItems.map((ci) => ci.product.slug),
          snapItems,
        };
      },
      {
        isolationLevel: Prisma.TransactionIsolationLevel.ReadCommitted,
        maxWait: 5_000,
        timeout: 15_000,
      },
    );

    let snapToken: string | null = null;
    let paymentUrl: string | null = null;
    let paymentError: string | null = null;

    if (isMidtransConfigured()) {
      try {
        const appUrl =
          process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";
        const snap = await createSnapTransaction({
          orderId: result.midtransOrderId,
          grossAmount: result.totalAmount,
          customer: {
            firstName: recipientName,
            email: user.email,
            phone: shippingPhone,
            address: shippingAddress,
          },
          items: result.snapItems,
          finishUrl: `${appUrl}/orders`,
        });

        snapToken = snap.token;
        paymentUrl = snap.redirectUrl;

        await db.order.updateMany({
          where: { id: { in: result.orderIds } },
          data: {
            snapToken,
            paymentUrl,
          },
        });
      } catch (snapErr) {
        console.error("[checkoutAction:midtrans]", snapErr);
        paymentError =
          snapErr instanceof Error
            ? snapErr.message
            : "Gagal membuat sesi pembayaran Midtrans. Anda dapat mencoba bayar ulang di halaman Pesanan Saya.";
      }
    }

    revalidatePath("/");
    revalidatePath("/dashboard");
    revalidatePath("/cart");
    revalidatePath("/orders");
    revalidatePath("/stores");
    revalidatePath("/seller/dashboard");
    revalidatePath("/seller/products");
    revalidatePath("/seller/orders");
    revalidatePath("/admin/dashboard");
    revalidatePath("/admin/products");
    revalidatePath("/admin/orders");
    for (const slug of result.slugs) {
      revalidatePath(`/products/${slug}`);
    }

    return ok({
      orderId: result.orderId,
      orderNumber: result.orderNumber,
      orderCount: result.orderCount,
      totalAmount: result.totalAmount,
      itemCount: result.itemCount,
      status: result.status,
      paymentStatus: "UNPAID",
      snapToken,
      paymentUrl,
      paymentError,
      createdAt: result.createdAt,
    });
  } catch (err) {
    if (err instanceof AuthError || err instanceof CheckoutDomainError) {
      return fail(err.message);
    }

    if (
      err instanceof Prisma.PrismaClientKnownRequestError &&
      err.code === "P2004"
    ) {
      return fail(
        "Stok produk tidak mencukupi karena transaksi lain berjalan bersamaan. Silakan coba lagi.",
      );
    }

    console.error("[checkoutAction]", err);
    return fail("Terjadi kesalahan saat memproses checkout. Silakan coba lagi.");
  }
}
