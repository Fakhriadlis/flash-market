"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  ArrowLeft,
  ExternalLink,
  LayoutDashboard,
  LogOut,
  Menu,
  Package,
  Settings,
  ShoppingBag,
  Store,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { logoutAction } from "@/actions/auth";
import { cn } from "@/lib/utils";

const SELLER_LINKS = [
  { href: "/seller/dashboard", label: "Dashboard Toko", icon: LayoutDashboard },
  { href: "/seller/products", label: "Produk & Stok", icon: Package },
  { href: "/seller/orders", label: "Pesanan Masuk", icon: ShoppingBag },
  { href: "/seller/settings", label: "Profil Toko", icon: Settings },
];

export function SellerSidebar({
  storeName,
  storeSlug,
  ownerEmail,
}: {
  storeName: string;
  storeSlug: string;
  ownerEmail: string;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [isPending, startTransition] = useTransition();

  function handleLogout() {
    startTransition(async () => {
      const result = await logoutAction();
      if (result.success) {
        toast.success("Berhasil keluar.");
        router.push("/login");
        router.refresh();
      }
    });
  }

  const navContent = (onNavigate?: () => void) => (
    <div className="flex h-full flex-col bg-white">
      <div className="flex h-16 items-center gap-2.5 border-b border-zinc-200 px-5">
        <span className="flex size-8 items-center justify-center rounded-md bg-orange-500 text-white">
          <Store className="size-4" />
        </span>
        <div className="min-w-0">
          <p className="truncate text-sm font-bold leading-none text-zinc-950">
            {storeName}
          </p>
          <p className="mt-0.5 text-[10px] font-medium tracking-wider text-zinc-500 uppercase">
            Admin Toko
          </p>
        </div>
      </div>

      <nav className="flex-1 space-y-1 p-3">
        {SELLER_LINKS.map((item) => {
          const Icon = item.icon;
          const active = pathname.startsWith(item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={onNavigate}
              className={cn(
                "flex items-center gap-2.5 rounded-md px-3 py-2 text-sm font-medium transition-colors",
                active
                  ? "border-l-2 border-orange-500 bg-orange-50 text-orange-600"
                  : "text-zinc-500 hover:bg-zinc-50 hover:text-zinc-950",
              )}
            >
              <Icon className="size-4" />
              {item.label}
            </Link>
          );
        })}
      </nav>

      <div className="space-y-2 border-t border-zinc-200 p-3">
        <Link
          href={`/stores/${storeSlug}`}
          onClick={onNavigate}
          className="flex items-center gap-2 rounded-md px-3 py-2 text-xs font-medium text-orange-600 hover:bg-orange-50"
        >
          <ExternalLink className="size-3.5" />
          Lihat Halaman Toko
        </Link>
        <Link
          href="/"
          onClick={onNavigate}
          className="flex items-center gap-2 rounded-md px-3 py-2 text-xs font-medium text-zinc-500 hover:bg-zinc-50 hover:text-zinc-950"
        >
          <ArrowLeft className="size-3.5" />
          Kembali ke Marketplace
        </Link>
        <div className="rounded-md border border-zinc-200 bg-zinc-50 px-3 py-2">
          <p className="truncate text-xs font-semibold text-zinc-950">
            {storeName}
          </p>
          <p className="truncate text-[11px] text-zinc-500">{ownerEmail}</p>
        </div>
        <Button
          variant="outline"
          size="sm"
          disabled={isPending}
          onClick={handleLogout}
          className="w-full justify-start gap-2 rounded-md border-zinc-200 text-destructive hover:text-destructive"
        >
          <LogOut className="size-3.5" />
          Keluar
        </Button>
      </div>
    </div>
  );

  return (
    <>
      <aside className="hidden w-64 shrink-0 border-r border-zinc-200 bg-white lg:block">
        <div className="sticky top-0 h-screen">{navContent()}</div>
      </aside>

      <header className="sticky top-0 z-40 flex h-14 items-center justify-between border-b border-zinc-200 bg-white px-4 lg:hidden">
        <div className="flex items-center gap-2">
          <span className="flex size-7 items-center justify-center rounded-md bg-orange-500 text-white">
            <Store className="size-3.5" />
          </span>
          <span className="max-w-48 truncate text-sm font-bold text-zinc-950">
            {storeName}
          </span>
        </div>
        <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
          <SheetTrigger
            render={
              <Button variant="ghost" size="icon" aria-label="Buka menu" />
            }
          >
            <Menu className="size-5" />
          </SheetTrigger>
          <SheetContent side="left" className="w-64 p-0">
            <SheetHeader className="sr-only">
              <SheetTitle>Navigasi Admin Toko</SheetTitle>
            </SheetHeader>
            {navContent(() => setMobileOpen(false))}
          </SheetContent>
        </Sheet>
      </header>
    </>
  );
}
