import type { Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import { hasDatabaseEnv } from "@/lib/env";
import { toNumber } from "@/lib/pricing";
import type { ProductView, StoreSummary, StoreView } from "@/lib/types";

const storeSummarySelect = {
  id: true,
  name: true,
  slug: true,
  city: true,
  logoUrl: true,
} as const;

function mapProductToView(p: {
  id: string;
  storeId: string | null;
  store?: StoreSummary | null;
  name: string;
  slug: string;
  category: string;
  description: string;
  imageUrl: string;
  price: Prisma.Decimal | number | string;
  flashSalePrice: Prisma.Decimal | number | string | null;
  stock: number;
  initialStock: number;
  isFlashSale: boolean;
  flashSaleStart: Date | null;
  flashSaleEnd: Date | null;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}): ProductView {
  return {
    id: p.id,
    storeId: p.storeId,
    store: p.store ?? null,
    name: p.name,
    slug: p.slug,
    category: p.category,
    description: p.description,
    imageUrl: p.imageUrl,
    price: toNumber(p.price),
    flashSalePrice: p.flashSalePrice != null ? toNumber(p.flashSalePrice) : null,
    stock: p.stock,
    initialStock: p.initialStock,
    isFlashSale: p.isFlashSale,
    flashSaleStart: p.flashSaleStart?.toISOString() ?? null,
    flashSaleEnd: p.flashSaleEnd?.toISOString() ?? null,
    isActive: p.isActive,
    createdAt: p.createdAt.toISOString(),
    updatedAt: p.updatedAt.toISOString(),
  };
}

export async function getActiveProducts(storeId?: string): Promise<{
  products: ProductView[];
  dbReady: boolean;
}> {
  if (!hasDatabaseEnv()) {
    return { products: [], dbReady: false };
  }

  try {
    const rows = await db.product.findMany({
      where: {
        isActive: true,
        ...(storeId ? { storeId } : {}),
      },
      include: { store: { select: storeSummarySelect } },
      orderBy: [{ isFlashSale: "desc" }, { createdAt: "desc" }],
    });
    return { products: rows.map(mapProductToView), dbReady: true };
  } catch (err) {
    console.error("[getActiveProducts]", err);
    return { products: [], dbReady: false };
  }
}

export async function getAllProductsAdmin(storeId?: string): Promise<{
  products: ProductView[];
  dbReady: boolean;
}> {
  if (!hasDatabaseEnv()) {
    return { products: [], dbReady: false };
  }

  try {
    const rows = await db.product.findMany({
      where: storeId ? { storeId } : undefined,
      include: { store: { select: storeSummarySelect } },
      orderBy: { createdAt: "desc" },
    });
    return { products: rows.map(mapProductToView), dbReady: true };
  } catch (err) {
    console.error("[getAllProductsAdmin]", err);
    return { products: [], dbReady: false };
  }
}

export async function getProductBySlug(slug: string): Promise<{
  product: ProductView | null;
  dbReady: boolean;
}> {
  if (!hasDatabaseEnv()) {
    return { product: null, dbReady: false };
  }

  try {
    const row = await db.product.findUnique({
      where: { slug },
      include: { store: { select: storeSummarySelect } },
    });
    return { product: row ? mapProductToView(row) : null, dbReady: true };
  } catch (err) {
    console.error("[getProductBySlug]", err);
    return { product: null, dbReady: false };
  }
}

export async function getActiveStores(): Promise<{
  stores: StoreView[];
  dbReady: boolean;
}> {
  if (!hasDatabaseEnv()) {
    return { stores: [], dbReady: false };
  }

  try {
    const now = new Date();
    const rows = await db.store.findMany({
      where: { isActive: true },
      include: {
        products: {
          where: { isActive: true },
          select: {
            isFlashSale: true,
            flashSaleStart: true,
            flashSaleEnd: true,
          },
        },
      },
      orderBy: { createdAt: "desc" },
    });

    const stores: StoreView[] = rows.map((s) => {
      const flashSaleCount = s.products.filter((p) => {
        if (!p.isFlashSale) return false;
        const startOk = !p.flashSaleStart || now >= p.flashSaleStart;
        const endOk = !p.flashSaleEnd || now <= p.flashSaleEnd;
        return startOk && endOk;
      }).length;

      return {
        id: s.id,
        ownerId: s.ownerId,
        name: s.name,
        slug: s.slug,
        description: s.description,
        logoUrl: s.logoUrl,
        city: s.city,
        isActive: s.isActive,
        productCount: s.products.length,
        flashSaleCount,
        createdAt: s.createdAt.toISOString(),
        updatedAt: s.updatedAt.toISOString(),
      };
    });

    return { stores, dbReady: true };
  } catch (err) {
    console.error("[getActiveStores]", err);
    return { stores: [], dbReady: false };
  }
}

export async function getStoreBySlug(slug: string): Promise<{
  store: StoreView | null;
  products: ProductView[];
  dbReady: boolean;
}> {
  if (!hasDatabaseEnv()) {
    return { store: null, products: [], dbReady: false };
  }

  try {
    const now = new Date();
    const row = await db.store.findUnique({
      where: { slug },
      include: {
        products: {
          where: { isActive: true },
          include: { store: { select: storeSummarySelect } },
          orderBy: [{ isFlashSale: "desc" }, { createdAt: "desc" }],
        },
      },
    });

    if (!row || !row.isActive) {
      return { store: null, products: [], dbReady: true };
    }

    const products = row.products.map(mapProductToView);
    const flashSaleCount = row.products.filter((p) => {
      if (!p.isFlashSale) return false;
      const startOk = !p.flashSaleStart || now >= p.flashSaleStart;
      const endOk = !p.flashSaleEnd || now <= p.flashSaleEnd;
      return startOk && endOk;
    }).length;

    return {
      store: {
        id: row.id,
        ownerId: row.ownerId,
        name: row.name,
        slug: row.slug,
        description: row.description,
        logoUrl: row.logoUrl,
        city: row.city,
        isActive: row.isActive,
        productCount: products.length,
        flashSaleCount,
        createdAt: row.createdAt.toISOString(),
        updatedAt: row.updatedAt.toISOString(),
      },
      products,
      dbReady: true,
    };
  } catch (err) {
    console.error("[getStoreBySlug]", err);
    return { store: null, products: [], dbReady: false };
  }
}

export interface PublicDashboardStats {
  storeCount: number;
  activeProductCount: number;
  flashSaleCount: number;
  totalStockRemaining: number;
  totalInitialStock: number;
  totalSold: number;
  maxDiscountPercent: number;
  earliestFlashEnd: string | null;
}

export async function getPublicDashboardStats(): Promise<{
  stats: PublicDashboardStats;
  dbReady: boolean;
}> {
  const empty: PublicDashboardStats = {
    storeCount: 0,
    activeProductCount: 0,
    flashSaleCount: 0,
    totalStockRemaining: 0,
    totalInitialStock: 0,
    totalSold: 0,
    maxDiscountPercent: 0,
    earliestFlashEnd: null,
  };

  if (!hasDatabaseEnv()) {
    return { stats: empty, dbReady: false };
  }

  try {
    const [storeCount, rows] = await Promise.all([
      db.store.count({ where: { isActive: true } }),
      db.product.findMany({
        where: { isActive: true },
        select: {
          price: true,
          flashSalePrice: true,
          stock: true,
          initialStock: true,
          isFlashSale: true,
          flashSaleStart: true,
          flashSaleEnd: true,
        },
      }),
    ]);

    const now = new Date();
    let flashSaleCount = 0;
    let totalStockRemaining = 0;
    let totalInitialStock = 0;
    let maxDiscountPercent = 0;
    let earliestFlashEndMs: number | null = null;

    for (const row of rows) {
      totalStockRemaining += row.stock;
      totalInitialStock += row.initialStock;

      const startOk = !row.flashSaleStart || now >= row.flashSaleStart;
      const endOk = !row.flashSaleEnd || now <= row.flashSaleEnd;
      const salePrice =
        row.flashSalePrice != null ? toNumber(row.flashSalePrice) : null;
      const normalPrice = toNumber(row.price);

      if (
        row.isFlashSale &&
        startOk &&
        endOk &&
        salePrice != null &&
        salePrice < normalPrice
      ) {
        flashSaleCount += 1;
        const discount = Math.round(
          ((normalPrice - salePrice) / normalPrice) * 100,
        );
        if (discount > maxDiscountPercent) {
          maxDiscountPercent = discount;
        }
        if (row.flashSaleEnd) {
          const endMs = row.flashSaleEnd.getTime();
          if (earliestFlashEndMs == null || endMs < earliestFlashEndMs) {
            earliestFlashEndMs = endMs;
          }
        }
      }
    }

    return {
      stats: {
        storeCount,
        activeProductCount: rows.length,
        flashSaleCount,
        totalStockRemaining,
        totalInitialStock,
        totalSold: Math.max(0, totalInitialStock - totalStockRemaining),
        maxDiscountPercent,
        earliestFlashEnd:
          earliestFlashEndMs != null
            ? new Date(earliestFlashEndMs).toISOString()
            : null,
      },
      dbReady: true,
    };
  } catch (err) {
    console.error("[getPublicDashboardStats]", err);
    return { stats: empty, dbReady: false };
  }
}

export async function getCartCountForUser(userId: string): Promise<number> {
  if (!hasDatabaseEnv()) return 0;

  try {
    const agg = await db.cartItem.aggregate({
      where: { userId },
      _sum: { quantity: true },
    });
    return agg._sum.quantity ?? 0;
  } catch {
    return 0;
  }
}
