"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Loader2, ShoppingBag, Store, Zap } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import type { ActionResult } from "@/lib/action-result";
import type { AuthenticatedUser } from "@/lib/auth";
import { cn } from "@/lib/utils";

export function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextPath = searchParams.get("next") || "/";
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    startTransition(async () => {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const result = (await response.json()) as ActionResult<AuthenticatedUser>;

      if (!result.success) {
        setError(result.error);
        toast.error(result.error);
        return;
      }

      toast.success(`Selamat datang, ${result.data.name}.`);
      if (nextPath !== "/" && nextPath.startsWith("/")) {
        router.push(nextPath);
      } else if (result.data.role === "ADMIN") {
        router.push("/admin/dashboard");
      } else if (result.data.role === "SELLER") {
        router.push("/seller/dashboard");
      } else {
        router.push("/dashboard");
      }
      router.refresh();
    });
  }

  return (
    <Card className="w-full max-w-md rounded-2xl border-zinc-200/80 bg-white shadow-none">
      <CardHeader className="space-y-2 text-center">
        <Link
          href="/"
          className="mx-auto flex size-10 items-center justify-center rounded-md bg-orange-500 text-white"
        >
          <Zap className="size-5 fill-current" />
        </Link>
        <CardTitle className="text-2xl font-bold text-zinc-950">
          Masuk ke FlashMarket
        </CardTitle>
        <CardDescription className="text-zinc-500">
          Masuk sebagai Pembeli, Admin Toko, atau Admin Marketplace.
        </CardDescription>
      </CardHeader>

      <form onSubmit={handleSubmit}>
        <CardContent className="space-y-4">
          {error ? (
            <div className="rounded-md border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700">
              {error}
            </div>
          ) : null}

          <div className="space-y-1.5">
            <Label htmlFor="login-email" className="text-zinc-950">
              Email
            </Label>
            <Input
              id="login-email"
              type="email"
              placeholder="nama@email.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              autoComplete="email"
              className="rounded-md border-zinc-200"
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="login-password" className="text-zinc-950">
              Password
            </Label>
            <Input
              id="login-password"
              type="password"
              placeholder="Minimal 6 karakter"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              autoComplete="current-password"
              className="rounded-md border-zinc-200"
            />
          </div>
        </CardContent>

        <CardFooter className="flex flex-col gap-3 pt-4">
          <Button
            type="submit"
            disabled={isPending}
            className="h-10 w-full rounded-full bg-orange-500 text-white hover:bg-orange-600"
          >
            {isPending ? (
              <>
                <Loader2 className="size-4 animate-spin" />
                Memproses...
              </>
            ) : (
              "Masuk"
            )}
          </Button>
          <p className="text-center text-sm text-zinc-500">
            Belum punya akun?{" "}
            <Link
              href="/register"
              className="font-semibold text-orange-600 hover:underline"
            >
              Daftar sekarang
            </Link>
          </p>
        </CardFooter>
      </form>
    </Card>
  );
}

