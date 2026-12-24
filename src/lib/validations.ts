import { z } from "zod";

export const PRODUCT_CATEGORIES = [
  "Kaos",
  "Baju",
  "Sepatu",
  "Aksesoris",
  "Elektronik",
  "Rumah Tangga",
  "Lainnya",
] as const;

export const productCategorySchema = z.enum(PRODUCT_CATEGORIES);

export type ProductCategory = z.infer<typeof productCategorySchema>;

export const uuidSchema = z.string().uuid("ID tidak valid");

export const roleSchema = z.enum(["CLIENT", "SELLER", "ADMIN"]);

export const selfRegisterRoleSchema = z.enum(["CLIENT", "SELLER"]);

export const orderStatusSchema = z.enum([
  "PENDING",
  "PROCESSING",
  "SHIPPED",
  "COMPLETED",
  "CANCELLED",
]);

export const paymentStatusSchema = z.enum([
  "UNPAID",
  "PAID",
  "EXPIRED",
  "FAILED",
  "REFUNDED",
]);

export type OrderStatusInput = z.infer<typeof orderStatusSchema>;
export type PaymentStatusInput = z.infer<typeof paymentStatusSchema>;

export const ORDER_STATUS_LABELS: Record<OrderStatusInput, string> = {
  PENDING: "Menunggu",
  PROCESSING: "Diproses",
  SHIPPED: "Dikirim",
  COMPLETED: "Selesai",
  CANCELLED: "Dibatalkan",
};

export const PAYMENT_STATUS_LABELS: Record<PaymentStatusInput, string> = {
  UNPAID: "Belum Dibayar",
  PAID: "Lunas",
  EXPIRED: "Kadaluwarsa",
  FAILED: "Gagal",
  REFUNDED: "Dikembalikan",
};

export const ALLOWED_ORDER_TRANSITIONS: Record<
  OrderStatusInput,
  readonly OrderStatusInput[]
> = {
  PENDING: ["PROCESSING", "CANCELLED"],
  PROCESSING: ["SHIPPED", "CANCELLED"],
  SHIPPED: ["COMPLETED"],
  COMPLETED: [],
  CANCELLED: [],
};

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email("Format email tidak valid"),
  password: z.string().min(6, "Password minimal 6 karakter"),
});

export const registerSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(2, "Nama minimal 2 karakter")
      .max(100, "Nama maksimal 100 karakter"),
    email: z.string().trim().toLowerCase().email("Format email tidak valid"),
    password: z
      .string()
      .min(8, "Password minimal 8 karakter")
      .max(72, "Password maksimal 72 karakter"),
    accountType: selfRegisterRoleSchema.default("CLIENT"),
    storeName: z
      .string()
      .trim()
      .max(100, "Nama toko maksimal 100 karakter")
      .optional()
      .or(z.literal("")),
    storeCity: z
      .string()
      .trim()
      .max(80, "Kota maksimal 80 karakter")
      .optional()
      .or(z.literal("")),
    storeDescription: z
      .string()
      .trim()
      .max(500, "Deskripsi toko maksimal 500 karakter")
      .optional()
      .or(z.literal("")),
  })
  .superRefine((data, ctx) => {
    if (data.accountType === "SELLER") {
      if (!data.storeName || data.storeName.trim().length < 3) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["storeName"],
          message: "Nama toko minimal 3 karakter untuk akun Admin Toko",
        });
      }
    }
  });

export const updateStoreSchema = z.object({
  name: z
    .string()
    .trim()
    .min(3, "Nama toko minimal 3 karakter")
    .max(100, "Nama toko maksimal 100 karakter"),
  city: z
    .string()
    .trim()
    .max(80, "Kota maksimal 80 karakter")
    .optional()
    .or(z.literal("")),
  description: z
    .string()
    .trim()
    .max(500, "Deskripsi toko maksimal 500 karakter")
    .optional()
    .or(z.literal("")),
  logoUrl: z
    .string()
    .trim()
    .url("URL logo tidak valid")
    .refine(
      (val) => val.startsWith("https://") || val.startsWith("http://"),
      "URL logo harus menggunakan protokol http atau https",
    )
    .optional()
    .or(z.literal("")),
});

