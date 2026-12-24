import { CheckCircle2, Clock, Package, Truck, XCircle } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import {
  ORDER_STATUS_LABELS,
  PAYMENT_STATUS_LABELS,
  type OrderStatusInput,
  type PaymentStatusInput,
} from "@/lib/validations";
import { cn } from "@/lib/utils";

const STATUS_STYLES: Record<OrderStatusInput, string> = {
  PENDING: "border-zinc-200 bg-zinc-50 text-zinc-700",
  PROCESSING: "border-orange-200 bg-orange-50 text-orange-700",
  SHIPPED: "border-orange-300 bg-orange-50 text-orange-700",
  COMPLETED: "border-emerald-200 bg-emerald-50 text-emerald-700",
  CANCELLED: "border-rose-200 bg-rose-50 text-rose-700",
};

const FLOW_STEPS: Array<{
  key: OrderStatusInput;
  label: string;
  icon: typeof Clock;
}> = [
  { key: "PENDING", label: "Menunggu", icon: Clock },
  { key: "PROCESSING", label: "Diproses", icon: Package },
  { key: "SHIPPED", label: "Dikirim", icon: Truck },
  { key: "COMPLETED", label: "Selesai", icon: CheckCircle2 },
];

export function OrderStatusBadge({
  status,
  className,
}: {
  status: OrderStatusInput;
  className?: string;
}) {
  return (
    <Badge
      variant="outline"
      className={cn("rounded-md font-medium", STATUS_STYLES[status], className)}
    >
      {ORDER_STATUS_LABELS[status]}
    </Badge>
  );
}

const PAYMENT_STATUS_STYLES: Record<PaymentStatusInput, string> = {
  UNPAID: "border-orange-200 bg-orange-50 text-orange-700",
  PAID: "border-emerald-200 bg-emerald-50 text-emerald-700",
  EXPIRED: "border-zinc-200 bg-zinc-100 text-zinc-600",
  FAILED: "border-rose-200 bg-rose-50 text-rose-700",
  REFUNDED: "border-zinc-200 bg-zinc-100 text-zinc-700",
};

export function PaymentStatusBadge({
  status,
  className,
}: {
  status: PaymentStatusInput;
  className?: string;
}) {
  return (
    <Badge
      variant="outline"
      className={cn(
        "rounded-md font-medium",
        PAYMENT_STATUS_STYLES[status],
        className,
      )}
    >
      {PAYMENT_STATUS_LABELS[status]}
    </Badge>
  );
}

export function OrderStatusStepper({ status }: { status: OrderStatusInput }) {
  if (status === "CANCELLED") {
    return (
      <div className="flex items-center gap-2 rounded-md border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700">
        <XCircle className="size-4 shrink-0" />
        <span>Pesanan dibatalkan. Kuota stok produk telah dikembalikan.</span>
      </div>
    );
  }

  const currentIdx = FLOW_STEPS.findIndex((step) => step.key === status);

  return (
    <div className="grid grid-cols-4 gap-2">
      {FLOW_STEPS.map((step, idx) => {
        const Icon = step.icon;
        const reached = idx <= currentIdx;
        const isCurrent = idx === currentIdx;
        return (
          <div key={step.key} className="flex flex-col items-center gap-1.5">
            <div className="relative flex w-full items-center justify-center">
              {idx > 0 ? (
                <div
                  className={cn(
                    "absolute right-1/2 left-0 h-0.5",
                    reached ? "bg-orange-500" : "bg-zinc-200",
                  )}
                />
              ) : null}
              {idx < FLOW_STEPS.length - 1 ? (
                <div
                  className={cn(
                    "absolute right-0 left-1/2 h-0.5",
                    idx < currentIdx ? "bg-orange-500" : "bg-zinc-200",
                  )}
                />
              ) : null}
              <div
                className={cn(
                  "relative z-10 flex size-8 items-center justify-center rounded-md border transition-colors",
                  isCurrent
                    ? "border-orange-500 bg-orange-500 text-white"
                    : reached
                      ? "border-orange-300 bg-orange-50 text-orange-600"
                      : "border-zinc-200 bg-white text-zinc-400",
                )}
              >
                <Icon className="size-4" />
              </div>
            </div>
            <span
              className={cn(
                "text-center text-xs",
                reached ? "font-semibold text-zinc-950" : "text-zinc-500",
              )}
            >
              {step.label}
            </span>
          </div>
        );
      })}
    </div>
  );
}
