import type { Prisma } from "@prisma/client";
import crypto from "node:crypto";

type DecimalLike = Prisma.Decimal | number | string;

export interface FlashSalePricingProduct {
  price: DecimalLike;
  flashSalePrice: DecimalLike | null;
  isFlashSale: boolean;
  flashSaleStart: Date | null;
  flashSaleEnd: Date | null;
}

export function toNumber(value: DecimalLike): number {
  if (typeof value === "number") return value;
  if (typeof value === "string") return Number(value);
  return value.toNumber();
}

export function isFlashSaleActive(
  product: FlashSalePricingProduct,
  now: Date = new Date(),
): boolean {
  if (!product.isFlashSale || product.flashSalePrice == null) {
    return false;
  }

  if (product.flashSaleStart && now < product.flashSaleStart) {
    return false;
  }

  if (product.flashSaleEnd && now > product.flashSaleEnd) {
    return false;
  }

  return toNumber(product.flashSalePrice) < toNumber(product.price);
}

export function getEffectivePrice(
  product: FlashSalePricingProduct,
  now: Date = new Date(),
): number {
  if (isFlashSaleActive(product, now) && product.flashSalePrice != null) {
    return toNumber(product.flashSalePrice);
  }
  return toNumber(product.price);
}

export function getDiscountPercentage(
  price: DecimalLike,
  flashSalePrice: DecimalLike | null,
): number {
  if (flashSalePrice == null) return 0;
  const normal = toNumber(price);
  const sale = toNumber(flashSalePrice);
  if (normal <= 0 || sale >= normal) return 0;
  return Math.round(((normal - sale) / normal) * 100);
}

export function formatRupiah(amount: DecimalLike): string {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(toNumber(amount));
}

export function generateOrderNumber(date: Date = new Date()): string {
  const year = date.getUTCFullYear();
  const month = String(date.getUTCMonth() + 1).padStart(2, "0");
  const day = String(date.getUTCDate()).padStart(2, "0");
  const suffix = crypto.randomBytes(3).toString("hex").toUpperCase();
  return `FS-${year}${month}${day}-${suffix}`;
}

export function generatePaymentGroupId(date: Date = new Date()): string {
  const year = date.getUTCFullYear();
  const month = String(date.getUTCMonth() + 1).padStart(2, "0");
  const day = String(date.getUTCDate()).padStart(2, "0");
  const suffix = crypto.randomBytes(3).toString("hex").toUpperCase();
  return `PAY-${year}${month}${day}-${suffix}`;
}