export type LoginInput = z.infer<typeof loginSchema>;
export type RegisterInput = z.infer<typeof registerSchema>;
export type UpdateStoreInput = z.infer<typeof updateStoreSchema>;

const slugRegex = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

const baseProductFields = {
  name: z
    .string()
    .trim()
    .min(3, "Nama produk minimal 3 karakter")
    .max(150, "Nama produk maksimal 150 karakter"),
  slug: z
    .string()
    .trim()
    .toLowerCase()
    .min(3, "Slug minimal 3 karakter")
    .max(160, "Slug maksimal 160 karakter")
    .regex(
      slugRegex,
      "Slug hanya boleh huruf kecil, angka, dan tanda hubung (-)",
    ),
  category: productCategorySchema.default("Lainnya"),
  description: z
    .string()
    .trim()
    .min(10, "Deskripsi minimal 10 karakter")
    .max(3000, "Deskripsi maksimal 3000 karakter"),
  imageUrl: z
    .string()
    .trim()
    .url("URL gambar tidak valid")
    .refine(
      (val) => val.startsWith("https://") || val.startsWith("http://"),
      "URL gambar harus menggunakan protokol http atau https",
    ),
  price: z.coerce
    .number({ invalid_type_error: "Harga harus berupa angka" })
    .finite()
    .positive("Harga harus lebih dari 0")
    .max(9_999_999_999, "Harga melebihi batas maksimum"),
  flashSalePrice: z.coerce
    .number({ invalid_type_error: "Harga flash sale harus berupa angka" })
    .finite()
    .positive("Harga flash sale harus lebih dari 0")
    .max(9_999_999_999, "Harga flash sale melebihi batas maksimum")
    .nullable()
    .optional(),
  stock: z.coerce
    .number({ invalid_type_error: "Stok harus berupa angka" })
    .int("Stok harus berupa bilangan bulat")
    .min(0, "Stok tidak boleh negatif")
    .max(1_000_000, "Stok melebihi batas maksimum"),
  initialStock: z.coerce
    .number({ invalid_type_error: "Kuota awal harus berupa angka" })
    .int("Kuota awal harus berupa bilangan bulat")
    .min(1, "Kuota awal minimal 1")
    .max(1_000_000, "Kuota awal melebihi batas maksimum"),
  isFlashSale: z.boolean(),
  flashSaleStart: z.coerce.date().nullable().optional(),
  flashSaleEnd: z.coerce.date().nullable().optional(),
  isActive: z.boolean(),
};

function validateFlashSaleRules(
  data: {
    price?: number;
    flashSalePrice?: number | null;
    isFlashSale?: boolean;
    flashSaleStart?: Date | null;
    flashSaleEnd?: Date | null;
    stock?: number;
    initialStock?: number;
  },
  ctx: z.RefinementCtx,
) {
  if (data.isFlashSale) {
    if (data.flashSalePrice == null) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["flashSalePrice"],
        message: "Harga flash sale wajib diisi jika mode flash sale aktif",
      });
    } else if (data.price != null && data.flashSalePrice >= data.price) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["flashSalePrice"],
        message: "Harga flash sale harus lebih rendah dari harga normal",
      });
    }

    if (!data.flashSaleEnd) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["flashSaleEnd"],
        message: "Waktu berakhir flash sale wajib diisi",
      });
    }
  }

  if (
    data.flashSaleStart &&
    data.flashSaleEnd &&
    data.flashSaleEnd <= data.flashSaleStart
  ) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ["flashSaleEnd"],
      message: "Waktu berakhir flash sale harus setelah waktu mulai",
    });
  }

  if (
    data.stock != null &&
    data.initialStock != null &&
    data.stock > data.initialStock
  ) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ["stock"],
      message: "Stok tidak boleh melebihi kuota stok awal",
    });
  }
}

