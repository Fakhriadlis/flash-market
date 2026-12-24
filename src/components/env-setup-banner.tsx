import { DatabaseZap } from "lucide-react";

export function EnvSetupBanner({ className }: { className?: string }) {
  return (
    <div
      className={`rounded-xl border border-amber-200 bg-amber-50/80 p-4 text-sm text-amber-900 ${className ?? ""}`}
    >
      <div className="flex items-start gap-3">
        <DatabaseZap className="mt-0.5 size-5 shrink-0 text-amber-600" />
        <div className="space-y-1">
          <p className="font-semibold">Menunggu Konfigurasi Supabase (.env)</p>
          <p className="text-amber-800/90">
            Isi file <code className="rounded bg-amber-100 px-1 py-0.5 font-mono text-xs">.env</code>{" "}
            berdasarkan <code className="rounded bg-amber-100 px-1 py-0.5 font-mono text-xs">.env.example</code>{" "}
            lalu jalankan{" "}
            <code className="rounded bg-amber-100 px-1 py-0.5 font-mono text-xs">npx prisma db push</code>{" "}
            untuk mengaktifkan katalog live, auth, checkout atomik, dan Supabase Realtime.
          </p>
        </div>
      </div>
    </div>
  );
}
