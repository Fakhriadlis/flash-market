"use client";

import { useCallback, useEffect, useRef, useState, useTransition } from "react";
import { MessageSquareText, Send } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { LiveIndicator } from "@/components/live-indicator";
import { useRealtimeChat } from "@/hooks/use-realtime";
import {
  getAdminChatInboxAction,
  getChatMessagesAction,
  markMessagesReadAction,
  sendMessageAction,
  type ChatThreadSummary,
  type SerializedMessage,
} from "@/actions/chat";
import {
  createBrowserSupabaseClient,
  REALTIME_CHANNELS,
  REALTIME_TABLES,
} from "@/lib/supabase";
import { cn } from "@/lib/utils";

export function AdminChatInboxClient({
  initialThreads,
}: {
  initialThreads: ChatThreadSummary[];
}) {
  const [threads, setThreads] = useState<ChatThreadSummary[]>(initialThreads);
  const [selectedRoomId, setSelectedRoomId] = useState<string | null>(
    initialThreads[0]?.roomId ?? null,
  );
  const [initialMessages, setInitialMessages] = useState<SerializedMessage[]>(
    [],
  );
  const [draft, setDraft] = useState("");
  const [isPending, startTransition] = useTransition();
  const bottomRef = useRef<HTMLDivElement>(null);

  const selectedThread =
    threads.find((t) => t.roomId === selectedRoomId) ?? null;

  const handleIncoming = useCallback(() => {
    if (selectedRoomId) {
      void markMessagesReadAction({ roomId: selectedRoomId });
      setThreads((prev) =>
        prev.map((t) =>
          t.roomId === selectedRoomId ? { ...t, unreadCount: 0 } : t,
        ),
      );
    }
  }, [selectedRoomId]);

  const { messages, setMessages, status } = useRealtimeChat({
    roomId: selectedRoomId,
    initialMessages,
    onIncomingMessage: handleIncoming,
  });

  useEffect(() => {
    if (
      !process.env.NEXT_PUBLIC_SUPABASE_URL ||
      !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
    ) {
      return;
    }

    const supabase = createBrowserSupabaseClient();
    const channel = supabase
      .channel(REALTIME_CHANNELS.ADMIN_CHAT_INBOX)
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: REALTIME_TABLES.MESSAGES,
        },
        () => {
          void getAdminChatInboxAction().then((res) => {
            if (res.success) setThreads(res.data);
          });
        },
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  useEffect(() => {
    if (!selectedRoomId) return;
    let cancelled = false;
    void getChatMessagesAction(selectedRoomId).then((res) => {
      if (cancelled) return;
      if (res.success) {
        setInitialMessages(res.data);
        void markMessagesReadAction({ roomId: selectedRoomId });
        setThreads((prev) =>
          prev.map((t) =>
            t.roomId === selectedRoomId ? { ...t, unreadCount: 0 } : t,
          ),
        );
      }
    });
    return () => {
      cancelled = true;
    };
  }, [selectedRoomId]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages.length]);

  function handleSend(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedRoomId || !draft.trim()) return;

    startTransition(async () => {
      const result = await sendMessageAction({
        roomId: selectedRoomId,
        content: draft.trim(),
      });
      if (!result.success) {
        toast.error(result.error);
        return;
      }
      setDraft("");
      setMessages((prev) =>
        prev.some((m) => m.id === result.data.id)
          ? prev
          : [...prev, result.data],
      );
      setThreads((prev) =>
        prev.map((t) =>
          t.roomId === selectedRoomId
            ? {
                ...t,
                lastMessage: result.data.content,
                lastMessageRole: "ADMIN",
                lastMessageAt: result.data.createdAt,
              }
            : t,
        ),
      );
    });
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-zinc-950">
            Live Chat Inbox
          </h1>
          <p className="text-sm text-zinc-500">
            Balas pertanyaan pembeli secara real-time tanpa reload halaman.
          </p>
        </div>
        <LiveIndicator status={status} label="LIVE" />
      </div>

      <Card className="grid min-h-[560px] overflow-hidden rounded-2xl border-0 bg-white py-0 shadow-none lg:grid-cols-[300px_1fr]">
        <aside className="border-b lg:border-r lg:border-b-0">
          <div className="border-b px-4 py-3 text-sm font-semibold">
            Percakapan ({threads.length})
          </div>
          <div className="max-h-60 overflow-y-auto lg:max-h-[510px]">
            {threads.length === 0 ? (
              <div className="p-6 text-center text-xs text-muted-foreground">
                Belum ada pesan masuk dari pembeli.
              </div>
            ) : (
              threads.map((thread) => {
                const active = thread.roomId === selectedRoomId;
                return (
                  <button
                    key={thread.roomId}
                    type="button"
                    onClick={() => setSelectedRoomId(thread.roomId)}
                    className={cn(
                      "flex w-full items-start justify-between gap-2 border-b border-zinc-100 px-4 py-3 text-left transition-colors",
                      active ? "bg-orange-50" : "hover:bg-zinc-50",
                    )}
                  >
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold text-zinc-950">
                        {thread.clientName}
                      </p>
                      <p className="truncate text-xs text-zinc-500">
                        {thread.lastMessageRole === "ADMIN" ? "Anda: " : ""}
                        {thread.lastMessage}
                      </p>
                    </div>
                    {thread.unreadCount > 0 ? (
                      <Badge className="shrink-0 rounded-md bg-orange-500 text-white">
                        {thread.unreadCount}
                      </Badge>
                    ) : null}
                  </button>
                );
              })
            )}
          </div>
        </aside>

        <section className="flex min-h-[420px] flex-col">
          {!selectedThread ? (
            <div className="flex flex-1 flex-col items-center justify-center p-8 text-center text-muted-foreground">
              <MessageSquareText className="mb-2 size-10 opacity-40" />
              <p className="text-sm font-medium">Pilih percakapan</p>
              <p className="text-xs">
                Pesan dari pembeli akan tampil di sini secara real-time.
              </p>
            </div>
          ) : (
            <>
              <div className="border-b px-4 py-3">
                <p className="font-semibold">{selectedThread.clientName}</p>
                <p className="text-xs text-muted-foreground">
                  {selectedThread.clientEmail}
                </p>
              </div>

              <div className="flex-1 space-y-3 overflow-y-auto bg-zinc-50 p-4">
                {messages.map((msg) => {
                  const isMine = msg.senderRole === "ADMIN";
                  return (
                    <div
                      key={msg.id}
                      className={cn(
                        "flex flex-col",
                        isMine ? "items-end" : "items-start",
                      )}
                    >
                      <div
                        className={cn(
                          "max-w-[78%] rounded-lg px-3.5 py-2 text-sm",
                          isMine
                            ? "bg-orange-500 text-white"
                            : "border border-zinc-200 bg-white text-zinc-950",
                        )}
                      >
                        <p className="whitespace-pre-wrap break-words">
                          {msg.content}
                        </p>
                      </div>
                      <span className="mt-1 px-1 text-[10px] text-zinc-500">
                        {isMine ? "Admin" : selectedThread.clientName} ·{" "}
                        {new Date(msg.createdAt).toLocaleTimeString("id-ID", {
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </span>
                    </div>
                  );
                })}
                <div ref={bottomRef} />
              </div>

              <form
                onSubmit={handleSend}
                className="flex items-center gap-2 border-t border-zinc-200 bg-white p-3"
              >
                <Input
                  placeholder="Tulis balasan untuk pembeli..."
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  disabled={isPending}
                  className="rounded-md border-zinc-200"
                />
                <Button
                  type="submit"
                  size="icon"
                  disabled={isPending || draft.trim().length === 0}
                  className="shrink-0 rounded-md bg-orange-500 text-white hover:bg-orange-600"
                  aria-label="Kirim balasan"
                >
                  <Send className="size-4" />
                </Button>
              </form>
            </>
          )}
        </section>
      </Card>
    </div>
  );
}
