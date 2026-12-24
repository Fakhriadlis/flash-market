"use client";

import { useMemo, useState } from "react";
import { Search, Sparkles, Zap } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ProductCard } from "@/components/product-card";
import { LiveIndicator } from "@/components/live-indicator";
import { FlashSaleCountdown } from "@/components/flash-sale-countdown";
import { useRealtimeProducts } from "@/hooks/use-realtime";
import { isFlashSaleActive } from "@/lib/pricing";
import type { ProductView } from "@/lib/types";
import { PRODUCT_CATEGORIES } from "@/lib/validations";
import { cn } from "@/lib/utils";

interface ProductCatalogLiveProps {
  initialProducts: ProductView[];
  isAuthenticated: boolean;
  isAdmin?: boolean;
  manageHref?: string;
  hideHero?: boolean;
}

export function ProductCatalogLive({
  initialProducts,
  isAuthenticated,
  isAdmin = false,
  manageHref,
  hideHero = false,
}: ProductCatalogLiveProps) {
  const { products, status, lastUpdatedId } =
    useRealtimeProducts(initialProducts);
  const [filter, setFilter] = useState<"all" | "flash" | "available">("all");
  const [selectedCategory, setSelectedCategory] = useState<string>("Semua");
  const [query, setQuery] = useState("");

  const earliestFlashEnd = useMemo(() => {
    const now = Date.now();
    const ends = products
      .filter(
        (p) =>
          p.isFlashSale &&
          p.flashSaleEnd &&
          new Date(p.flashSaleEnd).getTime() > now,
      )
      .map((p) => p.flashSaleEnd!)
      .sort((a, b) => new Date(a).getTime() - new Date(b).getTime());
    return ends[0] ?? null;
  }, [products]);

  const filteredProducts = useMemo(() => {
    const q = query.trim().toLowerCase();
    return products.filter((p) => {
      if (!p.isActive) return false;
      if (selectedCategory !== "Semua" && p.category !== selectedCategory) {
        return false;
      }
      if (q && !p.name.toLowerCase().includes(q)) return false;

      if (filter === "flash") {
        return isFlashSaleActive({
          price: p.price,
          flashSalePrice: p.flashSalePrice,
          isFlashSale: p.isFlashSale,
          flashSaleStart: p.flashSaleStart ? new Date(p.flashSaleStart) : null,
          flashSaleEnd: p.flashSaleEnd ? new Date(p.flashSaleEnd) : null,
        });
      }
      if (filter === "available") {
        return p.stock > 0;
      }
      return true;
    });
  }, [products, filter, selectedCategory, query]);

  return (
    <div className="space-y-6">
      {!hideHero ? (
        <section className="rounded-3xl bg-[#F5F5F7] p-6 sm:p-10">
          <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
            <div className="max-w-xl space-y-2.5">
              <p className="inline-flex items-center gap-1.5 text-xs font-semibold tracking-wider text-orange-500 uppercase">
                <Zap className="size-3.5 fill-current" />
                Flash Sale Real-Time
              </p>
              <h1 className="text-3xl font-bold tracking-tight text-[#1D1D1F] sm:text-4xl">
                Promo pilihan hari ini.
              </h1>
              <p className="text-sm text-zinc-500 sm:text-base">
                Sisa stok terupdate otomatis di setiap layar. Checkout
                dilindungi transaksi atomik bebas oversell.
              </p>
            </div>

            <div className="flex flex-col items-start gap-2.5 rounded-2xl bg-white p-5 lg:items-end">
              <LiveIndicator status={status} label="LIVE" />
              {earliestFlashEnd ? (
                <div className="space-y-1 lg:text-right">
                  <p className="text-xs font-medium text-zinc-500">
                    Berakhir dalam
                  </p>
                  <FlashSaleCountdown endTime={earliestFlashEnd} />
                </div>
              ) : (
                <div className="flex items-center gap-1.5 text-xs text-zinc-500">
                  <Sparkles className="size-3.5 text-orange-500" />
                  <span>Pantau promo terbaru setiap hari</span>
                </div>
              )}
            </div>
          </div>
        </section>
      ) : null}

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <Tabs
          value={filter}
          onValueChange={(val) =>
            setFilter(val as "all" | "flash" | "available")
          }
        >
          <TabsList className="rounded-full bg-[#F5F5F7] p-1">
            <TabsTrigger value="all" className="rounded-full px-4 text-xs">
              Semua
            </TabsTrigger>
            <TabsTrigger value="flash" className="rounded-full px-4 text-xs">
              Flash Sale
            </TabsTrigger>
            <TabsTrigger
              value="available"
              className="rounded-full px-4 text-xs"
            >
              Stok Tersedia
            </TabsTrigger>
          </TabsList>
        </Tabs>

        <div className="relative w-full sm:w-72">
          <Search className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-zinc-400" />
          <Input
            placeholder="Cari produk..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="h-9 rounded-full border-zinc-200 bg-[#F5F5F7] pl-9 text-xs focus-visible:bg-white"
          />
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {["Semua", ...PRODUCT_CATEGORIES].map((cat) => {
          const active = selectedCategory === cat;
          return (
            <button
              key={cat}
              type="button"
              onClick={() => setSelectedCategory(cat)}
              className={cn(
                "rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors",
                active
                  ? "bg-[#1D1D1F] text-white"
                  : "bg-[#F5F5F7] text-zinc-600 hover:bg-zinc-200/70 hover:text-[#1D1D1F]",
              )}
            >
              {cat}
            </button>
          );
        })}
      </div>

      {filteredProducts.length === 0 ? (
        <div className="rounded-lg border border-dashed border-zinc-300 bg-white px-6 py-16 text-center">
          <Zap className="mx-auto mb-3 size-9 text-zinc-300" />
          <h2 className="text-base font-semibold text-zinc-950">
            Belum ada produk ditemukan
          </h2>
          <p className="mt-1 text-sm text-zinc-500">
            {products.length === 0
              ? "Belum ada produk flash sale aktif."
              : "Coba ubah filter atau kata kunci pencarian Anda."}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 lg:grid-cols-4">
          {filteredProducts.map((product) => (
            <ProductCard
              key={product.id}
              product={product}
              highlighted={lastUpdatedId === product.id}
              isAuthenticated={isAuthenticated}
              isAdmin={isAdmin}
              manageHref={manageHref}
            />
          ))}
        </div>
      )}
    </div>
  );
}
