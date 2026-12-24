"use client";

import Link from "next/link";
import {
  ChevronRight,
  Clock,
  CreditCard,
  Flame,
  MessageCircle,
  Send,
  ShieldCheck,
  ShoppingBag,
  Store,
  Truck,
  Zap,
} from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export function GuestDashboard() {
  return (
    <div className="space-y-16 pb-10">
      <section className="mx-auto max-w-4xl pt-6 text-center sm:pt-10">
        <p className="text-xs font-semibold tracking-wider text-orange-500 uppercase">
          FlashMarket Multi-Store
        </p>
        <h1 className="mt-3 text-4xl font-bold tracking-tight text-[#1D1D1F] sm:text-6xl sm:leading-[1.05]">
          Belanja cepat.
          <br />
          Buka toko instan.
        </h1>
        <p className="mx-auto mt-5 max-w-2xl text-base leading-relaxed text-zinc-500 sm:text-lg">
          Marketplace real-time dengan stok sinkron di setiap layar, pembayaran
          Midtrans aman, dan panel toko terpisah untuk setiap penjual.
        </p>

        <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
          <Link
            href="/register?role=CLIENT"
            className={cn(
              buttonVariants({ size: "lg" }),
              "h-11 gap-2 rounded-full bg-orange-500 px-6 text-sm font-medium text-white hover:bg-orange-600",
            )}
          >
            Daftar untuk Belanja
          </Link>
          <Link
            href="/register?role=SELLER"
            className={cn(
              buttonVariants({ size: "lg" }),
              "h-11 gap-2 rounded-full bg-[#1D1D1F] px-6 text-sm font-medium text-white hover:bg-zinc-800",
            )}
          >
            Daftar sebagai Toko
          </Link>
        </div>
      </section>

      <section className="overflow-hidden rounded-3xl bg-black px-6 py-12 text-white sm:px-12 sm:py-16">
        <div className="mx-auto grid max-w-5xl items-center gap-10 lg:grid-cols-2">
          <div className="space-y-4">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/10 px-3 py-1 text-[11px] font-semibold tracking-wider text-orange-400 uppercase">
              <Zap className="size-3 fill-current" />
              Performa Transaksi Real-Time
            </span>
            <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">
              Cepat di layar.
              <br />
              Terkunci di server.
            </h2>
            <p className="text-sm leading-relaxed text-zinc-400 sm:text-base">
              Setiap checkout dilindungi transaksi atomik PostgreSQL sehingga
              stok tidak pernah minus. Pembeli dan Admin Toko melihat perubahan
              secara instan.
            </p>
            <div className="flex flex-wrap items-center gap-5 pt-2">
              <Link
                href="/login"
                className="inline-flex items-center gap-1 text-sm font-medium text-orange-400 hover:text-orange-300"
              >
                Masuk ke Akun
                <ChevronRight className="size-4" />
              </Link>
              <Link
                href="/register?role=CLIENT"
                className="inline-flex items-center gap-1 text-sm font-medium text-zinc-300 hover:text-white"
              >
                Buat Akun Pembeli
                <ChevronRight className="size-4" />
              </Link>
            </div>
          </div>

          <div className="relative rounded-2xl border border-white/10 bg-zinc-900/90 p-5">
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <div className="flex items-center gap-2">
                <span className="size-2 rounded-full bg-orange-500" />
                <span className="text-xs font-medium text-zinc-300">
                  Live Stock & Payment Sync
                </span>
              </div>
              <span className="rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-400">
                $transaction Ready
              </span>
            </div>

            <div className="mt-4 space-y-3">
              <div className="flex items-center justify-between rounded-xl border border-white/10 bg-black/50 p-3.5">
                <div>
                  <p className="text-xs font-semibold text-white">
                    Sony WH-1000XM5 Wireless
                  </p>
                  <p className="mt-0.5 text-[11px] text-zinc-400">
                    FlashMarket Official · Promo Aktif
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-sm font-bold tabular-nums text-orange-400">
                    Rp 3.899.000
                  </p>
                  <p className="text-[11px] tabular-nums text-zinc-400">
                    Sisa 7 unit
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2.5 text-center">
                <div className="rounded-xl border border-white/10 bg-black/50 p-3">
                  <p className="text-[11px] text-zinc-400">Pembayaran</p>
                  <p className="mt-0.5 text-xs font-semibold text-white">
                    Midtrans Snap
                  </p>
                </div>
                <div className="rounded-xl border border-white/10 bg-black/50 p-3">
                  <p className="text-[11px] text-zinc-400">Sinkronisasi</p>
                  <p className="mt-0.5 text-xs font-semibold text-orange-400">
                    Supabase Live
                  </p>
                </div>
                <div className="rounded-xl border border-white/10 bg-black/50 p-3">
                  <p className="text-[11px] text-zinc-400">Keamanan</p>
                  <p className="mt-0.5 text-xs font-semibold text-emerald-400">
                    Bcrypt + RLS
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="space-y-6">
        <div className="text-center">
          <p className="text-xs font-semibold tracking-wider text-zinc-500 uppercase">
            Di Dalam Aplikasi
          </p>
          <h2 className="mt-1.5 text-3xl font-bold tracking-tight text-[#1D1D1F] sm:text-4xl">
            Semua yang Anda lihat setelah login.
          </h2>
        </div>

        <div className="grid gap-5 md:grid-cols-2">
          <div className="group relative flex min-h-[380px] flex-col justify-between overflow-hidden rounded-3xl bg-[#F5F5F7] p-7 pb-0 sm:p-9 sm:pb-0">
            <div className="space-y-2">
              <div className="flex items-center gap-2 text-xs font-semibold text-orange-600">
                <ShoppingBag className="size-4" />
                Katalog Real-Time
              </div>
              <h3 className="text-2xl font-bold tracking-tight text-[#1D1D1F]">
                Stok & countdown live.
              </h3>
              <p className="max-w-sm text-sm text-zinc-500">
                Kuota produk berkurang otomatis di layar semua pembeli tanpa
                refresh halaman.
              </p>
            </div>

            <div className="relative mt-6 h-44 select-none">
              <div className="pointer-events-none absolute top-0 left-3 z-10 inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1 text-xs font-semibold tabular-nums text-[#1D1D1F] shadow-sm">
                <Clock className="size-3.5 text-orange-500" />
                02:14:09
              </div>

              <div className="translate-y-4 -rotate-6 transform-gpu transition-transform duration-500 group-hover:-rotate-3">
                <div className="grid grid-cols-2 gap-3 rounded-2xl bg-white p-3.5 shadow-lg shadow-black/5">
                  <div className="space-y-1.5 rounded-xl bg-[#F5F5F7] p-3">
                    <div className="flex items-center justify-between">
                      <span className="rounded-full bg-orange-500 px-2 py-0.5 text-[10px] font-bold text-white">
                        -29%
                      </span>
                      <span className="text-[10px] font-medium text-zinc-500">
                        Stok 7
                      </span>
                    </div>
                    <p className="truncate text-xs font-semibold text-[#1D1D1F]">
                      WH-1000XM5
                    </p>
                    <p className="text-xs font-bold tabular-nums text-orange-500">
                      Rp 3.899.000
                    </p>
                  </div>
                  <div className="space-y-1.5 rounded-xl bg-[#F5F5F7] p-3">
                    <div className="flex items-center justify-between">
                      <span className="inline-flex items-center gap-0.5 rounded-full bg-[#1D1D1F] px-2 py-0.5 text-[10px] font-bold text-white">
                        <Flame className="size-2.5 text-orange-400" />
                        Sisa 3
                      </span>
                      <span className="text-[10px] font-medium text-zinc-500">
                        -35%
                      </span>
                    </div>
                    <p className="truncate text-xs font-semibold text-[#1D1D1F]">
                      Keyboard 75%
                    </p>
                    <p className="text-xs font-bold tabular-nums text-orange-500">
                      Rp 1.199.000
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="group relative flex min-h-[380px] flex-col justify-between overflow-hidden rounded-3xl bg-[#F5F5F7] p-7 pb-0 sm:p-9 sm:pb-0">
            <div className="space-y-2">
              <div className="flex items-center gap-2 text-xs font-semibold text-orange-600">
                <CreditCard className="size-4" />
                Midtrans Snap
              </div>
              <h3 className="text-2xl font-bold tracking-tight text-[#1D1D1F]">
                Checkout multi-toko aman.
              </h3>
              <p className="max-w-sm text-sm text-zinc-500">
                Satu kali bayar untuk banyak toko, lengkap dengan penguncian
                stok atomik.
              </p>
            </div>

            <div className="relative mt-6 h-44 select-none">
              <div className="pointer-events-none absolute right-4 bottom-5 z-20 inline-flex items-center gap-1.5 rounded-full bg-orange-500 px-4 py-2 text-xs font-semibold text-white shadow-md">
                Bayar Sekarang
                <Zap className="size-3.5 fill-current" />
              </div>

              <div className="translate-y-4 -rotate-6 transform-gpu transition-transform duration-500 group-hover:-rotate-3">
                <div className="space-y-2.5 rounded-2xl bg-white p-4 shadow-lg shadow-black/5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-[#1D1D1F]">
                      Ringkasan Pembayaran
                    </span>
                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[10px] font-semibold text-emerald-700">
                      <ShieldCheck className="size-3" />
                      Terverifikasi
                    </span>
                  </div>
                  <p className="text-xl font-bold tabular-nums text-[#1D1D1F]">
                    Rp 5.098.000
                  </p>
                  <div className="flex gap-2">
                    <span className="rounded-full bg-[#F5F5F7] px-2.5 py-1 text-[10px] font-medium text-zinc-600">
                      QRIS / VA Bank
                    </span>
                    <span className="rounded-full bg-[#F5F5F7] px-2.5 py-1 text-[10px] font-medium text-zinc-600">
                      2 Toko
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="group relative flex min-h-[380px] flex-col justify-between overflow-hidden rounded-3xl bg-[#F5F5F7] p-7 pb-0 sm:p-9 sm:pb-0">
            <div className="space-y-2">
              <div className="flex items-center gap-2 text-xs font-semibold text-orange-600">
                <Truck className="size-4" />
                Order Tracking
              </div>
              <h3 className="text-2xl font-bold tracking-tight text-[#1D1D1F]">
                Status pengiriman real-time.
              </h3>
              <p className="max-w-sm text-sm text-zinc-500">
                Progres pesanan berubah otomatis dari Menunggu, Diproses,
                Dikirim, hingga Selesai.
              </p>
            </div>

            <div className="relative mt-6 h-44 select-none">
              <div className="translate-y-4 -rotate-6 transform-gpu transition-transform duration-500 group-hover:-rotate-3">
                <div className="space-y-3 rounded-2xl bg-white p-4 shadow-lg shadow-black/5">
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-xs font-bold text-[#1D1D1F]">
                      FS-20261223-A9F2C1
                    </span>
                    <span className="rounded-full bg-orange-50 px-2.5 py-0.5 text-[10px] font-semibold text-orange-600">
                      Dikirim
                    </span>
                  </div>
                  <div className="grid grid-cols-4 gap-1.5 text-center">
                    {[
                      { label: "Menunggu", state: "done" },
                      { label: "Diproses", state: "done" },
                      { label: "Dikirim", state: "current" },
                      { label: "Selesai", state: "pending" },
                    ].map((step) => (
                      <div
                        key={step.label}
                        className={cn(
                          "rounded-xl px-1.5 py-2 text-[10px] font-semibold",
                          step.state === "current"
                            ? "bg-orange-500 text-white"
                            : step.state === "done"
                              ? "bg-[#F5F5F7] text-[#1D1D1F]"
                              : "bg-[#F5F5F7] text-zinc-400",
                        )}
                      >
                        {step.label}
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="group relative flex min-h-[380px] flex-col justify-between overflow-hidden rounded-3xl bg-[#F5F5F7] p-7 pb-0 sm:p-9 sm:pb-0">
            <div className="space-y-2">
              <div className="flex items-center gap-2 text-xs font-semibold text-orange-600">
                <MessageCircle className="size-4" />
                Live Support
              </div>
              <h3 className="text-2xl font-bold tracking-tight text-[#1D1D1F]">
                Live chat dua arah.
              </h3>
              <p className="max-w-sm text-sm text-zinc-500">
                Tanyakan stok atau status pesanan ke Admin secara langsung tanpa
                berpindah halaman.
              </p>
            </div>

            <div className="relative mt-6 h-44 select-none">
              <div className="translate-y-4 -rotate-6 transform-gpu space-y-2.5 transition-transform duration-500 group-hover:-rotate-3">
                <div className="ml-6 rounded-2xl bg-white p-3.5 shadow-lg shadow-black/5">
                  <p className="text-[10px] font-semibold text-orange-500">
                    Pembeli · 14:02
                  </p>
                  <p className="mt-0.5 text-xs font-medium text-[#1D1D1F]">
                    &ldquo;Min, stok Keyboard 75% masih ada?&rdquo;
                  </p>
                </div>
                <div className="mr-6 flex items-center justify-between gap-2 rounded-2xl bg-white p-3.5 shadow-lg shadow-black/5">
                  <div>
                    <p className="text-[10px] font-semibold text-zinc-400">
                      Admin · Live
                    </p>
                    <p className="mt-0.5 text-xs font-medium text-[#1D1D1F]">
                      &ldquo;Masih 3 unit, silakan checkout.&rdquo;
                    </p>
                  </div>
                  <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-orange-500 text-white">
                    <Send className="size-3.5" />
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="grid gap-5 md:grid-cols-2">
        <div className="flex flex-col justify-between gap-5 rounded-3xl bg-[#F5F5F7] p-7 sm:p-9">
          <div className="space-y-2">
            <ShoppingBag className="size-6 text-orange-500" />
            <h3 className="text-xl font-bold tracking-tight text-[#1D1D1F]">
              Untuk Pembeli
            </h3>
            <p className="text-sm text-zinc-500">
              Akses katalog flash sale lintas toko, keranjang, pembayaran
              Midtrans, dan lacak pesanan live.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-4">
            <Link
              href="/register?role=CLIENT"
              className={cn(
                buttonVariants(),
                "rounded-full bg-orange-500 px-5 text-white hover:bg-orange-600",
              )}
            >
              Daftar Pembeli
            </Link>
            <Link
              href="/stores"
              className="inline-flex items-center gap-1 text-sm font-medium text-[#1D1D1F] hover:text-orange-600"
            >
              Jelajahi Toko
              <ChevronRight className="size-4" />
            </Link>
          </div>
        </div>

        <div className="flex flex-col justify-between gap-5 rounded-3xl bg-[#F5F5F7] p-7 sm:p-9">
          <div className="space-y-2">
            <Store className="size-6 text-[#1D1D1F]" />
            <h3 className="text-xl font-bold tracking-tight text-[#1D1D1F]">
              Untuk Admin Toko
            </h3>
            <p className="text-sm text-zinc-500">
              Kelola produk & kuota stok toko Anda sendiri, pantau omzet live,
              dan proses pengiriman pembeli.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-4">
            <Link
              href="/register?role=SELLER"
              className={cn(
                buttonVariants(),
                "rounded-full bg-[#1D1D1F] px-5 text-white hover:bg-zinc-800",
              )}
            >
              Buka Toko Gratis
            </Link>
            <Link
              href="/login"
              className="inline-flex items-center gap-1 text-sm font-medium text-[#1D1D1F] hover:text-orange-600"
            >
              Masuk Panel Toko
              <ChevronRight className="size-4" />
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
