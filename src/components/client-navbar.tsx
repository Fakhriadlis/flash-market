"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  LayoutDashboard,
  LogOut,
  Menu,
  PackageCheck,
  ShoppingCart,
  Store,
  User,
  Zap,
} from "lucide-react";
import { toast } from "sonner";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { logoutAction } from "@/actions/auth";
import type { AuthenticatedUser } from "@/lib/auth";
import { cn } from "@/lib/utils";

interface ClientNavbarProps {
  user: AuthenticatedUser | null;
  cartCount: number;
}

const NAV_LINKS = [
  { href: "/", label: "Flash Sale", clientOnly: false },
  { href: "/stores", label: "Toko", clientOnly: false },
  { href: "/dashboard", label: "Dashboard", clientOnly: true },
  { href: "/orders", label: "Pesanan", clientOnly: true },
];

export function ClientNavbar({ user, cartCount }: ClientNavbarProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [isPending, startTransition] = useTransition();

  function handleLogout() {
    startTransition(async () => {
      const result = await logoutAction();
      if (result.success) {
        toast.success("Berhasil keluar dari akun.");
        router.push("/");
        router.refresh();
      } else {
        toast.error(result.error);
      }
    });
  }

  const initials = user?.name
    ? user.name
        .split(" ")
        .slice(0, 2)
        .map((n) => n[0]?.toUpperCase())
        .join("")
    : "U";

  return (
    <header className="sticky top-0 z-40 border-b border-zinc-200/80 bg-white/80 backdrop-blur-xl">
      <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
        <Link href="/" className="flex items-center gap-2">
          <span className="flex size-7 items-center justify-center rounded-lg bg-[#1D1D1F] text-white">
            <Zap className="size-3.5 fill-current text-orange-500" />
          </span>
          <span className="text-sm font-semibold tracking-tight text-[#1D1D1F]">
            FlashMarket
          </span>
        </Link>

        <nav className="hidden items-center gap-6 md:flex">
          {user ? (
            NAV_LINKS.filter(
              (link) => !link.clientOnly || user.role === "CLIENT",
            ).map((link) => {
              const active =
                link.href === "/"
                  ? pathname === "/"
                  : pathname.startsWith(link.href);
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  className={cn(
                    "text-xs font-medium transition-colors",
                    active
                      ? "text-[#1D1D1F]"
                      : "text-zinc-500 hover:text-[#1D1D1F]",
                  )}
                >
                  {link.label}
                </Link>
              );
            })
          ) : (
            <Link
              href="/"
              className={cn(
                "text-xs font-medium transition-colors",
                pathname === "/"
                  ? "text-[#1D1D1F]"
                  : "text-zinc-500 hover:text-[#1D1D1F]",
              )}
            >
              Overview
            </Link>
          )}
        </nav>

        <div className="flex items-center gap-2">
          {user?.role === "ADMIN" ? (
            <Link
              href="/admin/dashboard"
              className={cn(
                buttonVariants({ size: "sm" }),
                "h-8 gap-1.5 rounded-full bg-[#1D1D1F] px-3.5 text-xs font-medium text-white hover:bg-zinc-800",
              )}
            >
              <LayoutDashboard className="size-3.5" />
              <span className="hidden sm:inline">Panel Admin</span>
            </Link>
          ) : user?.role === "SELLER" ? (
            <Link
              href="/seller/dashboard"
              className={cn(
                buttonVariants({ size: "sm" }),
                "h-8 gap-1.5 rounded-full bg-[#1D1D1F] px-3.5 text-xs font-medium text-white hover:bg-zinc-800",
              )}
            >
              <Store className="size-3.5" />
              <span className="hidden sm:inline">Panel Toko</span>
            </Link>
          ) : user?.role === "CLIENT" ? (
            <Link
              href="/cart"
              className={cn(
                buttonVariants({ variant: "ghost", size: "sm" }),
                "relative h-8 gap-1.5 rounded-full px-3 text-xs font-medium text-[#1D1D1F] hover:bg-[#F5F5F7]",
              )}
            >
              <ShoppingCart className="size-3.5" />
              <span className="hidden sm:inline">Keranjang</span>
              {cartCount > 0 ? (
                <span className="inline-flex min-w-4 items-center justify-center rounded-full bg-orange-500 px-1.5 py-0.5 text-[10px] font-bold leading-none tabular-nums text-white">
                  {cartCount}
                </span>
              ) : null}
            </Link>
          ) : null}

          {user ? (
            <DropdownMenu>
              <DropdownMenuTrigger
                render={
                  <Button
                    variant="ghost"
                    className="h-8 gap-2 rounded-full px-2 text-[#1D1D1F] hover:bg-[#F5F5F7]"
                  />
                }
              >
                <Avatar className="size-6">
                  <AvatarFallback className="bg-[#F5F5F7] text-[11px] font-semibold text-[#1D1D1F]">
                    {initials}
                  </AvatarFallback>
                </Avatar>
                <span className="hidden max-w-28 truncate text-xs font-medium sm:inline">
                  {user.name}
                </span>
              </DropdownMenuTrigger>
              <DropdownMenuContent
                align="end"
                className="w-56 rounded-2xl border-zinc-200 bg-white/95 p-1.5 backdrop-blur-xl"
              >
                <div className="px-2.5 py-2">
                  <p className="truncate text-xs font-semibold text-[#1D1D1F]">
                    {user.name}
                  </p>
                  <p className="truncate text-[11px] text-zinc-500">
                    {user.email}
                  </p>
                </div>
                <DropdownMenuSeparator />
                {user.role === "ADMIN" ? (
                  <DropdownMenuItem
                    render={
                      <Link
                        href="/admin/dashboard"
                        className="cursor-pointer rounded-xl text-xs"
                      />
                    }
                  >
                    <LayoutDashboard className="size-3.5" />
                    Dashboard Admin
                  </DropdownMenuItem>
                ) : user.role === "SELLER" ? (
                  <>
                    <DropdownMenuItem
                      render={
                        <Link
                          href="/seller/dashboard"
                          className="cursor-pointer rounded-xl text-xs"
                        />
                      }
                    >
                      <Store className="size-3.5" />
                      Panel Admin Toko
                    </DropdownMenuItem>
                    {user.store ? (
                      <DropdownMenuItem
                        render={
                          <Link
                            href={`/stores/${user.store.slug}`}
                            className="cursor-pointer rounded-xl text-xs"
                          />
                        }
                      >
                        <PackageCheck className="size-3.5" />
                        Lihat Halaman Toko
                      </DropdownMenuItem>
                    ) : null}
                  </>
                ) : (
                  <>
                    <DropdownMenuItem
                      render={
                        <Link
                          href="/dashboard"
                          className="cursor-pointer rounded-xl text-xs"
                        />
                      }
                    >
                      <LayoutDashboard className="size-3.5" />
                      Dashboard Saya
                    </DropdownMenuItem>
                    <DropdownMenuItem
                      render={
                        <Link
                          href="/orders"
                          className="cursor-pointer rounded-xl text-xs"
                        />
                      }
                    >
                      <PackageCheck className="size-3.5" />
                      Pesanan Saya
                    </DropdownMenuItem>
                  </>
                )}
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  disabled={isPending}
                  onClick={handleLogout}
                  className="cursor-pointer rounded-xl text-xs text-destructive focus:text-destructive"
                >
                  <LogOut className="size-3.5" />
                  Keluar
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          ) : (
            <div className="hidden items-center gap-2 sm:flex">
              <Link
                href="/login"
                className={cn(
                  buttonVariants({ variant: "ghost", size: "sm" }),
                  "h-8 rounded-full px-3 text-xs font-medium text-zinc-600 hover:bg-[#F5F5F7] hover:text-[#1D1D1F]",
                )}
              >
                Masuk
              </Link>
              <Link
                href="/register?role=CLIENT"
                className={cn(
                  buttonVariants({ size: "sm" }),
                  "h-8 rounded-full bg-orange-500 px-3.5 text-xs font-medium text-white hover:bg-orange-600",
                )}
              >
                Mulai
              </Link>
            </div>
          )}

          <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
            <SheetTrigger
              render={
                <Button
                  variant="ghost"
                  size="icon"
                  className="size-8 rounded-full md:hidden"
                  aria-label="Menu"
                />
              }
            >
              <Menu className="size-4" />
            </SheetTrigger>
            <SheetContent side="right" className="w-72 bg-white">
              <SheetHeader>
                <SheetTitle className="flex items-center gap-2 text-sm text-[#1D1D1F]">
                  <Zap className="size-4 text-orange-500" />
                  FlashMarket
                </SheetTitle>
              </SheetHeader>
              <div className="mt-6 flex flex-col gap-1 px-2">
                {user ? (
                  NAV_LINKS.filter(
                    (link) => !link.clientOnly || user.role === "CLIENT",
                  ).map((link) => (
                    <Link
                      key={link.href}
                      href={link.href}
                      onClick={() => setMobileOpen(false)}
                      className="rounded-xl px-3 py-2 text-sm font-medium text-zinc-700 hover:bg-[#F5F5F7] hover:text-[#1D1D1F]"
                    >
                      {link.label}
                    </Link>
                  ))
                ) : (
                  <Link
                    href="/"
                    onClick={() => setMobileOpen(false)}
                    className="rounded-xl px-3 py-2 text-sm font-medium text-zinc-700 hover:bg-[#F5F5F7] hover:text-[#1D1D1F]"
                  >
                    Overview
                  </Link>
                )}

                {user?.role === "ADMIN" ? (
                  <Link
                    href="/admin/dashboard"
                    onClick={() => setMobileOpen(false)}
                    className="flex items-center gap-2 rounded-xl px-3 py-2 text-sm font-medium text-orange-600 hover:bg-orange-50"
                  >
                    <LayoutDashboard className="size-4" />
                    Dashboard Admin
                  </Link>
                ) : user?.role === "SELLER" ? (
                  <Link
                    href="/seller/dashboard"
                    onClick={() => setMobileOpen(false)}
                    className="flex items-center gap-2 rounded-xl px-3 py-2 text-sm font-medium text-orange-600 hover:bg-orange-50"
                  >
                    <Store className="size-4" />
                    Panel Admin Toko
                  </Link>
                ) : null}

                {!user ? (
                  <div className="mt-4 flex flex-col gap-2 border-t border-zinc-200 pt-4">
                    <Link
                      href="/login"
                      onClick={() => setMobileOpen(false)}
                      className={cn(
                        buttonVariants({ variant: "outline" }),
                        "w-full rounded-full border-zinc-200",
                      )}
                    >
                      <User className="size-4" />
                      Masuk
                    </Link>
                    <Link
                      href="/register?role=SELLER"
                      onClick={() => setMobileOpen(false)}
                      className={cn(
                        buttonVariants({ variant: "outline" }),
                        "w-full rounded-full border-zinc-200",
                      )}
                    >
                      <Store className="size-4" />
                      Daftar sebagai Toko
                    </Link>
                    <Link
                      href="/register?role=CLIENT"
                      onClick={() => setMobileOpen(false)}
                      className={cn(
                        buttonVariants(),
                        "w-full rounded-full bg-orange-500 text-white hover:bg-orange-600",
                      )}
                    >
                      Daftar untuk Belanja
                    </Link>
                  </div>
                ) : null}
              </div>
            </SheetContent>
          </Sheet>
        </div>
      </div>
    </header>
  );
}
