"use client";

import { useCallback, useEffect, useRef, useState, useTransition } from "react";
import { MessageCircle, Send } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { LiveIndicator } from "@/components/live-indicator";
import { useRealtimeChat } from "@/hooks/use-realtime";
import {
  getChatMessagesAction,
  markMessagesReadAction,
  sendMessageAction,
  type SerializedMessage,
} from "@/actions/chat";
import { cn } from "@/lib/utils";

interface ClientChatWidgetProps {
  userId: string;
  userName: string;
}

export function ClientChatWidget({ userId, userName }: ClientChatWidgetProps) {
  const [open, setOpen] = useState(false);
  const [initialMessages, setInitialMessages] = useState<SerializedMessage[]>(
    [],
  );
  const [loading, setLoading] = useState(false);
  const [draft, setDraft] = useState("");
  const [isPending, startTransition] = useTransition();
  const bottomRef = useRef<HTMLDivElement>(null);

  const handleIncoming = useCallback(() => {
    if (open) {
      void markMessagesReadAction({ roomId: userId });
    }
  }, [open, userId]);

  const { messages, setMessages, status } = useRealtimeChat({
    roomId: open ? userId : null,
    initialMessages,
    onIncomingMessage: handleIncoming,
  });

  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    setLoading(true);
    void getChatMessagesAction(userId).then((res) => {
      if (cancelled) return;
      if (res.success) {
        setInitialMessages(res.data);
        void markMessagesReadAction({ roomId: userId });
      }
      setLoading(false);
    });
    return () => {
      cancelled = true;
    };
  }, [open, userId]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages.length, open]);

  function handleSend(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = draft.trim();
    if (!trimmed) return;

    startTransition(async () => {
      const result = await sendMessageAction({
        roomId: userId,
        content: trimmed,
      });
      if (result.success) {
        setDraft("");
        setMessages((prev) =>
          prev.some((m) => m.id === result.data.id)
            ? prev
            : [...prev, result.data],
        );
      } else {
        toast.error(result.error);
      }
    });
  }

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger
        render={
          <Button
            size="lg"
            className="fixed right-5 bottom-5 z-40 h-11 rounded-lg bg-orange-500 px-4 text-white hover:bg-orange-600"
          />
        }
      >
        <MessageCircle className="size-5" />
        <span className="hidden sm:inline">Chat Admin</span>
      </SheetTrigger>

      <SheetContent
        side="right"
        className="flex w-full flex-col gap-0 p-0 sm:max-w-md"
      >
        <SheetHeader className="border-b px-4 py-3.5">
          <div className="flex items-center justify-between pr-8">
            <div>
              <SheetTitle className="text-base">Live Chat Support</SheetTitle>
              <p className="text-xs text-muted-foreground">
                Halo {userName}, tim admin siap membantu.
              </p>
            </div>
            <LiveIndicator status={status} />
          </div>
        </SheetHeader>

        <div className="flex-1 space-y-3 overflow-y-auto bg-zinc-50 p-4">
          {loading ? (
            <p className="py-8 text-center text-sm text-muted-foreground">
              Memuat percakapan...
            </p>
          ) : messages.length === 0 ? (
            <div className="rounded-xl border border-dashed bg-background p-6 text-center">
              <MessageCircle className="mx-auto mb-2 size-8 text-orange-500/70" />
              <p className="text-sm font-medium">Belum ada pesan</p>
              <p className="mt-1 text-xs text-muted-foreground">
                Tanyakan stok produk, status pengiriman, atau promo flash sale.
              </p>
            </div>
          ) : (
            messages.map((msg) => {
              const isMine = msg.senderRole === "CLIENT";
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
                      "max-w-[82%] rounded-lg px-3.5 py-2 text-sm",
                      isMine
                        ? "bg-orange-500 text-white"
                        : "border border-zinc-200 bg-white text-zinc-950",
                    )}
                  >
                    <p className="whitespace-pre-wrap break-words">
                      {msg.content}
                    </p>
                  </div>
                  <span className="mt-1 px-1 text-[10px] text-muted-foreground">
                    {isMine ? "Anda" : "Admin"} ·{" "}
                    {new Date(msg.createdAt).toLocaleTimeString("id-ID", {
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </span>
                </div>
              );
            })
          )}
          <div ref={bottomRef} />
        </div>

        <form
          onSubmit={handleSend}
          className="flex items-center gap-2 border-t bg-background p-3"
        >
          <Input
            placeholder="Tulis pesan untuk Admin..."
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            maxLength={1000}
            disabled={isPending}
          />
          <Button
            type="submit"
            size="icon"
            disabled={isPending || draft.trim().length === 0}
            className="shrink-0 rounded-md bg-orange-500 text-white hover:bg-orange-600"
            aria-label="Kirim pesan"
          >
            <Send className="size-4" />
          </Button>
        </form>
      </SheetContent>
    </Sheet>
  );
}
