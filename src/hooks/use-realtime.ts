"use client";

import { useEffect, useState } from "react";
import {
  createBrowserSupabaseClient,
  REALTIME_CHANNELS,
  REALTIME_TABLES,
  type RealtimeMessageRow,
  type RealtimeOrderRow,
  type RealtimeProductRow,
} from "@/lib/supabase";
import type { ProductView } from "@/lib/types";
import type { SerializedMessage } from "@/actions/chat";
import type { SerializedOrder } from "@/actions/orders";

export type RealtimeStatus = "connecting" | "live" | "offline";

function isSupabasePublicConfigured(): boolean {
  return Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL &&
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
  );
}

export function useRealtimeProducts(initialProducts: ProductView[]) {
  const [products, setProducts] = useState<ProductView[]>(initialProducts);
  const [status, setStatus] = useState<RealtimeStatus>(
    isSupabasePublicConfigured() ? "connecting" : "offline",
  );
  const [lastUpdatedId, setLastUpdatedId] = useState<string | null>(null);

  useEffect(() => {
    setProducts(initialProducts);
  }, [initialProducts]);

  useEffect(() => {
    if (!isSupabasePublicConfigured()) return;

    const supabase = createBrowserSupabaseClient();
    const channel = supabase
      .channel(`${REALTIME_CHANNELS.STOCK_UPDATES}-list`)
      .on(
        "postgres_changes",
        {
          event: "UPDATE",
          schema: "public",
          table: REALTIME_TABLES.PRODUCTS,
        },
        (payload) => {
          const row = payload.new as RealtimeProductRow;
          setLastUpdatedId(row.id);
          setProducts((prev) =>
            prev.map((item) =>
              item.id === row.id
                ? {
                    ...item,
                    name: row.name,
                    slug: row.slug,
                    category: row.category,
                    price: Number(row.price),
                    flashSalePrice:
                      row.flash_sale_price != null
                        ? Number(row.flash_sale_price)
                        : null,
                    stock: row.stock,
                    initialStock: row.initial_stock,
                    isFlashSale: row.is_flash_sale,
                    flashSaleStart: row.flash_sale_start,
                    flashSaleEnd: row.flash_sale_end,
                    isActive: row.is_active,
                    updatedAt: row.updated_at,
                  }
                : item,
            ),
          );
          window.setTimeout(() => {
            setLastUpdatedId((current) => (current === row.id ? null : current));
          }, 1200);
        },
      )
      .on(
        "postgres_changes",
        {
          event: "DELETE",
          schema: "public",
          table: REALTIME_TABLES.PRODUCTS,
        },
        (payload) => {
          const oldRow = payload.old as { id?: string };
          if (!oldRow.id) return;
          setProducts((prev) => prev.filter((item) => item.id !== oldRow.id));
        },
      )
      .subscribe((state) => {
        if (state === "SUBSCRIBED") setStatus("live");
        else if (state === "CHANNEL_ERROR" || state === "TIMED_OUT") {
          setStatus("offline");
        }
      });

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  return { products, setProducts, status, lastUpdatedId };
}

export function useRealtimeProductStock(
  productId: string,
  initialStock: number,
  initialQuota: number,
) {
  const [stock, setStock] = useState(initialStock);
  const [initialStockState, setInitialStockState] = useState(initialQuota);
  const [status, setStatus] = useState<RealtimeStatus>(
    isSupabasePublicConfigured() ? "connecting" : "offline",
  );
  const [justUpdated, setJustUpdated] = useState(false);

  useEffect(() => {
    setStock(initialStock);
    setInitialStockState(initialQuota);
  }, [initialStock, initialQuota]);

  useEffect(() => {
    if (!isSupabasePublicConfigured()) return;

    const supabase = createBrowserSupabaseClient();
    const channel = supabase
      .channel(`${REALTIME_CHANNELS.STOCK_UPDATES}-${productId}`)
      .on(
        "postgres_changes",
        {
          event: "UPDATE",
          schema: "public",
          table: REALTIME_TABLES.PRODUCTS,
          filter: `id=eq.${productId}`,
        },
        (payload) => {
          const row = payload.new as RealtimeProductRow;
          setStock(row.stock);
          setInitialStockState(row.initial_stock);
          setJustUpdated(true);
          window.setTimeout(() => setJustUpdated(false), 1400);
        },
      )
      .subscribe((state) => {
        if (state === "SUBSCRIBED") setStatus("live");
        else if (state === "CHANNEL_ERROR" || state === "TIMED_OUT") {
          setStatus("offline");
        }
      });

    return () => {
      supabase.removeChannel(channel);
    };
  }, [productId]);

  return { stock, initialStock: initialStockState, status, justUpdated };
}

export function useRealtimeOrders(options: {
  initialOrders: SerializedOrder[];
  userId?: string;
  storeId?: string;
  isAdmin?: boolean;
  onOrderEvent?: (event: "INSERT" | "UPDATE", row: RealtimeOrderRow) => void;
}) {
  const { initialOrders, userId, storeId, isAdmin = false, onOrderEvent } =
    options;
  const [orders, setOrders] = useState<SerializedOrder[]>(initialOrders);
  const [status, setStatus] = useState<RealtimeStatus>(
    isSupabasePublicConfigured() ? "connecting" : "offline",
  );

  useEffect(() => {
    setOrders(initialOrders);
  }, [initialOrders]);

  useEffect(() => {
    if (!isSupabasePublicConfigured()) return;
    if (!isAdmin && !userId && !storeId) return;

    const supabase = createBrowserSupabaseClient();
    const channelName = storeId
      ? REALTIME_CHANNELS.SELLER_ORDERS(storeId)
      : isAdmin
        ? REALTIME_CHANNELS.ADMIN_ORDERS
        : REALTIME_CHANNELS.ORDER_STATUS(userId!);

    const filter = storeId
      ? `store_id=eq.${storeId}`
      : isAdmin
        ? undefined
        : `user_id=eq.${userId}`;

    const channel = supabase
      .channel(channelName)
      .on(
        "postgres_changes",
        {
          event: "UPDATE",
          schema: "public",
          table: REALTIME_TABLES.ORDERS,
          ...(filter ? { filter } : {}),
        },
        (payload) => {
          const row = payload.new as RealtimeOrderRow;
          setOrders((prev) =>
            prev.map((order) =>
              order.id === row.id
                ? {
                    ...order,
                    status: row.status,
                    paymentStatus: row.payment_status,
                    paymentMethod: row.payment_method,
                    paidAt: row.paid_at,
                    updatedAt: row.updated_at,
                  }
                : order,
            ),
          );
          onOrderEvent?.("UPDATE", row);
        },
      )
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: REALTIME_TABLES.ORDERS,
          ...(filter ? { filter } : {}),
        },
        (payload) => {
          const row = payload.new as RealtimeOrderRow;
          onOrderEvent?.("INSERT", row);
        },
      )
      .subscribe((state) => {
        if (state === "SUBSCRIBED") setStatus("live");
        else if (state === "CHANNEL_ERROR" || state === "TIMED_OUT") {
          setStatus("offline");
        }
      });

    return () => {
      supabase.removeChannel(channel);
    };
  }, [userId, isAdmin, onOrderEvent]);

  return { orders, setOrders, status };
}

