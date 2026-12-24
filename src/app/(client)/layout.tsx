import { ClientNavbar } from "@/components/client-navbar";
import { ClientChatWidget } from "@/components/client-chat-widget";
import { getCurrentUser } from "@/lib/auth";
import { isAppConfigured } from "@/lib/env";
import { getCartCountForUser } from "@/lib/queries";

export const dynamic = "force-dynamic";

export default async function ClientLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const configured = isAppConfigured();
  const user = configured ? await getCurrentUser() : null;
  const cartCount =
    user && user.role === "CLIENT" ? await getCartCountForUser(user.id) : 0;

  return (
    <div className="flex min-h-screen flex-col bg-white">
      <ClientNavbar user={user} cartCount={cartCount} />
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6">
        {children}
      </main>
      <footer className="border-t border-zinc-200/80 bg-[#F5F5F7] py-6">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-2 px-4 text-xs text-zinc-500 sm:flex-row sm:px-6">
          <p>© {new Date().getFullYear()} FlashMarket — Real-Time Flash-Sale Marketplace.</p>
          <p>Next.js App Router · Prisma $transaction · Supabase Realtime · Midtrans</p>
        </div>
      </footer>
      {user && user.role === "CLIENT" ? (
        <ClientChatWidget userId={user.id} userName={user.name} />
      ) : null}
    </div>
  );
}
