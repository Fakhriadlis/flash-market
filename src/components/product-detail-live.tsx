"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Flame,
  Minus,
  Plus,
  Settings2,
  ShieldCheck,
  ShoppingCart,
  Store,
  Zap,
} from "lucide-react";
import { toast } from "sonner";
import { Button, buttonVariants } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { FlashSaleCountdown } from "@/components/flash-sale-countdown";
import { LiveIndicator } from "@/components/live-indicator";
import { useRealtimeProductStock } from "@/hooks/use-realtime";
import { addToCartAction } from "@/actions/cart";
import {
  formatRupiah,
  getDiscountPercentage,
  getEffectivePrice,
  isFlashSaleActive,
} from "@/lib/pricing";
import type { ProductView } from "@/lib/types";
import { cn } from "@/lib/utils";

interface ProductDetailLiveProps {
  product: ProductView;
  isAuthenticated: boolean;
  isAdmin?: boolean;
  manageHref?: string;
}

export function ProductDetailLive({
  product,
  isAuthenticated,
  isAdmin = false,
  manageHref = "/admin/products",
}: ProductDetailLiveProps) {
  const router = useRouter();
  const [quantity, setQuantity] = useState(1);
  const [isPending, startTransition] = useTransition();

  const { stock, initialStock, status, justUpdated } = useRealtimeProductStock(
    product.id,
    product.stock,
    product.initialStock,
  );

  const pricingShape = {
    price: product.price,
    flashSalePrice: product.flashSalePrice,
    isFlashSale: product.isFlashSale,
    flashSaleStart: product.flashSaleStart
      ? new Date(product.flashSaleStart)
      : null,
    flashSaleEnd: product.flashSaleEnd ? new Date(product.flashSaleEnd) : null,
  };

  const flashActive = isFlashSaleActive(pricingShape);
  const effectivePrice = getEffectivePrice(pricingShape);
  const discount = flashActive
    ? getDiscountPercentage(product.price, product.flashSalePrice)
    : 0;
  const sold = Math.max(0, initialStock - stock);
  const soldPercent =
    initialStock > 0 ? Math.min(100, Math.round((sold / initialStock) * 100)) : 0;
  const outOfStock = stock <= 0;

  function handleAdd(goToCart: boolean) {
    if (!isAuthenticated) {
      toast.info("Silakan login terlebih dahulu.");
      router.push(`/login?next=/products/${product.slug}`);
      return;
    }

    startTransition(async () => {
      const result = await addToCartAction({
        productId: product.id,
        quantity: Math.min(quantity, Math.max(1, stock)),
      });
      if (!result.success) {
        toast.error(result.error);
        return;
      }

      toast.success(`"${product.name}" masuk ke keranjang.`);
      if (goToCart) {
        router.push("/cart");
      } else {
        router.refresh();
      }
    });
  }

  return (
    <div className="space-y-6">
      <Link
        href="/"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-zinc-500 hover:text-zinc-950"
      >
        <ArrowLeft className="size-4" />
        Kembali ke Katalog Flash Sale
      </Link>

      <div className="grid gap-10 rounded-3xl bg-[#F5F5F7] p-5 sm:p-10 lg:grid-cols-2">
        <div className="relative overflow-hidden rounded-2xl bg-white">
          <img
            src={product.imageUrl}
            alt={product.name}
            className={cn(
              "aspect-square w-full object-cover",
              outOfStock && "opacity-70 grayscale",
            )}
          />
          {flashActive ? (
            <Badge className="absolute top-3 left-3 gap-1 rounded-md border-0 bg-orange-500 px-2.5 py-1 text-xs font-bold tabular-nums text-white">
              <Zap className="size-3.5 fill-current" />
              Hemat {discount}%
            </Badge>
          ) : null}
        </div>

        <div className="flex flex-col gap-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <LiveIndicator status={status} label="LIVE" />
            {flashActive && product.flashSaleEnd ? (
              <div className="flex items-center gap-2">
                <span className="text-xs font-medium text-zinc-500">
                  Berakhir dalam
                </span>
                <FlashSaleCountdown endTime={product.flashSaleEnd} />
              </div>
            ) : null}
          </div>

          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              {product.store ? (
                <Link
                  href={`/stores/${product.store.slug}`}
                  className="inline-flex items-center gap-1.5 rounded-md border border-zinc-200 bg-zinc-50 px-2.5 py-1 text-xs font-medium text-zinc-700 transition-colors hover:border-zinc-300 hover:text-zinc-950"
                >
                  <Store className="size-3.5 text-zinc-500" />
                  {product.store.name}
                  {product.store.city ? (
                    <span className="text-zinc-400">· {product.store.city}</span>
                  ) : null}
                </Link>
              ) : null}
              <Badge
                variant="outline"
                className="rounded-full border-zinc-200 bg-white text-xs font-medium text-zinc-600"
              >
                {product.category}
              </Badge>
            </div>
            <h1 className="text-2xl font-bold tracking-tight text-zinc-950 sm:text-3xl">
              {product.name}
            </h1>
            <div className="flex items-baseline gap-3">
              <span
                className={cn(
                  "text-3xl font-extrabold tabular-nums",
                  flashActive ? "text-orange-500" : "text-zinc-950",
                )}
              >
                {formatRupiah(effectivePrice)}
              </span>
              {flashActive ? (
                <span className="text-base text-zinc-400 line-through tabular-nums">
                  {formatRupiah(product.price)}
                </span>
              ) : null}
            </div>
          </div>

          <div
            className={cn(
              "space-y-2.5 rounded-2xl border p-4 transition-colors",
              justUpdated
                ? "border-orange-400 bg-orange-50"
                : "border-zinc-200/80 bg-white",
            )}
          >
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-1.5 text-sm font-semibold text-zinc-950">
                <Flame className="size-4 text-orange-500" />
                Kuota Flash Sale
              </span>
              <span
                className={cn(
                  "text-sm font-bold tabular-nums",
                  outOfStock
                    ? "text-rose-600"
                    : stock <= 5
                      ? "text-orange-500"
                      : "text-zinc-950",
                )}
              >
                {outOfStock ? "Stok Habis" : `Tersisa ${stock} unit`}
              </span>
            </div>
            <div className="h-2.5 w-full overflow-hidden rounded-sm bg-zinc-200">
              <div
                className={cn(
                  "h-full transition-all duration-500",
                  outOfStock ? "bg-zinc-400" : "bg-orange-500",
                )}
                style={{
                  width: `${Math.max(soldPercent, outOfStock ? 100 : 5)}%`,
                }}
              />
            </div>
            <div className="flex justify-between text-xs text-zinc-500 tabular-nums">
              <span>Terjual {sold} unit</span>
              <span>Kuota awal {initialStock} unit</span>
            </div>
          </div>

          <Separator className="bg-zinc-200" />

          {isAdmin ? (
            <div className="space-y-3 rounded-lg border border-zinc-200 bg-zinc-50 p-4">
              <p className="text-sm font-medium text-zinc-700">
                Mode Pratinjau Admin / Admin Toko — akun penjual dan admin tidak
                dapat melakukan pembelian atau checkout.
              </p>
              <Link
                href={manageHref}
                className={cn(
                  buttonVariants({ size: "lg" }),
                  "h-10 w-full rounded-md bg-orange-500 text-white hover:bg-orange-600 sm:w-auto",
                )}
              >
                <Settings2 className="size-4" />
                Kelola Produk & Kuota Stok
              </Link>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="flex items-center gap-4">
                <span className="text-sm font-medium text-zinc-950">Jumlah</span>
                <div className="flex items-center rounded-md border border-zinc-200 bg-white">
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-sm"
                    disabled={quantity <= 1 || outOfStock}
                    onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  >
                    <Minus className="size-4" />
                  </Button>
                  <span className="w-10 text-center text-sm font-semibold tabular-nums text-zinc-950">
                    {outOfStock ? 0 : Math.min(quantity, stock)}
                  </span>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-sm"
                    disabled={quantity >= stock || outOfStock}
                    onClick={() => setQuantity((q) => Math.min(stock, q + 1))}
                  >
                    <Plus className="size-4" />
                  </Button>
                </div>
                <span className="text-xs text-zinc-500">
                  Subtotal:{" "}
                  <strong className="tabular-nums text-zinc-950">
                    {formatRupiah(
                      effectivePrice *
                        (outOfStock ? 0 : Math.min(quantity, stock)),
                    )}
                  </strong>
                </span>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <Button
                  size="lg"
                  variant="outline"
                  disabled={outOfStock || isPending}
                  onClick={() => handleAdd(false)}
                  className="h-11 rounded-full border-zinc-200 bg-white text-[#1D1D1F] hover:bg-zinc-50"
                >
                  <ShoppingCart className="size-4" />
                  Tambah Keranjang
                </Button>
                <Button
                  size="lg"
                  disabled={outOfStock || isPending}
                  onClick={() => handleAdd(true)}
                  className="h-11 rounded-full bg-orange-500 text-white hover:bg-orange-600"
                >
                  <Zap className="size-4 fill-current" />
                  {outOfStock ? "Stok Habis" : "Beli Sekarang"}
                </Button>
              </div>
            </div>
          )}

          <div className="flex items-center gap-2 rounded-md border border-zinc-200 bg-zinc-50 px-3 py-2 text-xs text-zinc-600">
            <ShieldCheck className="size-4 shrink-0 text-emerald-600" />
            <span>
              Checkout dilindungi transaksi atomik PostgreSQL — tidak mungkin
              terjadi stok minus saat rebutan.
            </span>
          </div>

          <Separator className="bg-zinc-200" />

          <div className="space-y-2">
            <h2 className="text-base font-semibold text-zinc-950">
              Deskripsi Produk
            </h2>
            <p className="whitespace-pre-wrap text-sm leading-relaxed text-zinc-500">
              {product.description}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
