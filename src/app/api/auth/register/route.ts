import { NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { createClient } from "@supabase/supabase-js";
import crypto from "node:crypto";
import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { createServerSupabaseClient } from "@/lib/supabase-server";
import { fail, formatZodError, ok } from "@/lib/action-result";
import { registerSchema } from "@/lib/validations";

function slugifyStoreName(name: string): string {
  const base = name
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
  return base.length >= 2 ? base : "toko";
}

async function generateUniqueStoreSlug(
  tx: Prisma.TransactionClient,
  storeName: string,
): Promise<string> {
  const base = slugifyStoreName(storeName);
  const existing = await tx.store.findUnique({
    where: { slug: base },
    select: { id: true },
  });
  if (!existing) return base;
  const suffix = crypto.randomBytes(2).toString("hex");
  return `${base}-${suffix}`;
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = registerSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(formatZodError(parsed.error), { status: 400 });
    }

    const email = parsed.data.email.toLowerCase();
    const role: "CLIENT" | "SELLER" = parsed.data.accountType;
    const storeName = parsed.data.storeName?.trim() || "";
    const storeCity = parsed.data.storeCity?.trim() || null;
    const storeDescription = parsed.data.storeDescription?.trim() || null;

    const existingUser = await db.user.findUnique({
      where: { email },
      select: { id: true },
    });
    if (existingUser) {
      return NextResponse.json(fail("Email sudah terdaftar. Silakan login."), {
        status: 409,
      });
    }

    const supabase = await createServerSupabaseClient();
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

    let authUserId: string;
    let needsEmailConfirmation = false;

    if (supabaseUrl && serviceRoleKey) {
      const adminClient = createClient(supabaseUrl, serviceRoleKey, {
        auth: {
          autoRefreshToken: false,
          persistSession: false,
        },
      });

      const { data: created, error: createError } =
        await adminClient.auth.admin.createUser({
          email,
          password: parsed.data.password,
          email_confirm: true,
          user_metadata: {
            name: parsed.data.name,
            accountType: role,
          },
        });

      if (createError) {
        const msg = createError.message.toLowerCase();
        if (msg.includes("already") || msg.includes("exists")) {
          return NextResponse.json(
            fail("Email sudah terdaftar. Silakan login."),
            { status: 409 },
          );
        }
        return NextResponse.json(fail(createError.message), { status: 400 });
      }

      if (!created.user) {
        return NextResponse.json(fail("Pendaftaran gagal. Silakan coba lagi."), {
          status: 400,
        });
      }

      authUserId = created.user.id;
    } else {
      const { data, error } = await supabase.auth.signUp({
        email,
        password: parsed.data.password,
        options: {
          data: {
            name: parsed.data.name,
            accountType: role,
          },
        },
      });

      if (error) {
        const msg = error.message.toLowerCase();
        if (msg.includes("already")) {
          return NextResponse.json(
            fail("Email sudah terdaftar. Silakan login."),
            { status: 409 },
          );
        }
        if (msg.includes("rate limit")) {
          return NextResponse.json(
            fail(
              "Batas kirim email Supabase tercapai. Matikan 'Confirm email' di Supabase Dashboard atau tambahkan SUPABASE_SERVICE_ROLE_KEY di .env.",
            ),
            { status: 429 },
          );
        }
        return NextResponse.json(fail(error.message), { status: 400 });
      }

      if (!data.user || !data.user.email) {
        return NextResponse.json(fail("Pendaftaran gagal. Silakan coba lagi."), {
          status: 400,
        });
      }

      if (
        Array.isArray(data.user.identities) &&
        data.user.identities.length === 0
      ) {
        return NextResponse.json(
          fail("Email sudah terdaftar. Silakan login."),
          { status: 409 },
        );
      }

      authUserId = data.user.id;
      needsEmailConfirmation = !data.session;
    }

    await db.$transaction(async (tx) => {
      await tx.user.create({
        data: {
          id: authUserId,
          email,
          name: parsed.data.name,
          role,
        },
      });

      if (role === "SELLER") {
        const slug = await generateUniqueStoreSlug(tx, storeName);
        await tx.store.create({
          data: {
            ownerId: authUserId,
            name: storeName,
            slug,
            city: storeCity,
            description: storeDescription,
            isActive: true,
          },
        });
      }
    });

    if (supabaseUrl && serviceRoleKey) {
      const { error: signInError } = await supabase.auth.signInWithPassword({
        email,
        password: parsed.data.password,
      });
      needsEmailConfirmation = Boolean(signInError);
    }

    revalidatePath("/", "layout");
    revalidatePath("/stores");
    return NextResponse.json(ok({ needsEmailConfirmation, role }));
  } catch (err) {
    if (
      err instanceof Prisma.PrismaClientKnownRequestError &&
      err.code === "P2002"
    ) {
      return NextResponse.json(fail("Email sudah terdaftar. Silakan login."), {
        status: 409,
      });
    }
    console.error("[POST /api/auth/register]", err);
    return NextResponse.json(
      fail("Gagal mendaftar. Silakan coba beberapa saat lagi."),
      { status: 500 },
    );
  }
}
