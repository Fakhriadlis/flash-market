import Link from "next/link";
import { redirect } from "next/navigation";
import { getCartAction } from "@/actions/cart";
import { CartClient } from "@/components/cart-client";
import { EnvSetupBanner } from "@/components/env-setup-banner";
import { buttonVariants } from "@/components/ui/button";
import { getCurrentUser } from "@/lib/auth";
import { isAppConfigured } from "@/lib/env";

export const dynamic = "force-dynamic";

export default async function CartPage() {
  if (!isAppConfigured()) {
    return (
      <div className="space-y-4">
        <h1 className="text-2xl font-bold tracking-tight">Keranjang Belanja</h1>
        <EnvSetupBanner />
      </div>
    );
  }

  const user = await getCurrentUser();
  if (!user) {
    redirect("/login?next=/cart");
  }

  if (user.role === "ADMIN") {
    redirect("/admin/products");
  }
  if (user.role === "SELLER") {
    redirect("/seller/products");
  }

  const cartResult = await getCartAction();

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Keranjang Belanja</h1>
          <p className="text-sm text-muted-foreground">
            Periksa jumlah item sebelum kuota flash sale habis.
          </p>
        </div>
        <Link href="/" className={buttonVariants({ variant: "outline", size: "sm" })}>
          Tambah Produk
        </Link>
      </div>

      {cartResult.success ? (
        <CartClient
          initialCart={cartResult.data}
          defaultRecipientName={user.name}
        />
      ) : (
        <div className="rounded-xl border border-destructive/30 bg-destructive/10 p-4 text-sm text-destructive">
          {cartResult.error}
        </div>
      )}
    </div>
  );
}
