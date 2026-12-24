import { Suspense } from "react";
import { RegisterForm } from "@/components/auth-forms";
import { EnvSetupBanner } from "@/components/env-setup-banner";
import { isAppConfigured } from "@/lib/env";

export default function RegisterPage() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-4 bg-[#F5F5F7] p-4">
      {!isAppConfigured() ? (
        <EnvSetupBanner className="w-full max-w-lg" />
      ) : null}
      <Suspense fallback={<div className="h-[520px] w-full max-w-lg rounded-xl border bg-card" />}>
        <RegisterForm />
      </Suspense>
    </main>
  );
}
