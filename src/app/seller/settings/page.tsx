import { redirect } from "next/navigation";
import { SellerSettingsClient } from "@/components/seller-settings-client";
import { getCurrentUser } from "@/lib/auth";

export const dynamic = "force-dynamic";

export default async function SellerSettingsPage() {
  const user = await getCurrentUser();
  if (!user || !user.store) {
    redirect("/seller/dashboard");
  }

  return <SellerSettingsClient store={user.store} />;
}
