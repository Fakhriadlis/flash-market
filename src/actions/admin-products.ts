"use server";

import { Prisma } from "@prisma/client";
import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { AuthError, requireSellerOrAdmin } from "@/lib/auth";
import { toNumber } from "@/lib/pricing";
import {
  fail,
  formatZodError,
  ok,
  type ActionResult,
} from "@/lib/action-result";
import {
  createProductSchema,
  updateProductSchema,
  updateProductStockSchema,
  uuidSchema,
  type CreateProductInput,
  type UpdateProductInput,
  type UpdateProductStockInput,
} from "@/lib/validations";
import type { ProductView, StoreSummary } from "@/lib/types";

export type SerializedProduct = ProductView;

const storeSummarySelect = {
  id: true,
  name: true,
  slug: true,
  city: true,
  logoUrl: true,
} as const;

function serializeProduct(product: {
  id: string;
  storeId: string | null;
  store?: StoreSummary | null;
  name: string;
  slug: string;
  category: string;
  description: string;
  imageUrl: string;
  price: Prisma.Decimal;
  flashSalePrice: Prisma.Decimal | null;
  stock: number;
  initialStock: number;
  isFlashSale: boolean;
  flashSaleStart: Date | null;
  flashSaleEnd: Date | null;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}): SerializedProduct {
  return {
    id: product.id,
    storeId: product.storeId,
    store: product.store ?? null,
    name: product.name,
    slug: product.slug,
    category: product.category,
    description: product.description,
    imageUrl: product.imageUrl,
    price: toNumber(product.price),
    flashSalePrice:
      product.flashSalePrice != null ? toNumber(product.flashSalePrice) : null,
    stock: product.stock,
    initialStock: product.initialStock,
    isFlashSale: product.isFlashSale,
    flashSaleStart: product.flashSaleStart?.toISOString() ?? null,
    flashSaleEnd: product.flashSaleEnd?.toISOString() ?? null,
    isActive: product.isActive,
    createdAt: product.createdAt.toISOString(),
    updatedAt: product.updatedAt.toISOString(),
  };
}

function revalidateProductPaths(slug?: string, storeSlug?: string | null) {
  revalidatePath("/");
  revalidatePath("/stores");
  if (storeSlug) revalidatePath(`/stores/${storeSlug}`);
  revalidatePath("/seller/products");
  revalidatePath("/seller/dashboard");
  revalidatePath("/admin/products");
  revalidatePath("/admin/dashboard");
  if (slug) {
    revalidatePath(`/products/${slug}`);
  }
}

export async function createProductAction(
  input: CreateProductInput,
): Promise<ActionResult<SerializedProduct>> {
  const parsed = createProductSchema.safeParse(input);
  if (!parsed.success) {
    return formatZodError(parsed.error);
  }

  try {
    const user = await requireSellerOrAdmin();
    const data = parsed.data;

    let targetStoreId: string | null = null;
    if (user.role === "SELLER") {
      if (!user.store) {
        return fail("Profil toko Anda belum ditemukan.");
      }
      targetStoreId = user.store.id;
    } else {

      const adminStore = await db.store.findFirst({
        where: { ownerId: user.id },
        select: { id: true },
      });
      targetStoreId = adminStore?.id ?? null;
    }

    const created = await db.product.create({
      data: {
        storeId: targetStoreId,
        name: data.name,
        slug: data.slug,
        category: data.category,
        description: data.description,
        imageUrl: data.imageUrl,
        price: new Prisma.Decimal(data.price.toFixed(2)),
        flashSalePrice:
          data.flashSalePrice != null
            ? new Prisma.Decimal(data.flashSalePrice.toFixed(2))
            : null,
        stock: data.stock,
        initialStock: data.initialStock,
        isFlashSale: data.isFlashSale,
        flashSaleStart: data.flashSaleStart ?? null,
        flashSaleEnd: data.flashSaleEnd ?? null,
        isActive: data.isActive,
      },
      include: { store: { select: storeSummarySelect } },
    });

    revalidateProductPaths(created.slug, created.store?.slug);
    return ok(serializeProduct(created));
  } catch (err) {
    if (err instanceof AuthError) return fail(err.message);
    if (
      err instanceof Prisma.PrismaClientKnownRequestError &&
      err.code === "P2002"
    ) {
      return fail("Slug produk sudah digunakan. Gunakan slug yang berbeda.");
    }
    console.error("[createProductAction]", err);
    return fail("Gagal membuat produk baru.");
  }
}

