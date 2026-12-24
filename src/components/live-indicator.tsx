"use client";

import type { RealtimeStatus } from "@/hooks/use-realtime";
import { cn } from "@/lib/utils";

interface LiveIndicatorProps {
  status: RealtimeStatus;
  className?: string;
  label?: string;
}

export function LiveIndicator({ status, className, label }: LiveIndicatorProps) {
  const config =
    status === "live"
      ? {
          dot: "bg-orange-500",
          ping: "bg-orange-400",
          text: label ?? "LIVE",
          badge: "border-orange-200 bg-orange-50 text-orange-600",
        }
      : status === "connecting"
        ? {
            dot: "bg-amber-500",
            ping: "bg-amber-400",
            text: "Menghubungkan",
            badge: "border-zinc-200 bg-zinc-50 text-zinc-600",
          }
        : {
            dot: "bg-zinc-400",
            ping: "",
            text: "Offline",
            badge: "border-zinc-200 bg-zinc-50 text-zinc-500",
          };

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-md border px-2.5 py-0.5 text-xs font-semibold tracking-wide",
        config.badge,
        className,
      )}
    >
      <span className="relative flex size-2">
        {config.ping ? (
          <span
            className={cn(
              "absolute inline-flex h-full w-full animate-ping rounded-full opacity-75",
              config.ping,
            )}
          />
        ) : null}
        <span className={cn("relative inline-flex size-2 rounded-full", config.dot)} />
      </span>
      {config.text}
    </span>
  );
}
