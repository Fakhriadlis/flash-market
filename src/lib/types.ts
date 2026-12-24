export interface StoreSummary {
  id: string;
  name: string;
  slug: string;
  city: string | null;
  logoUrl: string | null;
}

export interface StoreView extends StoreSummary {
  ownerId: string;
  description: string | null;
  isActive: boolean;
  productCount: number;
  flashSaleCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface ProductView {
  id: string;
  storeId: string | null;
  store?: StoreSummary | null;
  name: string;
  slug: string;
  category: string;
  description: string;
  imageUrl: string;
  price: number;
  flashSalePrice: number | null;
  stock: number;
  initialStock: number;
  isFlashSale: boolean;
  flashSaleStart: string | null;
  flashSaleEnd: string | null;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface ProductRealtimePatch {
  id: string;
  stock: number;
  initialStock: number;
  price: number;
  flashSalePrice: number | null;
  isFlashSale: boolean;
  flashSaleStart: string | null;
  flashSaleEnd: string | null;
  isActive: boolean;
}
