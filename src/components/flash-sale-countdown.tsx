"use client";

import { useEffect, useState } from "react";
import { Clock } from "lucide-react";
import { cn } from "@/lib/utils";

interface FlashSaleCountdownProps {
  endTime: string | null;
  compact?: boolean;
  className?: string;
  onExpire?: () => void;
}

interface Remaining {
  hours: number;
  minutes: number;
  seconds: number;
  expired: boolean;
}

function computeRemaining(endTime: string | null): Remaining {
  if (!endTime) return { hours: 0, minutes: 0, seconds: 0, expired: true };
  const diff = new Date(endTime).getTime() - Date.now();
  if (diff <= 0) return { hours: 0, minutes: 0, seconds: 0, expired: true };

  const totalSeconds = Math.floor(diff / 1000);
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  return { hours, minutes, seconds, expired: false };
}

function pad(value: number): string {
  return String(value).padStart(2, "0");
}

export function FlashSaleCountdown({
  endTime,
  compact = false,
  className,
  onExpire,
}: FlashSaleCountdownProps) {
  const [remaining, setRemaining] = useState<Remaining | null>(null);

  useEffect(() => {
    if (!endTime) return;
    const initial = computeRemaining(endTime);
    setRemaining(initial);
    if (initial.expired) {
      onExpire?.();
      return;
    }

    const timer = window.setInterval(() => {
      const next = computeRemaining(endTime);
      setRemaining(next);
      if (next.expired) {
        window.clearInterval(timer);
        onExpire?.();
      }
    }, 1000);

    return () => window.clearInterval(timer);
  }, [endTime, onExpire]);

  if (!endTime || !remaining) {
    return null;
  }

  if (remaining.expired) {
    return (
      <span
        className={cn(
          "inline-flex items-center gap-1 rounded-md border border-zinc-200 bg-zinc-100 px-2 py-0.5 text-xs font-medium text-zinc-500",
          className,
        )}
      >
        Flash sale berakhir
      </span>
    );
  }

  if (compact) {
    return (
      <span
        className={cn(
          "inline-flex items-center gap-1 rounded-md bg-zinc-950 px-2 py-0.5 font-mono text-[11px] font-semibold tabular-nums text-white",
          className,
        )}
      >
        <Clock className="size-3 text-orange-500" />
        {pad(remaining.hours)}:{pad(remaining.minutes)}:{pad(remaining.seconds)}
      </span>
    );
  }

  return (
    <div className={cn("inline-flex items-center gap-1 tabular-nums", className)}>
      <span className="rounded-md border border-zinc-200 bg-zinc-950 px-2 py-1 font-mono text-sm font-bold text-white">
        {pad(remaining.hours)}
      </span>
      <span className="font-bold text-orange-500">:</span>
      <span className="rounded-md border border-zinc-200 bg-zinc-950 px-2 py-1 font-mono text-sm font-bold text-white">
        {pad(remaining.minutes)}
      </span>
      <span className="font-bold text-orange-500">:</span>
      <span className="rounded-md border border-zinc-200 bg-zinc-950 px-2 py-1 font-mono text-sm font-bold text-white">
        {pad(remaining.seconds)}
      </span>
    </div>
  );
}