export async function updateProductAction(
  input: UpdateProductInput,
): Promise<ActionResult<SerializedProduct>> {
  const parsed = updateProductSchema.safeParse(input);
  if (!parsed.success) {
    return formatZodError(parsed.error);
  }

  try {
    const user = await requireSellerOrAdmin();
    const { id, ...fields } = parsed.data;

    const existing = await db.product.findUnique({
      where: { id },
      include: { store: { select: { slug: true } } },
    });
    if (!existing) {
      return fail("Produk tidak ditemukan.");
    }

    if (user.role === "SELLER" && existing.storeId !== user.store?.id) {
      return fail("Anda hanya dapat mengubah produk milik toko Anda sendiri.");
    }

    const mergedPrice = fields.price ?? toNumber(existing.price);
    const mergedFlashPrice =
      fields.flashSalePrice !== undefined
        ? fields.flashSalePrice
        : existing.flashSalePrice != null
          ? toNumber(existing.flashSalePrice)
          : null;
    const mergedIsFlashSale = fields.isFlashSale ?? existing.isFlashSale;
    const mergedStart =
      fields.flashSaleStart !== undefined
        ? fields.flashSaleStart
        : existing.flashSaleStart;
    const mergedEnd =
      fields.flashSaleEnd !== undefined
        ? fields.flashSaleEnd
        : existing.flashSaleEnd;
    const mergedStock = fields.stock ?? existing.stock;
    const mergedInitialStock = fields.initialStock ?? existing.initialStock;

    if (mergedIsFlashSale) {
      if (mergedFlashPrice == null || mergedFlashPrice >= mergedPrice) {
        return fail(
          "Harga flash sale wajib diisi dan harus lebih rendah dari harga normal.",
        );
      }
      if (!mergedEnd) {
        return fail("Waktu berakhir flash sale wajib diisi.");
      }
    }

    if (mergedStart && mergedEnd && mergedEnd <= mergedStart) {
      return fail("Waktu berakhir flash sale harus setelah waktu mulai.");
    }

    if (mergedStock > mergedInitialStock) {
      return fail("Stok tidak boleh melebihi kuota stok awal.");
    }

    const updated = await db.product.update({
      where: { id },
      data: {
        ...(fields.name !== undefined && { name: fields.name }),
        ...(fields.slug !== undefined && { slug: fields.slug }),
        ...(fields.category !== undefined && { category: fields.category }),
        ...(fields.description !== undefined && {
          description: fields.description,
        }),
        ...(fields.imageUrl !== undefined && { imageUrl: fields.imageUrl }),
        ...(fields.price !== undefined && {
          price: new Prisma.Decimal(fields.price.toFixed(2)),
        }),
        ...(fields.flashSalePrice !== undefined && {
          flashSalePrice:
            fields.flashSalePrice != null
              ? new Prisma.Decimal(fields.flashSalePrice.toFixed(2))
              : null,
        }),
        ...(fields.stock !== undefined && { stock: fields.stock }),
        ...(fields.initialStock !== undefined && {
          initialStock: fields.initialStock,
        }),
        ...(fields.isFlashSale !== undefined && {
          isFlashSale: fields.isFlashSale,
        }),
        ...(fields.flashSaleStart !== undefined && {
          flashSaleStart: fields.flashSaleStart,
        }),
        ...(fields.flashSaleEnd !== undefined && {
          flashSaleEnd: fields.flashSaleEnd,
        }),
        ...(fields.isActive !== undefined && { isActive: fields.isActive }),
      },
      include: { store: { select: storeSummarySelect } },
    });

    revalidateProductPaths(existing.slug, existing.store?.slug);
    if (updated.slug !== existing.slug) {
      revalidateProductPaths(updated.slug, updated.store?.slug);
    }

    return ok(serializeProduct(updated));
  } catch (err) {
    if (err instanceof AuthError) return fail(err.message);
    if (
      err instanceof Prisma.PrismaClientKnownRequestError &&
      err.code === "P2002"
    ) {
      return fail("Slug produk sudah digunakan.");
    }
    console.error("[updateProductAction]", err);
    return fail("Gagal memperbarui produk.");
  }
}

