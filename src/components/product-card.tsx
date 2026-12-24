"use client";

import { useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Flame, Settings2, ShoppingCart, Store, Zap } from "lucide-react";
import { toast } from "sonner";
import { Button, buttonVariants } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { FlashSaleCountdown } from "@/components/flash-sale-countdown";
import { addToCartAction } from "@/actions/cart";
import {
  formatRupiah,
  getDiscountPercentage,
  getEffectivePrice,
  isFlashSaleActive,
} from "@/lib/pricing";
import type { ProductView } from "@/lib/types";
import { cn } from "@/lib/utils";

interface ProductCardProps {
  product: ProductView;
  highlighted?: boolean;
  isAuthenticated: boolean;
  isAdmin?: boolean;
  manageHref?: string;
}

export function ProductCard({
  product,
  highlighted = false,
  isAuthenticated,
  isAdmin = false,
  manageHref = "/admin/products",
}: ProductCardProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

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
  const sold = Math.max(0, product.initialStock - product.stock);
  const soldPercent =
    product.initialStock > 0
      ? Math.min(100, Math.round((sold / product.initialStock) * 100))
      : 0;
  const outOfStock = product.stock <= 0;

  function handleQuickAdd(e: React.MouseEvent) {
    e.preventDefault();
    e.stopPropagation();

    if (!isAuthenticated) {
      toast.info("Silakan login untuk menambahkan ke keranjang.");
      router.push(`/login?next=/products/${product.slug}`);
      return;
    }

    startTransition(async () => {
      const result = await addToCartAction({
        productId: product.id,
        quantity: 1,
      });
      if (result.success) {
        toast.success(`"${product.name}" ditambahkan ke keranjang.`);
        router.refresh();
      } else {
        toast.error(result.error);
      }
    });
  }

  return (
    <Card
      className={cn(
        "group overflow-hidden rounded-2xl border border-zinc-200/80 bg-white py-0 shadow-none transition-all duration-300 hover:border-zinc-300",
        highlighted && "border-orange-500 ring-1 ring-orange-500",
      )}
    >
      <Link href={`/products/${product.slug}`} className="block">
        <div className="relative aspect-square overflow-hidden bg-[#F5F5F7]">
          <img
            src={product.imageUrl}
            alt={product.name}
            className={cn(
              "size-full object-cover transition-transform duration-300 group-hover:scale-[1.03]",
              outOfStock && "opacity-60 grayscale",
            )}
          />

          <div className="absolute top-3 left-3 flex flex-wrap gap-1.5">
            {flashActive ? (
              <Badge className="gap-1 rounded-full border-0 bg-orange-500 px-2.5 text-[11px] font-bold tabular-nums text-white">
                <Zap className="size-3 fill-current" />-{discount}%
              </Badge>
            ) : null}
            {outOfStock ? (
              <Badge
                variant="secondary"
                className="rounded-full bg-[#1D1D1F] px-2.5 text-white"
              >
                Habis
              </Badge>
            ) : product.stock <= 5 ? (
              <Badge
                variant="outline"
                className="gap-1 rounded-full border-zinc-200 bg-white/90 px-2.5 text-orange-600 tabular-nums backdrop-blur"
              >
                <Flame className="size-3" />
                Sisa {product.stock}
              </Badge>
            ) : null}
          </div>

          {flashActive && product.flashSaleEnd ? (
            <div className="absolute right-3 bottom-3">
              <FlashSaleCountdown endTime={product.flashSaleEnd} compact />
            </div>
          ) : null}
        </div>
      </Link>

      <CardContent className="flex flex-col gap-3 p-3.5 sm:p-4">
        <div className="flex flex-wrap items-center gap-1.5">
          {product.store ? (
            <Link
              href={`/stores/${product.store.slug}`}
              className="inline-flex max-w-full items-center gap-1 rounded-full bg-[#F5F5F7] px-2.5 py-0.5 text-[11px] font-medium text-zinc-600 transition-colors hover:text-[#1D1D1F]"
            >
              <Store className="size-3 shrink-0 text-zinc-400" />
              <span className="truncate">{product.store.name}</span>
            </Link>
          ) : null}
          <span className="rounded-full bg-[#F5F5F7] px-2 py-0.5 text-[10px] font-medium text-zinc-500">
            {product.category}
          </span>
        </div>

        <Link href={`/products/${product.slug}`} className="space-y-1">
          <h3 className="line-clamp-2 min-h-[2.5rem] text-sm font-semibold leading-snug text-[#1D1D1F] group-hover:text-orange-600">
            {product.name}
          </h3>
          <div className="flex items-baseline gap-2">
            <span
              className={cn(
                "text-base font-bold tabular-nums sm:text-lg",
                flashActive ? "text-orange-500" : "text-zinc-950",
              )}
            >
              {formatRupiah(effectivePrice)}
            </span>
            {flashActive ? (
              <span className="text-xs text-zinc-400 line-through tabular-nums">
                {formatRupiah(product.price)}
              </span>
            ) : null}
          </div>
        </Link>

        <div className="space-y-1">
          <div className="h-1.5 w-full overflow-hidden rounded-sm bg-zinc-100">
            <div
              className={cn(
                "h-full transition-all duration-500",
                outOfStock ? "bg-zinc-400" : "bg-orange-500",
              )}
              style={{ width: `${Math.max(soldPercent, outOfStock ? 100 : 6)}%` }}
            />
          </div>
          <div className="flex items-center justify-between text-[11px] text-zinc-500 tabular-nums">
            <span className="font-medium text-zinc-700">
              Terjual {sold}/{product.initialStock}
            </span>
            <span
              className={cn(
                "font-semibold",
                highlighted ? "text-orange-500" : "text-zinc-950",
              )}
            >
              Stok: {product.stock}
            </span>
          </div>
        </div>

        {isAdmin ? (
          <Link
            href={manageHref}
            className={cn(
              buttonVariants({ variant: "outline", size: "sm" }),
              "h-9 w-full rounded-full border-zinc-200 bg-white text-[#1D1D1F] hover:bg-[#F5F5F7]",
            )}
          >
            <Settings2 className="size-3.5" />
            Kelola Produk
          </Link>
        ) : (
          <Button
            size="sm"
            disabled={outOfStock || isPending}
            onClick={handleQuickAdd}
            className="h-9 w-full rounded-full bg-[#1D1D1F] text-white hover:bg-orange-500 disabled:bg-zinc-200 disabled:text-zinc-500"
          >
            <ShoppingCart className="size-3.5" />
            {outOfStock
              ? "Stok Habis"
              : isPending
                ? "Menambahkan..."
                : "Tambah Keranjang"}
          </Button>
        )}
      </CardContent>
    </Card>
  );
}
