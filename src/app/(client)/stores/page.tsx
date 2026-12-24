import Link from "next/link";
import { ArrowRight, MapPin, Package, Store, Zap } from "lucide-react";
import { EnvSetupBanner } from "@/components/env-setup-banner";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { getCurrentUser } from "@/lib/auth";
import { isAppConfigured } from "@/lib/env";
import { getActiveStores } from "@/lib/queries";
import { cn } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function StoresDirectoryPage() {
  const configured = isAppConfigured();
  const [{ stores, dbReady }, user] = await Promise.all([
    getActiveStores(),
    configured ? getCurrentUser() : Promise.resolve(null),
  ]);

  return (
    <div className="space-y-6">
      {!configured || !dbReady ? <EnvSetupBanner /> : null}

      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-zinc-950">
            Daftar Toko Marketplace
          </h1>
          <p className="text-sm text-zinc-500">
            Jelajahi berbagai toko penjual terverifikasi di FlashMarket.
          </p>
        </div>

        {!user ? (
          <Link
            href="/register?role=SELLER"
            className={cn(
              buttonVariants(),
              "rounded-full bg-orange-500 px-5 text-white hover:bg-orange-600",
            )}
          >
            <Store className="size-4" />
            Buka Toko Sendiri
          </Link>
        ) : null}
      </div>

      {stores.length === 0 ? (
        <div className="rounded-lg border border-dashed border-zinc-300 bg-white px-6 py-20 text-center">
          <Store className="mx-auto mb-3 size-11 text-zinc-300" />
          <h2 className="text-lg font-semibold text-zinc-950">
            Belum ada toko terdaftar
          </h2>
          <p className="mt-1 text-sm text-zinc-500">
            Jadilah toko pertama yang berjualan di FlashMarket.
          </p>
          <Link
            href="/register?role=SELLER"
            className={cn(
              buttonVariants(),
              "mt-5 rounded-md bg-orange-500 text-white hover:bg-orange-600",
            )}
          >
            Daftar Sebagai Toko
          </Link>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {stores.map((store) => (
            <Card
              key={store.id}
              className="group overflow-hidden rounded-2xl border-0 bg-[#F5F5F7] shadow-none transition-colors hover:bg-zinc-200/70"
            >
              <CardContent className="flex h-full flex-col justify-between gap-4 p-5">
                <div className="space-y-3">
                  <div className="flex items-center gap-3">
                    {store.logoUrl ? (

                      <img
                        src={store.logoUrl}
                        alt={store.name}
                        className="size-12 rounded-md border border-zinc-200 object-cover"
                      />
                    ) : (
                      <span className="flex size-12 items-center justify-center rounded-md border border-zinc-200 bg-zinc-50 text-zinc-700">
                        <Store className="size-5" />
                      </span>
                    )}
                    <div className="min-w-0">
                      <h2 className="truncate font-semibold text-zinc-950 group-hover:text-orange-600">
                        {store.name}
                      </h2>
                      <p className="flex items-center gap-1 text-xs text-zinc-500">
                        <MapPin className="size-3" />
                        {store.city ?? "Indonesia"}
                      </p>
                    </div>
                  </div>

                  <p className="line-clamp-2 text-xs leading-relaxed text-zinc-500">
                    {store.description ??
                      "Menyediakan berbagai produk berkualitas dan promo flash sale menarik."}
                  </p>

                  <div className="flex flex-wrap gap-2">
                    <Badge
                      variant="outline"
                      className="gap-1 rounded-md border-zinc-200 bg-zinc-50 tabular-nums text-zinc-700"
                    >
                      <Package className="size-3" />
                      {store.productCount} Produk
                    </Badge>
                    {store.flashSaleCount > 0 ? (
                      <Badge
                        variant="outline"
                        className="gap-1 rounded-md border-orange-200 bg-orange-50 tabular-nums text-orange-600"
                      >
                        <Zap className="size-3 fill-current" />
                        {store.flashSaleCount} Flash Sale
                      </Badge>
                    ) : null}
                  </div>
                </div>

                <Link
                  href={`/stores/${store.slug}`}
                  className={cn(
                    buttonVariants({ variant: "outline", size: "sm" }),
                    "w-full justify-between rounded-full border-zinc-200 bg-white text-[#1D1D1F] hover:bg-zinc-50",
                  )}
                >
                  Kunjungi Toko
                  <ArrowRight className="size-3.5" />
                </Link>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
