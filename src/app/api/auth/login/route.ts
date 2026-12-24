import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { createServerSupabaseClient } from "@/lib/supabase-server";
import { fail, formatZodError, ok } from "@/lib/action-result";
import { loginSchema } from "@/lib/validations";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = loginSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(formatZodError(parsed.error), { status: 400 });
    }

    const supabase = await createServerSupabaseClient();
    const { data, error } = await supabase.auth.signInWithPassword({
      email: parsed.data.email,
      password: parsed.data.password,
    });

    if (error || !data.user || !data.user.email) {
      return NextResponse.json(fail("Email atau password salah."), {
        status: 401,
      });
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
    return NextResponse.json(ok(profile));
  } catch (err) {
    console.error("[POST /api/auth/login]", err);
    return NextResponse.json(
      fail("Gagal masuk. Periksa koneksi database dan Supabase Anda."),
      { status: 500 },
    );
  }
}
