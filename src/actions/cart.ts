"use server";

import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { AuthError, requireClient } from "@/lib/auth";
import { getEffectivePrice, isFlashSaleActive, toNumber } from "@/lib/pricing";
import {
  fail,
  formatZodError,
  ok,
  type ActionResult,
} from "@/lib/action-result";
import {
  addToCartSchema,
  removeFromCartSchema,
  updateCartItemSchema,
  type AddToCartInput,
  type RemoveFromCartInput,
  type UpdateCartItemInput,
} from "@/lib/validations";

export interface SerializedCartItem {
  id: string;
  productId: string;
  quantity: number;
  product: {
    id: string;
    name: string;
    slug: string;
    imageUrl: string;
    price: number;
    flashSalePrice: number | null;
    effectivePrice: number;
    isFlashSaleActive: boolean;
    flashSaleEnd: string | null;
    stock: number;
    initialStock: number;
    isActive: boolean;
  };
  subtotal: number;
}

export interface SerializedCartSummary {
  items: SerializedCartItem[];
  totalItems: number;
  totalAmount: number;
}

export async function getCartAction(): Promise<
  ActionResult<SerializedCartSummary>
> {
  try {
    const user = await requireClient();
    const now = new Date();

    const rows = await db.cartItem.findMany({
      where: { userId: user.id },
      include: {
        product: true,
      },
      orderBy: { createdAt: "desc" },
    });

    const items: SerializedCartItem[] = rows.map((item) => {
      const flashActive = isFlashSaleActive(item.product, now);
      const effectivePrice = getEffectivePrice(item.product, now);
      return {
        id: item.id,
        productId: item.productId,
        quantity: item.quantity,
        product: {
          id: item.product.id,
          name: item.product.name,
          slug: item.product.slug,
          imageUrl: item.product.imageUrl,
          price: toNumber(item.product.price),
          flashSalePrice:
            item.product.flashSalePrice != null
              ? toNumber(item.product.flashSalePrice)
              : null,
          effectivePrice,
          isFlashSaleActive: flashActive,
          flashSaleEnd: item.product.flashSaleEnd?.toISOString() ?? null,
          stock: item.product.stock,
          initialStock: item.product.initialStock,
          isActive: item.product.isActive,
        },
        subtotal: effectivePrice * item.quantity,
      };
    });

    const totalItems = items.reduce((sum, item) => sum + item.quantity, 0);
    const totalAmount = items.reduce((sum, item) => sum + item.subtotal, 0);

    return ok({ items, totalItems, totalAmount });
  } catch (err) {
    if (err instanceof AuthError) return fail(err.message);
    console.error("[getCartAction]", err);
    return fail("Gagal memuat keranjang belanja.");
  }
}

export async function addToCartAction(
  input: AddToCartInput,
): Promise<ActionResult<{ cartItemId: string; quantity: number }>> {
  const parsed = addToCartSchema.safeParse(input);
  if (!parsed.success) {
    return formatZodError(parsed.error);
  }

  try {
    const user = await requireClient();
    const { productId, quantity } = parsed.data;

    const product = await db.product.findUnique({
      where: { id: productId },
      select: { id: true, name: true, stock: true, isActive: true },
    });

    if (!product || !product.isActive) {
      return fail("Produk tidak ditemukan atau sudah tidak tersedia.");
    }

    if (product.stock < 1) {
      return fail(`Stok "${product.name}" sudah habis.`);
    }

    const existing = await db.cartItem.findUnique({
      where: {
        userId_productId: {
          userId: user.id,
          productId,
        },
      },
      select: { id: true, quantity: true },
    });

    const nextQuantity = (existing?.quantity ?? 0) + quantity;
    if (nextQuantity > product.stock) {
      return fail(
        `Stok "${product.name}" tersisa ${product.stock} unit.`,
      );
    }

    if (nextQuantity > 99) {
      return fail("Maksimal 99 unit per produk di keranjang.");
    }

    const saved = await db.cartItem.upsert({
      where: {
        userId_productId: {
          userId: user.id,
          productId,
        },
      },
      update: { quantity: nextQuantity },
      create: {
        userId: user.id,
        productId,
        quantity: nextQuantity,
      },
      select: { id: true, quantity: true },
    });

    revalidatePath("/cart");
    revalidatePath("/dashboard");
    return ok({ cartItemId: saved.id, quantity: saved.quantity });
  } catch (err) {
    if (err instanceof AuthError) return fail(err.message);
    console.error("[addToCartAction]", err);
    return fail("Gagal menambahkan produk ke keranjang.");
  }
}

export async function updateCartItemAction(
  input: UpdateCartItemInput,
): Promise<ActionResult<{ cartItemId: string; quantity: number }>> {
  const parsed = updateCartItemSchema.safeParse(input);
  if (!parsed.success) {
    return formatZodError(parsed.error);
  }

  try {
    const user = await requireClient();
    const { cartItemId, quantity } = parsed.data;

    const existing = await db.cartItem.findFirst({
      where: { id: cartItemId, userId: user.id },
      include: {
        product: {
          select: { name: true, stock: true, isActive: true },
        },
      },
    });

    if (!existing) {
      return fail("Item keranjang tidak ditemukan.");
    }

    if (!existing.product.isActive) {
      return fail(
        `Produk "${existing.product.name}" sudah tidak tersedia. Silakan hapus dari keranjang.`,
      );
    }

    if (quantity > existing.product.stock) {
      return fail(
        `Stok "${existing.product.name}" tersisa ${existing.product.stock} unit.`,
      );
    }

    const updated = await db.cartItem.update({
      where: { id: cartItemId },
      data: { quantity },
      select: { id: true, quantity: true },
    });

    revalidatePath("/cart");
    revalidatePath("/dashboard");
    return ok({ cartItemId: updated.id, quantity: updated.quantity });
  } catch (err) {
    if (err instanceof AuthError) return fail(err.message);
    console.error("[updateCartItemAction]", err);
    return fail("Gagal memperbarui jumlah item di keranjang.");
  }
}

export async function removeFromCartAction(
  input: RemoveFromCartInput,
): Promise<ActionResult> {
  const parsed = removeFromCartSchema.safeParse(input);
  if (!parsed.success) {
    return formatZodError(parsed.error);
  }

  try {
    const user = await requireClient();
    const deleted = await db.cartItem.deleteMany({
      where: {
        id: parsed.data.cartItemId,
        userId: user.id,
      },
    });

    if (deleted.count === 0) {
      return fail("Item keranjang tidak ditemukan.");
    }

    revalidatePath("/cart");
    revalidatePath("/dashboard");
    return ok(undefined);
  } catch (err) {
    if (err instanceof AuthError) return fail(err.message);
    console.error("[removeFromCartAction]", err);
    return fail("Gagal menghapus item dari keranjang.");
  }
}

export async function clearCartAction(): Promise<ActionResult> {
  try {
    const user = await requireClient();
    await db.cartItem.deleteMany({
      where: { userId: user.id },
    });

    revalidatePath("/cart");
    revalidatePath("/dashboard");
    return ok(undefined);
  } catch (err) {
    if (err instanceof AuthError) return fail(err.message);
    console.error("[clearCartAction]", err);
    return fail("Gagal mengosongkan keranjang.");
  }
}
