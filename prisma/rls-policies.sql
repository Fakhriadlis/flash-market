-- Aktifkan Row Level Security (RLS) di semua tabel multi-store
-- Catatan: Prisma terhubung sebagai role `postgres` sehingga tetap memiliki akses penuh
-- di sisi server (Server Actions). Policy di bawah membatasi akses langsung client
-- (PostgREST / Supabase Realtime) hanya untuk SELECT yang sah.

ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE stores ENABLE ROW LEVEL SECURITY;
ALTER TABLE products ENABLE ROW LEVEL SECURITY;
ALTER TABLE cart_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE order_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE messages ENABLE ROW LEVEL SECURITY;

-- Helper SECURITY DEFINER untuk mengecek role ADMIN tanpa memicu rekursi RLS
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS boolean
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
STABLE
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.users
    WHERE id = auth.uid() AND role = 'ADMIN'
  );
$$;

-- Helper SECURITY DEFINER untuk mengecek kepemilikan toko milik user login
CREATE OR REPLACE FUNCTION public.owns_store(target_store_id uuid)
RETURNS boolean
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
STABLE
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.stores
    WHERE id = target_store_id AND owner_id = auth.uid()
  );
$$;

-- USERS: user hanya bisa membaca profilnya sendiri (Admin bisa membaca semua)
DROP POLICY IF EXISTS "users_select_own_or_admin" ON public.users;
CREATE POLICY "users_select_own_or_admin" ON public.users
  FOR SELECT
  USING (auth.uid() = id OR public.is_admin());

-- STORES: publik bisa membaca toko aktif, pemilik/Admin bisa baca semua
DROP POLICY IF EXISTS "stores_select_public" ON public.stores;
CREATE POLICY "stores_select_public" ON public.stores
  FOR SELECT
  USING (is_active = true OR owner_id = auth.uid() OR public.is_admin());

-- PRODUCTS: publik bisa membaca produk aktif, pemilik toko & Admin bisa baca semua produknya
DROP POLICY IF EXISTS "products_select_public" ON public.products;
CREATE POLICY "products_select_public" ON public.products
  FOR SELECT
  USING (
    is_active = true
    OR public.is_admin()
    OR (store_id IS NOT NULL AND public.owns_store(store_id))
  );

-- ORDERS: pembeli melihat pesanannya, penjual melihat pesanan tokonya, Admin melihat semua
DROP POLICY IF EXISTS "orders_select_own_or_admin" ON public.orders;
CREATE POLICY "orders_select_own_or_admin" ON public.orders
  FOR SELECT
  USING (
    auth.uid() = user_id
    OR public.is_admin()
    OR (store_id IS NOT NULL AND public.owns_store(store_id))
  );

-- MESSAGES: pembeli melihat ruang miliknya, Admin melihat semua
DROP POLICY IF EXISTS "messages_select_own_room_or_admin" ON public.messages;
CREATE POLICY "messages_select_own_room_or_admin" ON public.messages
  FOR SELECT
  USING (auth.uid() = room_id OR public.is_admin());

-- Tambahkan stores ke publication supabase_realtime bila belum ada
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_publication_tables
    WHERE pubname = 'supabase_realtime' AND tablename = 'stores'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE stores;
  END IF;
END $$;
