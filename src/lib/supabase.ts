import { createBrowserClient } from "@supabase/ssr";
import type { SupabaseClient } from "@supabase/supabase-js";

export const REALTIME_TABLES = {
  STORES: "stores",
  PRODUCTS: "products",
  ORDERS: "orders",
  MESSAGES: "messages",
} as const;

export const REALTIME_CHANNELS = {
  STOCK_UPDATES: "realtime-products-stock",
  ORDER_STATUS: (userId: string) => `realtime-orders-${userId}`,
  SELLER_ORDERS: (storeId: string) => `realtime-seller-orders-${storeId}`,
  ADMIN_ORDERS: "realtime-admin-orders",
  CHAT_ROOM: (roomId: string) => `realtime-chat-${roomId}`,
  ADMIN_CHAT_INBOX: "realtime-admin-chat-inbox",
} as const;

export interface RealtimeProductRow {
  id: string;
  store_id: string | null;
  name: string;
  slug: string;
  category: string;
  price: string;
  flash_sale_price: string | null;
  stock: number;
  initial_stock: number;
  is_flash_sale: boolean;
  flash_sale_start: string | null;
  flash_sale_end: string | null;
  is_active: boolean;
  updated_at: string;
}

export type RealtimeOrderStatus =
  | "PENDING"
  | "PROCESSING"
  | "SHIPPED"
  | "COMPLETED"
  | "CANCELLED";

export type RealtimePaymentStatus =
  | "UNPAID"
  | "PAID"
  | "EXPIRED"
  | "FAILED"
  | "REFUNDED";

export interface RealtimeOrderRow {
  id: string;
  order_number: string;
  payment_group_id: string | null;
  user_id: string;
  store_id: string | null;
  status: RealtimeOrderStatus;
  payment_status: RealtimePaymentStatus;
  payment_method: string | null;
  paid_at: string | null;
  total_amount: string;
  created_at: string;
  updated_at: string;
}

export interface RealtimeMessageRow {
  id: string;
  room_id: string;
  sender_id: string;
  sender_role: "CLIENT" | "SELLER" | "ADMIN";
  content: string;
  is_read: boolean;
  created_at: string;
}

export interface RealtimeDatabase {
  public: {
    Tables: {
      products: {
        Row: RealtimeProductRow;
        Insert: Partial<RealtimeProductRow>;
        Update: Partial<RealtimeProductRow>;
        Relationships: [];
      };
      orders: {
        Row: RealtimeOrderRow;
        Insert: Partial<RealtimeOrderRow>;
        Update: Partial<RealtimeOrderRow>;
        Relationships: [];
      };
      messages: {
        Row: RealtimeMessageRow;
        Insert: Partial<RealtimeMessageRow>;
        Update: Partial<RealtimeMessageRow>;
        Relationships: [];
      };
    };
    Views: Record<string, never>;
    Functions: Record<string, never>;
    Enums: {
      role: "CLIENT" | "SELLER" | "ADMIN";
      order_status: RealtimeOrderStatus;
      payment_status: RealtimePaymentStatus;
    };
    CompositeTypes: Record<string, never>;
  };
}

let browserClient: SupabaseClient<RealtimeDatabase> | undefined;

function getSupabasePublicEnv() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!url || !anonKey) {
    throw new Error(
      "Environment variable NEXT_PUBLIC_SUPABASE_URL dan NEXT_PUBLIC_SUPABASE_ANON_KEY wajib diisi.",
    );
  }

  return { url, anonKey };
}

export function createBrowserSupabaseClient(): SupabaseClient<RealtimeDatabase> {
  if (!browserClient) {
    const { url, anonKey } = getSupabasePublicEnv();
    browserClient = createBrowserClient<RealtimeDatabase>(url, anonKey);
  }

  return browserClient;
}
