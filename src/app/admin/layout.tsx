import Link from "next/link";
import { redirect } from "next/navigation";
import { ShieldAlert } from "lucide-react";
import { AdminSidebar } from "@/components/admin-sidebar";
import { EnvSetupBanner } from "@/components/env-setup-banner";
import { buttonVariants } from "@/components/ui/button";
import { getCurrentUser } from "@/lib/auth";
import { isAppConfigured } from "@/lib/env";

export const dynamic = "force-dynamic";

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  if (!isAppConfigured()) {
    return (
      <div className="flex min-h-screen flex-col lg:flex-row">
        <AdminSidebar
          adminName="Admin (Preview)"
          adminEmail="Menunggu .env Supabase"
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
    redirect("/login?next=/admin/dashboard");
  }

  if (user.role !== "ADMIN") {
    return (
      <main className="flex min-h-screen items-center justify-center bg-zinc-50 p-4">
        <div className="max-w-md space-y-4 rounded-lg border border-zinc-200 bg-white p-8 text-center">
          <ShieldAlert className="mx-auto size-12 text-destructive" />
          <h1 className="text-xl font-bold">Akses Ditolak</h1>
          <p className="text-sm text-muted-foreground">
            Halaman ini hanya dapat diakses oleh akun dengan role{" "}
            <strong>ADMIN</strong>. Akun Anda saat ini terdaftar sebagai{" "}
            <strong>{user.role}</strong>.
          </p>
          <Link href="/" className={buttonVariants({ className: "bg-orange-600 text-white hover:bg-orange-700" })}>
            Kembali ke Toko
          </Link>
        </div>
      </main>
    );
  }

  return (
    <div className="flex min-h-screen flex-col bg-[#F5F5F7] lg:flex-row">
      <AdminSidebar adminName={user.name} adminEmail={user.email} />
      <main className="min-w-0 flex-1 p-4 sm:p-6 lg:p-8">{children}</main>
    </div>
  );
}
