import { EnvSetupBanner } from "@/components/env-setup-banner";
import { GuestDashboard } from "@/components/guest-dashboard";
import { ProductCatalogLive } from "@/components/product-catalog-live";
import { getCurrentUser } from "@/lib/auth";
import { isAppConfigured } from "@/lib/env";
import { getActiveProducts } from "@/lib/queries";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const configured = isAppConfigured();
  const user = configured ? await getCurrentUser() : null;

  if (!user) {
    return (
      <div className="space-y-6">
        {!configured ? <EnvSetupBanner /> : null}
        <GuestDashboard />
      </div>
    );
  }

  const { products, dbReady } = await getActiveProducts();
  return (
    <div className="space-y-6">
      {!configured || !dbReady ? <EnvSetupBanner /> : null}
      <ProductCatalogLive
        initialProducts={products}
        isAuthenticated
        isAdmin={user.role === "ADMIN" || user.role === "SELLER"}
        manageHref={
          user.role === "SELLER" ? "/seller/products" : "/admin/products"
        }
      />
    </div>
  );
}
