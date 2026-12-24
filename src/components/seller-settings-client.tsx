"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Save } from "lucide-react";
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
import { updateMyStoreAction } from "@/actions/store";
import type { AuthenticatedUserStore } from "@/lib/auth";

export function SellerSettingsClient({
  store,
}: {
  store: AuthenticatedUserStore;
}) {
  const router = useRouter();
  const [name, setName] = useState(store.name);
  const [city, setCity] = useState(store.city ?? "");
  const [description, setDescription] = useState(store.description ?? "");
  const [logoUrl, setLogoUrl] = useState(store.logoUrl ?? "");
  const [isPending, startTransition] = useTransition();

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    startTransition(async () => {
      const result = await updateMyStoreAction({
        name,
        city,
        description,
        logoUrl,
      });
      if (!result.success) {
        toast.error(result.error);
        return;
      }
      toast.success("Profil toko berhasil diperbarui.");
      router.refresh();
    });
  }

  return (
    <div className="max-w-2xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Profil Toko</h1>
        <p className="text-sm text-muted-foreground">
          Informasi ini ditampilkan kepada pembeli di halaman daftar toko{" "}
          <span className="font-mono text-xs">/stores/{store.slug}</span>.
        </p>
      </div>

      <form onSubmit={handleSubmit}>
        <Card className="rounded-2xl border-0 bg-white shadow-none">
          <CardHeader>
            <CardTitle className="text-base text-zinc-950">
              Informasi Dasar Toko
            </CardTitle>
            <CardDescription className="text-zinc-500">
              Perbarui nama, kota pengiriman, logo, dan deskripsi toko Anda.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="store-name">Nama Toko</Label>
              <Input
                id="store-name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="store-city">Kota Asal Pengiriman</Label>
              <Input
                id="store-city"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                placeholder="Jakarta Selatan"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="store-logo">URL Logo Toko (Opsional)</Label>
              <Input
                id="store-logo"
                type="url"
                value={logoUrl}
                onChange={(e) => setLogoUrl(e.target.value)}
                placeholder="https://images.unsplash.com/..."
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="store-desc">Deskripsi Toko</Label>
              <Textarea
                id="store-desc"
                rows={4}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Ceritakan produk unggulan dan jam operasional toko Anda..."
              />
            </div>
          </CardContent>
          <CardFooter>
            <Button
              type="submit"
              disabled={isPending}
              className="gap-2 rounded-full bg-orange-500 px-5 text-white hover:bg-orange-600"
            >
              {isPending ? (
                <>
                  <Loader2 className="size-4 animate-spin" />
                  Menyimpan...
                </>
              ) : (
                <>
                  <Save className="size-4" />
                  Simpan Perubahan
                </>
              )}
            </Button>
          </CardFooter>
        </Card>
      </form>
    </div>
  );
}
