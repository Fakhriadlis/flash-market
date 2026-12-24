import { PrismaClient } from "@prisma/client";

const db = new PrismaClient();

async function main() {
  const admin = await db.user.findFirst({
    where: { role: "ADMIN" },
    orderBy: { createdAt: "asc" },
  });

  if (!admin) {
    console.log("Belum ada akun ADMIN di tabel users — skip backfill toko default.");
    return;
  }

  const officialStore = await db.store.upsert({
    where: { ownerId: admin.id },
    update: {},
    create: {
      ownerId: admin.id,
      name: "FlashMarket Official",
      slug: "flashmarket-official",
      city: "Jakarta Selatan",
      description:
        "Toko resmi FlashMarket dengan kurasi gadget & kebutuhan harian bergaransi resmi.",
      isActive: true,
    },
  });

  const updatedProducts = await db.product.updateMany({
    where: { storeId: null },
    data: { storeId: officialStore.id },
  });

  const updatedOrders = await db.order.updateMany({
    where: { storeId: null },
    data: { storeId: officialStore.id },
  });

  console.log(
    `Backfill selesai: Toko "${officialStore.name}" siap. Produk diupdate: ${updatedProducts.count}, Order diupdate: ${updatedOrders.count}.`,
  );
}

main()
  .catch((err) => {
    console.error("Backfill gagal:", err);
    process.exit(1);
  })
  .finally(async () => {
    await db.$disconnect();
  });
