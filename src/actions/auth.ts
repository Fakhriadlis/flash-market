"use server";

import { Prisma } from "@prisma/client";
import { createClient } from "@supabase/supabase-js";
import crypto from "node:crypto";
import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { createServerSupabaseClient } from "@/lib/supabase-server";
import {
  fail,
  formatZodError,
  ok,
  type ActionResult,
} from "@/lib/action-result";
import {
  loginSchema,
  registerSchema,
  type LoginInput,
  type RegisterInput,
} from "@/lib/validations";
import type { AuthenticatedUser } from "@/lib/auth";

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

export async function loginAction(
  input: LoginInput,
): Promise<ActionResult<AuthenticatedUser>> {
  const parsed = loginSchema.safeParse(input);
  if (!parsed.success) {
    return formatZodError(parsed.error);
  }

  try {
    const supabase = await createServerSupabaseClient();
    const { data, error } = await supabase.auth.signInWithPassword({
      email: parsed.data.email,
      password: parsed.data.password,
    });

    if (error || !data.user || !data.user.email) {
      return fail("Email atau password salah.");
    }

    const fallbackName =
      typeof data.user.user_metadata?.name === "string" &&
      data.user.user_metadata.name.trim().length > 0
        ? data.user.user_metadata.name.trim()
        : data.user.email.split("@")[0];

    const profile = await db.user.upsert({
      where: { id: data.user.id },
      update: {},
      create: {
        id: data.user.id,
        email: data.user.email.toLowerCase(),
        name: fallbackName,
        role: "CLIENT",
      },
      select: {
        id: true,
        email: true,
        name: true,
        role: true,
        avatarUrl: true,
        store: {
          select: {
            id: true,
            name: true,
            slug: true,
            description: true,
            logoUrl: true,
            city: true,
            isActive: true,
          },
        },
      },
    });

    revalidatePath("/", "layout");
    return ok(profile);
  } catch (err) {
    console.error("[loginAction]", err);
    return fail("Gagal masuk. Periksa koneksi database dan Supabase Anda.");
  }
}

export async function registerAction(
  input: RegisterInput,
): Promise<
  ActionResult<{ needsEmailConfirmation: boolean; role: "CLIENT" | "SELLER" }>
> {
  const parsed = registerSchema.safeParse(input);
  if (!parsed.success) {
    return formatZodError(parsed.error);
  }

  const email = parsed.data.email.toLowerCase();
  const role: "CLIENT" | "SELLER" = parsed.data.accountType;
  const storeName = parsed.data.storeName?.trim() || "";
  const storeCity = parsed.data.storeCity?.trim() || null;
  const storeDescription = parsed.data.storeDescription?.trim() || null;

  try {

    const existingUser = await db.user.findUnique({
      where: { email },
      select: { id: true },
    });
    if (existingUser) {
      return fail("Email sudah terdaftar. Silakan login.");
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
          return fail("Email sudah terdaftar. Silakan login.");
        }
        return fail(createError.message);
      }

      if (!created.user) {
        return fail("Pendaftaran gagal. Silakan coba lagi.");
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
          return fail("Email sudah terdaftar. Silakan login.");
        }
        if (msg.includes("rate limit")) {
          return fail(
            "Batas kirim email Supabase tercapai. Matikan 'Confirm email' di Supabase Dashboard (Authentication → Providers → Email) atau tambahkan SUPABASE_SERVICE_ROLE_KEY di .env.",
          );
        }
        return fail(error.message);
      }

      if (!data.user || !data.user.email) {
        return fail("Pendaftaran gagal. Silakan coba lagi.");
      }

      if (
        Array.isArray(data.user.identities) &&
        data.user.identities.length === 0
      ) {
        return fail("Email sudah terdaftar. Silakan login.");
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
    return ok({ needsEmailConfirmation, role });
  } catch (err) {
    if (
      err instanceof Prisma.PrismaClientKnownRequestError &&
      err.code === "P2002"
    ) {
      return fail("Email sudah terdaftar. Silakan login.");
    }
    console.error("[registerAction]", err);
    return fail("Gagal mendaftar. Silakan coba beberapa saat lagi.");
  }
}

export async function logoutAction(): Promise<ActionResult> {
  try {
    const supabase = await createServerSupabaseClient();
    await supabase.auth.signOut();
    revalidatePath("/", "layout");
    return ok(undefined);
  } catch (err) {
    console.error("[logoutAction]", err);
    return fail("Gagal keluar dari akun.");
  }
}