export function useRealtimeChat(options: {
  roomId: string | null;
  initialMessages: SerializedMessage[];
  onIncomingMessage?: (row: RealtimeMessageRow) => void;
}) {
  const { roomId, initialMessages, onIncomingMessage } = options;
  const [messages, setMessages] =
    useState<SerializedMessage[]>(initialMessages);
  const [status, setStatus] = useState<RealtimeStatus>(
    isSupabasePublicConfigured() ? "connecting" : "offline",
  );

  useEffect(() => {
    setMessages(initialMessages);
  }, [initialMessages]);

  useEffect(() => {
    if (!isSupabasePublicConfigured() || !roomId) return;

    const supabase = createBrowserSupabaseClient();
    const channel = supabase
      .channel(REALTIME_CHANNELS.CHAT_ROOM(roomId))
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: REALTIME_TABLES.MESSAGES,
          filter: `room_id=eq.${roomId}`,
        },
        (payload) => {
          const row = payload.new as RealtimeMessageRow;
          setMessages((prev) => {
            if (prev.some((m) => m.id === row.id)) return prev;
            return [
              ...prev,
              {
                id: row.id,
                roomId: row.room_id,
                senderId: row.sender_id,
                senderRole: row.sender_role,
                senderName: row.sender_role === "ADMIN" ? "Admin" : "Pelanggan",
                content: row.content,
                isRead: row.is_read,
                createdAt: row.created_at,
              },
            ];
          });
          onIncomingMessage?.(row);
        },
      )
      .on(
        "postgres_changes",
        {
          event: "UPDATE",
          schema: "public",
          table: REALTIME_TABLES.MESSAGES,
          filter: `room_id=eq.${roomId}`,
        },
        (payload) => {
          const row = payload.new as RealtimeMessageRow;
          setMessages((prev) =>
            prev.map((m) =>
              m.id === row.id ? { ...m, isRead: row.is_read } : m,
            ),
          );
        },
      )
      .subscribe((state) => {
        if (state === "SUBSCRIBED") setStatus("live");
        else if (state === "CHANNEL_ERROR" || state === "TIMED_OUT") {
          setStatus("offline");
        }
      });

    return () => {
      supabase.removeChannel(channel);
    };
  }, [roomId, onIncomingMessage]);

  return { messages, setMessages, status };
}
