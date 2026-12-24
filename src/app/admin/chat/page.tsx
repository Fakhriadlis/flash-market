import { getAdminChatInboxAction } from "@/actions/chat";
import { AdminChatInboxClient } from "@/components/admin-chat-inbox-client";
import { isAppConfigured } from "@/lib/env";

export const dynamic = "force-dynamic";

export default async function AdminChatPage() {
  if (!isAppConfigured()) {
    return <AdminChatInboxClient initialThreads={[]} />;
  }

  const res = await getAdminChatInboxAction();
  return <AdminChatInboxClient initialThreads={res.success ? res.data : []} />;
}