export async function updateProductStockAction(
  input: UpdateProductStockInput,
): Promise<ActionResult<{ id: string; stock: number; initialStock: number }>> {
  const parsed = updateProductStockSchema.safeParse(input);
  if (!parsed.success) {
    return formatZodError(parsed.error);
  }

  try {
    const user = await requireSellerOrAdmin();
    const { id, stock, initialStock } = parsed.data;

    const existing = await db.product.findUnique({
      where: { id },
      select: {
        slug: true,
        storeId: true,
        initialStock: true,
        store: { select: { slug: true } },
      },
    });

    if (!existing) {
      return fail("Produk tidak ditemukan.");
    }

    if (user.role === "SELLER" && existing.storeId !== user.store?.id) {
      return fail("Anda hanya dapat mengubah stok produk toko Anda sendiri.");
    }

    const nextInitialStock = Math.max(
      initialStock ?? existing.initialStock,
      stock,
    );

    const updated = await db.product.update({
      where: { id },
      data: {
        stock,
        initialStock: nextInitialStock,
      },
      select: { id: true, stock: true, initialStock: true },
    });

    revalidateProductPaths(existing.slug, existing.store?.slug);
    return ok(updated);
  } catch (err) {
    if (err instanceof AuthError) return fail(err.message);
    console.error("[updateProductStockAction]", err);
    return fail("Gagal memperbarui kuota stok.");
  }
}

export async function toggleProductActiveAction(
  productId: string,
  isActive: boolean,
): Promise<ActionResult<{ id: string; isActive: boolean }>> {
  const parsedId = uuidSchema.safeParse(productId);
  if (!parsedId.success) {
    return formatZodError(parsedId.error);
  }

  try {
    const user = await requireSellerOrAdmin();

    const existing = await db.product.findUnique({
      where: { id: parsedId.data },
      select: {
        id: true,
        slug: true,
        storeId: true,
        store: { select: { slug: true } },
      },
    });

    if (!existing) {
      return fail("Produk tidak ditemukan.");
    }

    if (user.role === "SELLER" && existing.storeId !== user.store?.id) {
      return fail("Anda hanya dapat mengubah status produk toko Anda sendiri.");
    }

    const updated = await db.product.update({
      where: { id: parsedId.data },
      data: { isActive: Boolean(isActive) },
      select: { id: true, isActive: true },
    });

    revalidateProductPaths(existing.slug, existing.store?.slug);
    return ok(updated);
  } catch (err) {
    if (err instanceof AuthError) return fail(err.message);
    console.error("[toggleProductActiveAction]", err);
    return fail("Gagal mengubah status aktif produk.");
  }
}

export async function deleteProductAction(
  productId: string,
): Promise<ActionResult<{ deletedMode: "hard" | "soft" }>> {
  const parsedId = uuidSchema.safeParse(productId);
  if (!parsedId.success) {
    return formatZodError(parsedId.error);
  }

  try {
    const user = await requireSellerOrAdmin();

    const product = await db.product.findUnique({
      where: { id: parsedId.data },
      select: {
        id: true,
        slug: true,
        storeId: true,
        store: { select: { slug: true } },
        _count: { select: { orderItems: true } },
      },
    });

    if (!product) {
      return fail("Produk tidak ditemukan.");
    }

    if (user.role === "SELLER" && product.storeId !== user.store?.id) {
      return fail("Anda hanya dapat menghapus produk toko Anda sendiri.");
    }

    if (product._count.orderItems > 0) {
      await db.product.update({
        where: { id: product.id },
        data: { isActive: false, isFlashSale: false },
      });
      revalidateProductPaths(product.slug, product.store?.slug);
      return ok({ deletedMode: "soft" });
    }

    await db.product.delete({ where: { id: product.id } });
    revalidateProductPaths(product.slug, product.store?.slug);
    return ok({ deletedMode: "hard" });
  } catch (err) {
    if (err instanceof AuthError) return fail(err.message);
    console.error("[deleteProductAction]", err);
    return fail("Gagal menghapus produk.");
  }
}
