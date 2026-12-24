import Link from "next/link";
import { redirect } from "next/navigation";
import { ShieldAlert } from "lucide-react";
import { EnvSetupBanner } from "@/components/env-setup-banner";
import { SellerSidebar } from "@/components/seller-sidebar";
import { buttonVariants } from "@/components/ui/button";
import { getCurrentUser } from "@/lib/auth";
import { isAppConfigured } from "@/lib/env";

export const dynamic = "force-dynamic";

export default async function SellerLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  if (!isAppConfigured()) {
    return (
      <div className="flex min-h-screen flex-col lg:flex-row">
        <SellerSidebar
          storeName="Toko Preview"
          storeSlug="preview"
          ownerEmail="Menunggu .env Supabase"
        />
        <main className="flex-1 p-4 sm:p-6 lg:p-8">
          <EnvSetupBanner className="mb-6" />
          {children}
        </main>
      </div>
    );
  }

  const user = await getCurrentUser();
  if (!user) {
    redirect("/login?next=/seller/dashboard");
  }

  if (user.role !== "SELLER" || !user.store) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-zinc-50 p-4">
        <div className="max-w-md space-y-4 rounded-lg border border-zinc-200 bg-white p-8 text-center">
          <ShieldAlert className="mx-auto size-12 text-destructive" />
          <h1 className="text-xl font-bold">Akses Khusus Admin Toko</h1>
          <p className="text-sm text-muted-foreground">
            Halaman ini hanya dapat diakses oleh akun{" "}
            <strong>Admin Toko (SELLER)</strong>. Daftar sebagai toko baru jika
            ingin berjualan di FlashMarket.
          </p>
          <div className="flex flex-wrap justify-center gap-2">
            <Link
              href="/register?role=SELLER"
              className={buttonVariants({
                className: "bg-emerald-600 text-white hover:bg-emerald-700",
              })}
            >
              Daftar Toko
            </Link>
            <Link href="/" className={buttonVariants({ variant: "outline" })}>
              Kembali
            </Link>
          </div>
        </div>
      </main>
    );
  }

  return (
    <div className="flex min-h-screen flex-col bg-[#F5F5F7] lg:flex-row">
      <SellerSidebar
        storeName={user.store.name}
        storeSlug={user.store.slug}
        ownerEmail={user.email}
      />
      <main className="min-w-0 flex-1 p-4 sm:p-6 lg:p-8">{children}</main>
    </div>
  );
}
