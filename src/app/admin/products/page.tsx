import { AdminProductsClient } from "@/components/admin-products-client";
import { getAllProductsAdmin } from "@/lib/queries";

export const dynamic = "force-dynamic";

export default async function AdminProductsPage() {
  const { products } = await getAllProductsAdmin();
  return <AdminProductsClient initialProducts={products} />;
}
