import { AdminProductsClient } from "@/components/admin-products-client";
import { getCurrentUser } from "@/lib/auth";
import { getAllProductsAdmin } from "@/lib/queries";

export const dynamic = "force-dynamic";

export default async function SellerProductsPage() {
  const user = await getCurrentUser();
  const storeId = user?.store?.id;
  const { products } = storeId
    ? await getAllProductsAdmin(storeId)
    : { products: [] };

  return (
    <AdminProductsClient
      initialProducts={products}
      storeName={user?.store?.name}
    />
  );
}
