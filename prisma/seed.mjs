import { PrismaClient, Prisma } from "@prisma/client";

const db = new PrismaClient();

async function main() {
  const now = new Date();
  const in6Hours = new Date(now.getTime() + 6 * 60 * 60 * 1000);
  const in12Hours = new Date(now.getTime() + 12 * 60 * 60 * 1000);
  const in24Hours = new Date(now.getTime() + 24 * 60 * 60 * 1000);

  const products = [
    {
      name: "Sony WH-1000XM5 Wireless Noise Cancelling",
      slug: "sony-wh-1000xm5-wireless",
      description:
        "Headphone over-ear flagship dengan Active Noise Cancellation terbaik di kelasnya, daya tahan baterai 30 jam, dan dukungan Hi-Res Audio LDAC.",
      imageUrl:
        "https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=900&q=80",
      price: new Prisma.Decimal("5499000.00"),
      flashSalePrice: new Prisma.Decimal("3899000.00"),
      stock: 8,
      initialStock: 25,
      isFlashSale: true,
      flashSaleStart: now,
      flashSaleEnd: in6Hours,
      isActive: true,
    },
    {
      name: "Mechanical Keyboard 75% Aluminum Wireless",
      slug: "mechanical-keyboard-75-aluminum",
      description:
        "Keyboard mekanik gasket-mount dengan rangka aluminium CNC, hot-swappable switch, konektivitas tri-mode (USB-C, 2.4GHz, Bluetooth 5.2).",
      imageUrl:
        "https://images.unsplash.com/photo-1587829741301-dc798b83add3?auto=format&fit=crop&w=900&q=80",
      price: new Prisma.Decimal("1850000.00"),
      flashSalePrice: new Prisma.Decimal("1199000.00"),
      stock: 5,
      initialStock: 30,
      isFlashSale: true,
      flashSaleStart: now,
      flashSaleEnd: in6Hours,
      isActive: true,
    },
    {
      name: "Smartwatch Series X Titanium GPS",
      slug: "smartwatch-series-x-titanium",
      description:
        "Smartwatch layar AMOLED 1.9 inci, sensor detak jantung & SpO2 akurat, GPS dual-band, tahan air 5ATM untuk lari dan berenang.",
      imageUrl:
        "https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=900&q=80",
      price: new Prisma.Decimal("3299000.00"),
      flashSalePrice: new Prisma.Decimal("2199000.00"),
      stock: 12,
      initialStock: 40,
      isFlashSale: true,
      flashSaleStart: now,
      flashSaleEnd: in12Hours,
      isActive: true,
    },
    {
      name: "Kamera Mirrorless Alpha Compact 24MP",
      slug: "kamera-mirrorless-alpha-24mp",
      description:
        "Kamera mirrorless ringan dengan sensor APS-C 24MP, perekaman video 4K 60fps, dan autofokus mata real-time untuk kreator konten.",
      imageUrl:
        "https://images.unsplash.com/photo-1516035069371-29a1b244cc32?auto=format&fit=crop&w=900&q=80",
      price: new Prisma.Decimal("12900000.00"),
      flashSalePrice: new Prisma.Decimal("9499000.00"),
      stock: 3,
      initialStock: 10,
      isFlashSale: true,
      flashSaleStart: now,
      flashSaleEnd: in6Hours,
      isActive: true,
    },
    {
      name: "Sepatu Lari Ultra Cushion Pro",
      slug: "sepatu-lari-ultra-cushion-pro",
      description:
        "Midsole busa responsif untuk lari jarak jauh, upper engineered mesh breathable, dan outsole karet anti-slip di segala permukaan.",
      imageUrl:
        "https://images.unsplash.com/photo-1542291026-7eec264c27ff?auto=format&fit=crop&w=900&q=80",
      price: new Prisma.Decimal("1599000.00"),
      flashSalePrice: new Prisma.Decimal("899000.00"),
      stock: 18,
      initialStock: 50,
      isFlashSale: true,
      flashSaleStart: now,
      flashSaleEnd: in24Hours,
      isActive: true,
    },
    {
      name: "Espresso Maker Compact Stainless 15 Bar",
      slug: "espresso-maker-compact-15bar",
      description:
        "Mesin espresso rumahan tekanan 15 bar dengan steam wand untuk latte art dan pemanasan cepat thermoblock 35 detik.",
      imageUrl:
        "https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?auto=format&fit=crop&w=900&q=80",
      price: new Prisma.Decimal("2499000.00"),
      flashSalePrice: null,
      stock: 15,
      initialStock: 20,
      isFlashSale: false,
      flashSaleStart: null,
      flashSaleEnd: null,
      isActive: true,
    },
  ];

  for (const product of products) {
    await db.product.upsert({
      where: { slug: product.slug },
      update: {},
      create: product,
    });
  }

  console.log(`Seed selesai: ${products.length} produk siap ditampilkan.`);
}

main()
  .catch((err) => {
    console.error("Seed gagal:", err);
    process.exit(1);
  })
  .finally(async () => {
    await db.$disconnect();
  });
