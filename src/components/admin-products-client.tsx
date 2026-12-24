"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Pencil, Plus, Trash2, Zap } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Card } from "@/components/ui/card";
import { LiveIndicator } from "@/components/live-indicator";
import { useRealtimeProducts } from "@/hooks/use-realtime";
import {
  createProductAction,
  deleteProductAction,
  toggleProductActiveAction,
  updateProductAction,
} from "@/actions/admin-products";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { formatRupiah } from "@/lib/pricing";
import type { ProductView } from "@/lib/types";
import { PRODUCT_CATEGORIES, type ProductCategory } from "@/lib/validations";

interface ProductFormState {
  id?: string;
  name: string;
  slug: string;
  category: ProductCategory;
  description: string;
  imageUrl: string;
  price: string;
  flashSalePrice: string;
  stock: string;
  initialStock: string;
  isFlashSale: boolean;
  flashSaleEnd: string;
  isActive: boolean;
}

const DEFAULT_FORM: ProductFormState = {
  name: "",
  slug: "",
  category: "Kaos",
  description: "",
  imageUrl: "",
  price: "",
  flashSalePrice: "",
  stock: "20",
  initialStock: "20",
  isFlashSale: true,
  flashSaleEnd: "",
  isActive: true,
};

function toDatetimeLocal(iso: string | null): string {
  if (!iso) return "";
  const d = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function slugify(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-");
}

export function AdminProductsClient({
  initialProducts,
  storeName,
}: {
  initialProducts: ProductView[];
  storeName?: string;
}) {
  const router = useRouter();
  const { products, setProducts, status } =
    useRealtimeProducts(initialProducts);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [form, setForm] = useState<ProductFormState>(DEFAULT_FORM);
  const [isPending, startTransition] = useTransition();

  function openCreate() {
    const tomorrow = new Date(Date.now() + 24 * 60 * 60 * 1000);
    setForm({
      ...DEFAULT_FORM,
      flashSaleEnd: toDatetimeLocal(tomorrow.toISOString()),
    });
    setDialogOpen(true);
  }

  function openEdit(product: ProductView) {
    setForm({
      id: product.id,
      name: product.name,
      slug: product.slug,
      category: (PRODUCT_CATEGORIES.includes(product.category as ProductCategory)
        ? product.category
        : "Lainnya") as ProductCategory,
      description: product.description,
      imageUrl: product.imageUrl,
      price: String(product.price),
      flashSalePrice:
        product.flashSalePrice != null ? String(product.flashSalePrice) : "",
      stock: String(product.stock),
      initialStock: String(product.initialStock),
      isFlashSale: product.isFlashSale,
      flashSaleEnd: toDatetimeLocal(product.flashSaleEnd),
      isActive: product.isActive,
    });
    setDialogOpen(true);
  }

  function handleSave(e: React.FormEvent) {
    e.preventDefault();

    const payload = {
      name: form.name,
      slug: form.slug || slugify(form.name),
      category: form.category,
      description: form.description,
      imageUrl: form.imageUrl,
      price: Number(form.price),
      flashSalePrice:
        form.isFlashSale && form.flashSalePrice
          ? Number(form.flashSalePrice)
          : null,
      stock: Number(form.stock),
      initialStock: Number(form.initialStock),
      isFlashSale: form.isFlashSale,
      flashSaleEnd:
        form.isFlashSale && form.flashSaleEnd
          ? new Date(form.flashSaleEnd)
          : null,
      isActive: form.isActive,
    };

    startTransition(async () => {
      const result = form.id
        ? await updateProductAction({ id: form.id, ...payload })
        : await createProductAction(payload);

      if (!result.success) {
        toast.error(result.error);
        return;
      }

      if (form.id) {
        setProducts((prev) =>
          prev.map((p) => (p.id === result.data.id ? result.data : p)),
        );
        toast.success("Produk berhasil diperbarui.");
      } else {
        setProducts((prev) => [result.data, ...prev]);
        toast.success("Produk baru berhasil ditambahkan.");
      }

      setDialogOpen(false);
      router.refresh();
    });
  }

  function handleToggleActive(product: ProductView) {
    startTransition(async () => {
      const res = await toggleProductActiveAction(product.id, !product.isActive);
      if (!res.success) {
        toast.error(res.error);
        return;
      }
      setProducts((prev) =>
        prev.map((p) =>
          p.id === product.id ? { ...p, isActive: res.data.isActive } : p,
        ),
      );
      toast.success(
        res.data.isActive ? "Produk diaktifkan." : "Produk disembunyikan.",
      );
    });
  }

  function handleDelete(product: ProductView) {
    startTransition(async () => {
      const res = await deleteProductAction(product.id);
      if (!res.success) {
        toast.error(res.error);
        return;
      }
      if (res.data.deletedMode === "hard") {
        setProducts((prev) => prev.filter((p) => p.id !== product.id));
        toast.success("Produk dihapus permanen.");
      } else {
        setProducts((prev) =>
          prev.map((p) =>
            p.id === product.id
              ? { ...p, isActive: false, isFlashSale: false }
              : p,
          ),
        );
        toast.info(
          "Produk pernah dipesan, sehingga dinonaktifkan (soft delete) agar riwayat pesanan tetap aman.",
        );
      }
      router.refresh();
    });
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-zinc-950">
            {storeName ? `Produk Toko — ${storeName}` : "Manajemen Produk & Kuota Stok"}
          </h1>
          <p className="text-sm text-zinc-500">
            Kelola produk flash sale. Perubahan stok langsung tersinkron ke
            layar pembeli.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <LiveIndicator status={status} />
          <Button
            onClick={openCreate}
            className="rounded-full bg-orange-500 px-4 text-white hover:bg-orange-600"
          >
            <Plus className="size-4" />
            Tambah Produk
          </Button>
        </div>
      </div>

      <Card className="overflow-hidden rounded-2xl border-0 bg-white py-0 shadow-none">
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Produk</TableHead>
                <TableHead>Harga</TableHead>
                <TableHead>Stok / Kuota</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Aksi</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {products.length === 0 ? (
                <TableRow>
                  <TableCell
                    colSpan={5}
                    className="py-12 text-center text-sm text-muted-foreground"
                  >
                    Belum ada produk. Klik &ldquo;Tambah Produk&rdquo; untuk
                    membuat produk flash sale pertama Anda.
                  </TableCell>
                </TableRow>
              ) : (
                products.map((product) => (
                  <TableRow key={product.id}>
                    <TableCell>
                      <div className="flex items-center gap-3">
                        <img
                          src={product.imageUrl}
                          alt={product.name}
                          className="size-11 rounded-md border border-zinc-200 object-cover"
                        />
                        <div className="min-w-0">
                          <p className="truncate font-semibold text-zinc-950">
                            {product.name}
                          </p>
                          <p className="truncate font-mono text-xs text-zinc-500">
                            {product.category} · /{product.slug}
                            {!storeName && product.store?.name
                              ? ` · ${product.store.name}`
                              : ""}
                          </p>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="space-y-0.5 tabular-nums">
                        {product.isFlashSale && product.flashSalePrice != null ? (
                          <>
                            <p className="font-bold text-orange-500">
                              {formatRupiah(product.flashSalePrice)}
                            </p>
                            <p className="text-xs text-zinc-400 line-through">
                              {formatRupiah(product.price)}
                            </p>
                          </>
                        ) : (
                          <p className="font-semibold text-zinc-950">
                            {formatRupiah(product.price)}
                          </p>
                        )}
                      </div>
                    </TableCell>
                    <TableCell className="tabular-nums">
                      <span
                        className={
                          product.stock <= 5
                            ? "font-bold text-rose-600"
                            : "font-semibold text-zinc-950"
                        }
                      >
                        {product.stock}
                      </span>
                      <span className="text-zinc-500">
                        {" "}
                        / {product.initialStock}
                      </span>
                    </TableCell>
                    <TableCell>
                      <div className="flex flex-wrap gap-1.5">
                        {product.isFlashSale ? (
                          <Badge
                            variant="outline"
                            className="gap-1 rounded-md border-orange-200 bg-orange-50 text-orange-600"
                          >
                            <Zap className="size-3" />
                            Flash Sale
                          </Badge>
                        ) : null}
                        <Badge
                          variant={product.isActive ? "outline" : "secondary"}
                          className="cursor-pointer rounded-md"
                          onClick={() => handleToggleActive(product)}
                        >
                          {product.isActive ? "Aktif" : "Nonaktif"}
                        </Badge>
                      </div>
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="inline-flex items-center gap-1">
                        <Button
                          variant="ghost"
                          size="icon-sm"
                          onClick={() => openEdit(product)}
                          aria-label="Edit produk"
                        >
                          <Pencil className="size-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon-sm"
                          disabled={isPending}
                          onClick={() => handleDelete(product)}
                          className="text-muted-foreground hover:text-destructive"
                          aria-label="Hapus produk"
                        >
                          <Trash2 className="size-4" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>
      </Card>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-xl">
          <DialogHeader>
            <DialogTitle>
              {form.id ? "Edit Produk" : "Tambah Produk Baru"}
            </DialogTitle>
            <DialogDescription>
              Semua field divalidasi dengan Zod sebelum disimpan ke PostgreSQL.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSave} className="space-y-4">
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="p-name">Nama Produk</Label>
                <Input
                  id="p-name"
                  required
                  value={form.name}
                  onChange={(e) => {
                    const name = e.target.value;
                    setForm((prev) => ({
                      ...prev,
                      name,
                      slug: prev.id ? prev.slug : slugify(name),
                    }));
                  }}
                  placeholder="Headset Wireless Pro"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="p-slug">Slug URL</Label>
                <Input
                  id="p-slug"
                  required
                  value={form.slug}
                  onChange={(e) =>
                    setForm((prev) => ({
                      ...prev,
                      slug: e.target.value.toLowerCase(),
                    }))
                  }
                  placeholder="headset-wireless-pro"
                />
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="p-category">Kategori</Label>
                <Select
                  value={form.category}
                  onValueChange={(value) => {
                    if (!value) return;
                    setForm((prev) => ({
                      ...prev,
                      category: value as ProductCategory,
                    }));
                  }}
                >
                  <SelectTrigger id="p-category" className="w-full">
                    <SelectValue>{form.category}</SelectValue>
                  </SelectTrigger>
                  <SelectContent>
                    {PRODUCT_CATEGORIES.map((cat) => (
                      <SelectItem key={cat} value={cat}>
                        {cat}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="p-img">URL Gambar Produk</Label>
                <Input
                  id="p-img"
                  type="url"
                  required
                  value={form.imageUrl}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, imageUrl: e.target.value }))
                  }
                  placeholder="https://images.unsplash.com/..."
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="p-desc">Deskripsi</Label>
              <Textarea
                id="p-desc"
                required
                rows={3}
                value={form.description}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, description: e.target.value }))
                }
                placeholder="Spesifikasi dan keunggulan produk..."
              />
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="p-price">Harga Normal (Rp)</Label>
                <Input
                  id="p-price"
                  type="number"
                  min={1}
                  required
                  value={form.price}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, price: e.target.value }))
                  }
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="p-flash-price">Harga Flash Sale (Rp)</Label>
                <Input
                  id="p-flash-price"
                  type="number"
                  min={1}
                  disabled={!form.isFlashSale}
                  required={form.isFlashSale}
                  value={form.flashSalePrice}
                  onChange={(e) =>
                    setForm((prev) => ({
                      ...prev,
                      flashSalePrice: e.target.value,
                    }))
                  }
                />
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="p-stock">Sisa Stok Saat Ini</Label>
                <Input
                  id="p-stock"
                  type="number"
                  min={0}
                  required
                  value={form.stock}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, stock: e.target.value }))
                  }
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="p-init-stock">Kuota Stok Awal</Label>
                <Input
                  id="p-init-stock"
                  type="number"
                  min={1}
                  required
                  value={form.initialStock}
                  onChange={(e) =>
                    setForm((prev) => ({
                      ...prev,
                      initialStock: e.target.value,
                    }))
                  }
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-6 rounded-lg border bg-muted/30 p-3">
              <label className="flex cursor-pointer items-center gap-2 text-sm font-medium">
                <input
                  type="checkbox"
                  checked={form.isFlashSale}
                  onChange={(e) =>
                    setForm((prev) => ({
                      ...prev,
                      isFlashSale: e.target.checked,
                    }))
                  }
                  className="size-4 accent-orange-600"
                />
                Aktifkan Flash Sale
              </label>
              <label className="flex cursor-pointer items-center gap-2 text-sm font-medium">
                <input
                  type="checkbox"
                  checked={form.isActive}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, isActive: e.target.checked }))
                  }
                  className="size-4 accent-orange-600"
                />
                Tampilkan di Katalog
              </label>
            </div>

            {form.isFlashSale ? (
              <div className="space-y-1.5">
                <Label htmlFor="p-end">Waktu Berakhir Flash Sale</Label>
                <Input
                  id="p-end"
                  type="datetime-local"
                  required
                  value={form.flashSaleEnd}
                  onChange={(e) =>
                    setForm((prev) => ({
                      ...prev,
                      flashSaleEnd: e.target.value,
                    }))
                  }
                />
              </div>
            ) : null}

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setDialogOpen(false)}
              >
                Batal
              </Button>
              <Button
                type="submit"
                disabled={isPending}
                className="rounded-md bg-orange-500 text-white hover:bg-orange-600"
              >
                {isPending ? (
                  <>
                    <Loader2 className="size-4 animate-spin" />
                    Menyimpan...
                  </>
                ) : form.id ? (
                  "Simpan Perubahan"
                ) : (
                  "Buat Produk"
                )}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
