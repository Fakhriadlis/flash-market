"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Loader2,
  Minus,
  Plus,
  ShieldCheck,
  ShoppingCart,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Separator } from "@/components/ui/separator";
import {
  removeFromCartAction,
  updateCartItemAction,
  type SerializedCartSummary,
} from "@/actions/cart";
import { checkoutAction } from "@/actions/checkout";
import { openMidtransSnap } from "@/lib/midtrans-client";
import { formatRupiah } from "@/lib/pricing";
import { cn } from "@/lib/utils";

interface CartClientProps {
  initialCart: SerializedCartSummary;
  defaultRecipientName: string;
}

export function CartClient({
  initialCart,
  defaultRecipientName,
}: CartClientProps) {
  const router = useRouter();
  const [cart, setCart] = useState(initialCart);
  const [recipientName, setRecipientName] = useState(defaultRecipientName);
  const [shippingPhone, setShippingPhone] = useState("");
  const [shippingAddress, setShippingAddress] = useState("");
  const [notes, setNotes] = useState("");
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [isCheckingOut, startCheckout] = useTransition();

  function recompute(items: SerializedCartSummary["items"]) {
    return {
      items,
      totalItems: items.reduce((sum, i) => sum + i.quantity, 0),
      totalAmount: items.reduce((sum, i) => sum + i.subtotal, 0),
    };
  }

  async function handleQuantityChange(cartItemId: string, nextQty: number) {
    if (nextQty < 1) return;
    setUpdatingId(cartItemId);
    const result = await updateCartItemAction({ cartItemId, quantity: nextQty });
    setUpdatingId(null);

    if (!result.success) {
      toast.error(result.error);
      return;
    }

    setCart((prev) =>
      recompute(
        prev.items.map((item) =>
          item.id === cartItemId
            ? {
                ...item,
                quantity: result.data.quantity,
                subtotal: item.product.effectivePrice * result.data.quantity,
              }
            : item,
        ),
      ),
    );
    router.refresh();
  }

  async function handleRemove(cartItemId: string) {
    setUpdatingId(cartItemId);
    const result = await removeFromCartAction({ cartItemId });
    setUpdatingId(null);

    if (!result.success) {
      toast.error(result.error);
      return;
    }

    setCart((prev) =>
      recompute(prev.items.filter((item) => item.id !== cartItemId)),
    );
    toast.success("Produk dihapus dari keranjang.");
    router.refresh();
  }

  function handleCheckout(e: React.FormEvent) {
    e.preventDefault();

    startCheckout(async () => {
      const result = await checkoutAction({
        recipientName,
        shippingPhone,
        shippingAddress,
        notes,
      });

      if (!result.success) {
        toast.error(result.error);
        return;
      }

      toast.success(
        `Pesanan dibuat (${result.data.orderNumber}). Membuka pembayaran...`,
      );

      if (result.data.snapToken) {
        await openMidtransSnap({
          snapToken: result.data.snapToken,
          paymentUrl: result.data.paymentUrl,
          onSuccess: () => {
            toast.success("Pembayaran berhasil.");
            router.push("/orders");
            router.refresh();
          },
          onPending: () => {
            toast.info("Menunggu pembayaran Anda di halaman Pesanan Saya.");
            router.push("/orders");
            router.refresh();
          },
          onError: () => {
            toast.error("Pembayaran gagal. Anda dapat bayar ulang di Pesanan Saya.");
            router.push("/orders");
            router.refresh();
          },
          onClose: () => {
            toast.info("Popup pembayaran ditutup. Lanjutkan bayar di Pesanan Saya.");
            router.push("/orders");
            router.refresh();
          },
        });
        return;
      }

      if (result.data.paymentError) {
        toast.warning(result.data.paymentError);
      }

      router.push("/orders");
      router.refresh();
    });
  }

  if (cart.items.length === 0) {
    return (
      <div className="rounded-lg border border-dashed border-zinc-300 bg-white px-6 py-20 text-center">
        <ShoppingCart className="mx-auto mb-3 size-11 text-zinc-300" />
        <h2 className="text-lg font-semibold text-zinc-950">
          Keranjang belanja kosong
        </h2>
        <p className="mt-1 text-sm text-zinc-500">
          Cari produk promo flash sale sebelum kuota habis.
        </p>
        <Link
          href="/"
          className={cn(
            buttonVariants(),
            "mt-5 rounded-md bg-orange-500 text-white hover:bg-orange-600",
          )}
        >
          Jelajahi Flash Sale
        </Link>
      </div>
    );
  }

  return (
    <div className="grid gap-6 lg:grid-cols-3">
      <div className="space-y-3 lg:col-span-2">
        {cart.items.map((item) => {
          const busy = updatingId === item.id;
          return (
            <Card
              key={item.id}
              className="overflow-hidden rounded-2xl border border-zinc-200/80 bg-white py-0 shadow-none"
            >
              <CardContent className="flex gap-4 p-4">
                <Link
                  href={`/products/${item.product.slug}`}
                  className="size-24 shrink-0 overflow-hidden rounded-md border border-zinc-200 bg-zinc-50"
                >
                  <img
                    src={item.product.imageUrl}
                    alt={item.product.name}
                    className="size-full object-cover"
                  />
                </Link>

                <div className="flex flex-1 flex-col justify-between gap-2">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <Link
                        href={`/products/${item.product.slug}`}
                        className="font-semibold text-zinc-950 hover:text-orange-600"
                      >
                        {item.product.name}
                      </Link>
                      <div className="mt-0.5 flex items-baseline gap-2">
                        <span className="text-sm font-bold tabular-nums text-orange-500">
                          {formatRupiah(item.product.effectivePrice)}
                        </span>
                        {item.product.isFlashSaleActive ? (
                          <span className="text-xs text-zinc-400 line-through tabular-nums">
                            {formatRupiah(item.product.price)}
                          </span>
                        ) : null}
                      </div>
                      <p className="mt-0.5 text-xs text-zinc-500 tabular-nums">
                        Sisa stok: {item.product.stock} unit
                      </p>
                    </div>
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      disabled={busy}
                      onClick={() => handleRemove(item.id)}
                      className="text-zinc-400 hover:text-rose-600"
                      aria-label="Hapus item"
                    >
                      <Trash2 className="size-4" />
                    </Button>
                  </div>

                  <div className="flex items-center justify-between">
                    <div className="flex items-center rounded-md border border-zinc-200 bg-white">
                      <Button
                        variant="ghost"
                        size="icon-xs"
                        disabled={busy || item.quantity <= 1}
                        onClick={() =>
                          handleQuantityChange(item.id, item.quantity - 1)
                        }
                      >
                        <Minus className="size-3" />
                      </Button>
                      <span className="w-8 text-center text-xs font-semibold tabular-nums text-zinc-950">
                        {item.quantity}
                      </span>
                      <Button
                        variant="ghost"
                        size="icon-xs"
                        disabled={busy || item.quantity >= item.product.stock}
                        onClick={() =>
                          handleQuantityChange(item.id, item.quantity + 1)
                        }
                      >
                        <Plus className="size-3" />
                      </Button>
                    </div>

                    <span className="text-sm font-bold tabular-nums text-zinc-950">
                      {formatRupiah(item.subtotal)}
                    </span>
                  </div>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      <form onSubmit={handleCheckout}>
        <Card className="sticky top-20 rounded-2xl border-0 bg-[#F5F5F7] shadow-none">
          <CardHeader>
            <CardTitle className="text-base font-bold text-zinc-950">
              Ringkasan & Pengiriman
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="recipientName" className="text-zinc-950">
                Nama Penerima
              </Label>
              <Input
                id="recipientName"
                value={recipientName}
                onChange={(e) => setRecipientName(e.target.value)}
                required
                placeholder="Nama lengkap penerima"
                className="rounded-md border-zinc-200"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="shippingPhone" className="text-zinc-950">
                Nomor WhatsApp / HP
              </Label>
              <Input
                id="shippingPhone"
                value={shippingPhone}
                onChange={(e) => setShippingPhone(e.target.value)}
                required
                placeholder="081234567890"
                className="rounded-md border-zinc-200"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="shippingAddress" className="text-zinc-950">
                Alamat Lengkap
              </Label>
              <Textarea
                id="shippingAddress"
                value={shippingAddress}
                onChange={(e) => setShippingAddress(e.target.value)}
                required
                rows={3}
                placeholder="Jl. Merdeka No. 12, Jakarta Pusat..."
                className="rounded-md border-zinc-200"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="notes" className="text-zinc-950">
                Catatan (Opsional)
              </Label>
              <Input
                id="notes"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Titip di pos satpam"
                className="rounded-md border-zinc-200"
              />
            </div>

            <Separator className="bg-zinc-200" />

            <div className="space-y-1.5 text-sm">
              <div className="flex justify-between text-zinc-500">
                <span>Total item</span>
                <span className="tabular-nums">{cart.totalItems} unit</span>
              </div>
              <div className="flex justify-between text-base font-bold text-zinc-950">
                <span>Total Pembayaran</span>
                <span className="tabular-nums text-orange-500">
                  {formatRupiah(cart.totalAmount)}
                </span>
              </div>
            </div>

            <div className="flex items-start gap-2 rounded-md border border-zinc-200 bg-zinc-50 p-2.5 text-xs text-zinc-600">
              <ShieldCheck className="mt-0.5 size-4 shrink-0 text-emerald-600" />
              <span>
                Harga & ketersediaan stok diverifikasi ulang secara atomik di
                server saat checkout.
              </span>
            </div>
          </CardContent>

          <CardFooter>
            <Button
              type="submit"
              size="lg"
              disabled={isCheckingOut}
              className="h-11 w-full rounded-full bg-orange-500 text-white hover:bg-orange-600"
            >
              {isCheckingOut ? (
                <>
                  <Loader2 className="size-4 animate-spin" />
                  Memproses Checkout...
                </>
              ) : (
                "Checkout Sekarang"
              )}
            </Button>
          </CardFooter>
        </Card>
      </form>
    </div>
  );
}
