import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, MapPin, Package, Store, Zap } from "lucide-react";
import { EnvSetupBanner } from "@/components/env-setup-banner";
import { ProductCatalogLive } from "@/components/product-catalog-live";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { getCurrentUser } from "@/lib/auth";
import { isAppConfigured } from "@/lib/env";
import { getStoreBySlug } from "@/lib/queries";

export const dynamic = "force-dynamic";

export default async function StoreDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const configured = isAppConfigured();

  if (!configured) {
    return (
      <div className="space-y-4 py-8">
        <EnvSetupBanner />
      </div>
    );
  }

  const [{ store, products, dbReady }, user] = await Promise.all([
    getStoreBySlug(slug),
    getCurrentUser(),
  ]);

  if (!dbReady) {
    return (
      <div className="space-y-4 py-8">
        <EnvSetupBanner />
      </div>
    );
  }

  if (!store) {
    notFound();
  }

  const isPrivileged = user?.role === "ADMIN" || user?.role === "SELLER";

  return (
    <div className="space-y-6">
      <Link
        href="/stores"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-zinc-500 hover:text-zinc-950"
      >
        <ArrowLeft className="size-4" />
        Kembali ke Daftar Toko
      </Link>

      <Card className="rounded-2xl border-0 bg-[#F5F5F7] shadow-none">
        <CardContent className="flex flex-col gap-4 p-6 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-4">
            {store.logoUrl ? (

              <img
                src={store.logoUrl}
                alt={store.name}
                className="size-14 rounded-lg border border-zinc-200 object-cover"
              />
            ) : (
              <span className="flex size-14 shrink-0 items-center justify-center rounded-lg border border-zinc-200 bg-zinc-50 text-zinc-700">
                <Store className="size-7" />
              </span>
            )}
            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-2xl font-bold tracking-tight text-zinc-950">
                  {store.name}
                </h1>
                <Badge
                  variant="outline"
                  className="rounded-md border-emerald-200 bg-emerald-50 text-emerald-700"
                >
                  Toko Aktif
                </Badge>
              </div>
              <p className="flex items-center gap-1.5 text-xs text-zinc-500">
                <MapPin className="size-3.5" />
                {store.city ?? "Indonesia"}
              </p>
              {store.description ? (
                <p className="max-w-2xl text-sm text-zinc-500">
                  {store.description}
                </p>
              ) : null}
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <Badge
              variant="outline"
              className="gap-1 rounded-md border-zinc-200 bg-zinc-50 px-3 py-1 tabular-nums text-zinc-700"
            >
              <Package className="size-3.5" />
              {store.productCount} Produk
            </Badge>
            {store.flashSaleCount > 0 ? (
              <Badge
                variant="outline"
                className="gap-1 rounded-md border-orange-200 bg-orange-50 px-3 py-1 tabular-nums text-orange-600"
              >
                <Zap className="size-3.5 fill-current" />
                {store.flashSaleCount} Flash Sale
              </Badge>
            ) : null}
          </div>
        </CardContent>
      </Card>

      <ProductCatalogLive
        initialProducts={products}
        isAuthenticated={Boolean(user)}
        isAdmin={isPrivileged}
        manageHref={
          user?.role === "SELLER" ? "/seller/products" : "/admin/products"
        }
        hideHero
      />
    </div>
  );
}
