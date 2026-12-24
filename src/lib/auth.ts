import { cache } from "react";
import { cookies } from "next/headers";
import type { Role } from "@prisma/client";
import { db } from "@/lib/db";
import { createServerSupabaseClient } from "@/lib/supabase-server";

export interface AuthenticatedUserStore {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  logoUrl: string | null;
  city: string | null;
  isActive: boolean;
}

export interface AuthenticatedUser {
  id: string;
  email: string;
  name: string;
  role: Role;
  avatarUrl: string | null;
  store: AuthenticatedUserStore | null;
}

export class AuthError extends Error {
  readonly code: "UNAUTHORIZED" | "FORBIDDEN";

  constructor(code: "UNAUTHORIZED" | "FORBIDDEN", message: string) {
    super(message);
    this.name = "AuthError";
    this.code = code;
  }
}

export const getCurrentUser = cache(
  async (): Promise<AuthenticatedUser | null> => {
    try {
      const cookieStore = await cookies();
      const hasAuthCookie = cookieStore
        .getAll()
        .some((cookie) => cookie.name.startsWith("sb-"));

      if (!hasAuthCookie) {
        return null;
      }

      const supabase = await createServerSupabaseClient();
      const {
        data: { user: authUser },
        error,
      } = await supabase.auth.getUser();

      if (error || !authUser || !authUser.email) {
        return null;
      }

      const profile = await db.user.findUnique({
        where: { id: authUser.id },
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

      if (profile) {
        return profile;
      }

      const fallbackName =
        typeof authUser.user_metadata?.name === "string" &&
        authUser.user_metadata.name.trim().length > 0
          ? authUser.user_metadata.name.trim()
          : authUser.email.split("@")[0];

      return await db.user.upsert({
        where: { id: authUser.id },
        update: {},
        create: {
          id: authUser.id,
          email: authUser.email.toLowerCase(),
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
    } catch {
      return null;
    }
  },
);

export async function requireAuth(): Promise<AuthenticatedUser> {
  const user = await getCurrentUser();
  if (!user) {
    throw new AuthError(
      "UNAUTHORIZED",
      "Silakan login terlebih dahulu untuk melanjutkan.",
    );
  }
  return user;
}

export async function requireClient(): Promise<AuthenticatedUser> {
  const user = await requireAuth();
  if (user.role !== "CLIENT") {
    throw new AuthError(
      "FORBIDDEN",
      "Akun Admin / Admin Toko tidak dapat melakukan pembelian atau checkout. Gunakan akun Pembeli untuk berbelanja.",
    );
  }
  return user;
}

export async function requireSeller(): Promise<
  AuthenticatedUser & { store: AuthenticatedUserStore }
> {
  const user = await requireAuth();
  if (user.role !== "SELLER") {
    throw new AuthError(
      "FORBIDDEN",
      "Akses ditolak. Hanya Admin Toko yang dapat mengakses halaman ini.",
    );
  }
  if (!user.store) {
    throw new AuthError(
      "FORBIDDEN",
      "Profil toko Anda belum ditemukan. Hubungi Admin atau periksa pengaturan toko.",
    );
  }
  return { ...user, store: user.store };
}

export async function requireSellerOrAdmin(): Promise<AuthenticatedUser> {
  const user = await requireAuth();
  if (user.role !== "ADMIN" && user.role !== "SELLER") {
    throw new AuthError(
      "FORBIDDEN",
      "Akses ditolak. Hanya Admin Toko atau Admin Marketplace yang dapat melakukan tindakan ini.",
    );
  }
  if (user.role === "SELLER" && !user.store) {
    throw new AuthError(
      "FORBIDDEN",
      "Profil toko Anda belum ditemukan.",
    );
  }
  return user;
}

export async function requireAdmin(): Promise<AuthenticatedUser> {
  const user = await requireAuth();
  if (user.role !== "ADMIN") {
    throw new AuthError(
      "FORBIDDEN",
      "Akses ditolak. Hanya Admin yang dapat melakukan tindakan ini.",
    );
  }
  return user;
}
