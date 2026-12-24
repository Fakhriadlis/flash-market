import { Suspense } from "react";
import { LoginForm } from "@/components/auth-forms";
import { EnvSetupBanner } from "@/components/env-setup-banner";
import { isAppConfigured } from "@/lib/env";

export default function LoginPage() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-4 bg-[#F5F5F7] p-4">
      {!isAppConfigured() ? (
        <EnvSetupBanner className="w-full max-w-md" />
      ) : null}
      <Suspense fallback={<div className="h-96 w-full max-w-md rounded-xl border bg-card" />}>
        <LoginForm />
      </Suspense>
    </main>
  );
}