export const createProductSchema = z
  .object({
    ...baseProductFields,
    isFlashSale: z.boolean().default(false),
    isActive: z.boolean().default(true),
  })
  .superRefine(validateFlashSaleRules);

export const updateProductSchema = z
  .object({
    id: uuidSchema,
    ...baseProductFields,
  })
  .partial()
  .required({ id: true })
  .superRefine(validateFlashSaleRules);

export const updateProductStockSchema = z.object({
  id: uuidSchema,
  stock: z.coerce
    .number({ invalid_type_error: "Stok harus berupa angka" })
    .int("Stok harus berupa bilangan bulat")
    .min(0, "Stok tidak boleh negatif")
    .max(1_000_000, "Stok melebihi batas maksimum"),
  initialStock: z.coerce
    .number({ invalid_type_error: "Kuota awal harus berupa angka" })
    .int("Kuota awal harus berupa bilangan bulat")
    .min(1, "Kuota awal minimal 1")
    .max(1_000_000, "Kuota awal melebihi batas maksimum")
    .optional(),
});

export type CreateProductInput = z.infer<typeof createProductSchema>;
export type UpdateProductInput = z.infer<typeof updateProductSchema>;
export type UpdateProductStockInput = z.infer<typeof updateProductStockSchema>;

export const addToCartSchema = z.object({
  productId: uuidSchema,
  quantity: z.coerce
    .number({ invalid_type_error: "Jumlah harus berupa angka" })
    .int("Jumlah harus berupa bilangan bulat")
    .min(1, "Jumlah minimal 1")
    .max(99, "Maksimal 99 item per penambahan"),
});

export const updateCartItemSchema = z.object({
  cartItemId: uuidSchema,
  quantity: z.coerce
    .number({ invalid_type_error: "Jumlah harus berupa angka" })
    .int("Jumlah harus berupa bilangan bulat")
    .min(1, "Jumlah minimal 1")
    .max(99, "Maksimal 99 item per produk"),
});

export const removeFromCartSchema = z.object({
  cartItemId: uuidSchema,
});

export type AddToCartInput = z.infer<typeof addToCartSchema>;
export type UpdateCartItemInput = z.infer<typeof updateCartItemSchema>;
export type RemoveFromCartInput = z.infer<typeof removeFromCartSchema>;

const indonesianPhoneRegex = /^(\+62|62|0)8[1-9][0-9]{6,11}$/;

export const checkoutSchema = z.object({
  recipientName: z
    .string()
    .trim()
    .min(2, "Nama penerima minimal 2 karakter")
    .max(100, "Nama penerima maksimal 100 karakter"),
  shippingPhone: z
    .string()
    .trim()
    .regex(
      indonesianPhoneRegex,
      "Format nomor HP tidak valid (contoh: 081234567890)",
    ),
  shippingAddress: z
    .string()
    .trim()
    .min(10, "Alamat pengiriman minimal 10 karakter")
    .max(500, "Alamat pengiriman maksimal 500 karakter"),
  notes: z
    .string()
    .trim()
    .max(300, "Catatan maksimal 300 karakter")
    .optional()
    .or(z.literal("")),
});

export const updateOrderStatusSchema = z.object({
  orderId: uuidSchema,
  status: orderStatusSchema,
});

export type CheckoutInput = z.infer<typeof checkoutSchema>;
export type UpdateOrderStatusInput = z.infer<typeof updateOrderStatusSchema>;

export const sendMessageSchema = z.object({
  roomId: uuidSchema,
  content: z
    .string()
    .trim()
    .min(1, "Pesan tidak boleh kosong")
    .max(1000, "Pesan maksimal 1000 karakter"),
});

export const markMessagesReadSchema = z.object({
  roomId: uuidSchema,
});

export type SendMessageInput = z.infer<typeof sendMessageSchema>;
export type MarkMessagesReadInput = z.infer<typeof markMessagesReadSchema>;
