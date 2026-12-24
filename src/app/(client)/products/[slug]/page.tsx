import { notFound } from "next/navigation";
import { EnvSetupBanner } from "@/components/env-setup-banner";
import { ProductDetailLive } from "@/components/product-detail-live";
import { getCurrentUser } from "@/lib/auth";
import { isAppConfigured } from "@/lib/env";
import { getProductBySlug } from "@/lib/queries";

export const dynamic = "force-dynamic";

export default async function ProductDetailPage({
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

  const [{ product, dbReady }, user] = await Promise.all([
    getProductBySlug(slug),
    getCurrentUser(),
  ]);

  if (!dbReady) {
    return (
      <div className="space-y-4 py-8">
        <EnvSetupBanner />
      </div>
    );
  }

  if (!product || !product.isActive) {
    notFound();
  }

  return (
    <ProductDetailLive
      product={product}
      isAuthenticated={Boolean(user)}
      isAdmin={user?.role === "ADMIN" || user?.role === "SELLER"}
      manageHref={
        user?.role === "SELLER" ? "/seller/products" : "/admin/products"
      }
    />
  );
}