export function RegisterForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialRole =
    searchParams.get("role")?.toUpperCase() === "SELLER" ? "SELLER" : "CLIENT";

  const [accountType, setAccountType] = useState<"CLIENT" | "SELLER">(
    initialRole,
  );
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [storeName, setStoreName] = useState("");
  const [storeCity, setStoreCity] = useState("");
  const [storeDescription, setStoreDescription] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    startTransition(async () => {
      const response = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          email,
          password,
          accountType,
          storeName: accountType === "SELLER" ? storeName : "",
          storeCity: accountType === "SELLER" ? storeCity : "",
          storeDescription: accountType === "SELLER" ? storeDescription : "",
        }),
      });
      const result = (await response.json()) as ActionResult<{
        needsEmailConfirmation: boolean;
        role: "CLIENT" | "SELLER";
      }>;

      if (!result.success) {
        setError(result.error);
        toast.error(result.error);
        return;
      }

      if (result.data.needsEmailConfirmation) {
        toast.success(
          "Akun berhasil dibuat. Cek email Anda untuk verifikasi lalu login.",
        );
        router.push("/login");
      } else if (result.data.role === "SELLER") {
        toast.success("Toko berhasil dibuat. Selamat datang di Panel Toko.");
        router.push("/seller/dashboard");
        router.refresh();
      } else {
        toast.success("Akun berhasil dibuat. Selamat datang di dashboard Anda.");
        router.push("/dashboard");
        router.refresh();
      }
    });
  }

  return (
    <Card className="w-full max-w-lg rounded-2xl border-zinc-200/80 bg-white shadow-none">
      <CardHeader className="space-y-2 text-center">
        <Link
          href="/"
          className="mx-auto flex size-10 items-center justify-center rounded-md bg-orange-500 text-white"
        >
          {accountType === "SELLER" ? (
            <Store className="size-5" />
          ) : (
            <Zap className="size-5 fill-current" />
          )}
        </Link>
        <CardTitle className="text-2xl font-bold text-zinc-950">
          {accountType === "SELLER"
            ? "Buka Toko di FlashMarket"
            : "Daftar Akun Pembeli"}
        </CardTitle>
        <CardDescription className="text-zinc-500">
          Pilih peran Anda — email tetap unik untuk setiap akun.
        </CardDescription>
      </CardHeader>

      <form onSubmit={handleSubmit}>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => setAccountType("CLIENT")}
              className={cn(
                "flex flex-col items-center gap-1.5 rounded-md border p-3 text-center transition-colors",
                accountType === "CLIENT"
                  ? "border-orange-500 bg-orange-50 text-orange-600"
                  : "border-zinc-200 bg-white text-zinc-700 hover:border-zinc-300",
              )}
            >
              <ShoppingBag className="size-5" />
              <span className="text-xs font-semibold">Pembeli (Belanja)</span>
            </button>
            <button
              type="button"
              onClick={() => setAccountType("SELLER")}
              className={cn(
                "flex flex-col items-center gap-1.5 rounded-md border p-3 text-center transition-colors",
                accountType === "SELLER"
                  ? "border-orange-500 bg-orange-50 text-orange-600"
                  : "border-zinc-200 bg-white text-zinc-700 hover:border-zinc-300",
              )}
            >
              <Store className="size-5" />
              <span className="text-xs font-semibold">Admin Toko (Jualan)</span>
            </button>
          </div>

          {error ? (
            <div className="rounded-md border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700">
              {error}
            </div>
          ) : null}

          <div className="space-y-1.5">
            <Label htmlFor="register-name" className="text-zinc-950">
              {accountType === "SELLER" ? "Nama Pemilik Toko" : "Nama Lengkap"}
            </Label>
            <Input
              id="register-name"
              placeholder="Budi Santoso"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
              autoComplete="name"
              className="rounded-md border-zinc-200"
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="register-email" className="text-zinc-950">
              Email
            </Label>
            <Input
              id="register-email"
              type="email"
              placeholder="nama@email.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              autoComplete="email"
              className="rounded-md border-zinc-200"
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="register-password" className="text-zinc-950">
              Password
            </Label>
            <Input
              id="register-password"
              type="password"
              placeholder="Minimal 8 karakter"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              minLength={8}
              autoComplete="new-password"
              className="rounded-md border-zinc-200"
            />
          </div>

          {accountType === "SELLER" ? (
            <div className="space-y-3 rounded-md border border-zinc-200 bg-zinc-50 p-3.5">
              <p className="text-xs font-semibold text-zinc-950">
                Informasi Toko Anda
              </p>
              <div className="space-y-1.5">
                <Label htmlFor="store-name">Nama Toko</Label>
                <Input
                  id="store-name"
                  placeholder="Gadget Nusantara Official"
                  value={storeName}
                  onChange={(e) => setStoreName(e.target.value)}
                  required
                  minLength={3}
                  className="rounded-md border-zinc-200 bg-white"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="store-city">Kota Toko (Opsional)</Label>
                <Input
                  id="store-city"
                  placeholder="Bandung"
                  value={storeCity}
                  onChange={(e) => setStoreCity(e.target.value)}
                  className="rounded-md border-zinc-200 bg-white"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="store-desc">Deskripsi Singkat (Opsional)</Label>
                <Textarea
                  id="store-desc"
                  rows={2}
                  placeholder="Menjual aksesoris gadget original bergaransi..."
                  value={storeDescription}
                  onChange={(e) => setStoreDescription(e.target.value)}
                  className="rounded-md border-zinc-200 bg-white"
                />
              </div>
            </div>
          ) : null}
        </CardContent>

        <CardFooter className="flex flex-col gap-3 pt-4">
          <Button
            type="submit"
            disabled={isPending}
            className="h-10 w-full rounded-full bg-orange-500 text-white hover:bg-orange-600"
          >
            {isPending ? (
              <>
                <Loader2 className="size-4 animate-spin" />
                Mendaftarkan...
              </>
            ) : accountType === "SELLER" ? (
              "Buka Toko Sekarang"
            ) : (
              "Daftar sebagai Pembeli"
            )}
          </Button>
          <p className="text-center text-sm text-zinc-500">
            Sudah punya akun?{" "}
            <Link
              href="/login"
              className="font-semibold text-orange-600 hover:underline"
            >
              Masuk di sini
            </Link>
          </p>
        </CardFooter>
      </form>
    </Card>
  );
}
