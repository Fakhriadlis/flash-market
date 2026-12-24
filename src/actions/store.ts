"use server";

import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { AuthError, requireSeller, type AuthenticatedUserStore } from "@/lib/auth";
import {
  fail,
  formatZodError,
  ok,
  type ActionResult,
} from "@/lib/action-result";
import { updateStoreSchema, type UpdateStoreInput } from "@/lib/validations";

export async function getMyStoreAction(): Promise<
  ActionResult<AuthenticatedUserStore>
> {
  try {
    const user = await requireSeller();
    return ok(user.store);
  } catch (err) {
    if (err instanceof AuthError) return fail(err.message);
    console.error("[getMyStoreAction]", err);
    return fail("Gagal memuat profil toko.");
  }
}

export async function updateMyStoreAction(
  input: UpdateStoreInput,
): Promise<ActionResult<AuthenticatedUserStore>> {
  const parsed = updateStoreSchema.safeParse(input);
  if (!parsed.success) {
    return formatZodError(parsed.error);
  }

  try {
    const user = await requireSeller();
    const updated = await db.store.update({
      where: { id: user.store.id },
      data: {
        name: parsed.data.name,
        city: parsed.data.city && parsed.data.city.length > 0 ? parsed.data.city : null,
        description:
          parsed.data.description && parsed.data.description.length > 0
            ? parsed.data.description
            : null,
        logoUrl:
          parsed.data.logoUrl && parsed.data.logoUrl.length > 0
            ? parsed.data.logoUrl
            : null,
      },
      select: {
        id: true,
        name: true,
        slug: true,
        description: true,
        logoUrl: true,
        city: true,
        isActive: true,
      },
    });

    revalidatePath("/");
    revalidatePath("/stores");
    revalidatePath(`/stores/${updated.slug}`);
    revalidatePath("/seller/dashboard");
    revalidatePath("/seller/settings");
    return ok(updated);
  } catch (err) {
    if (err instanceof AuthError) return fail(err.message);
    console.error("[updateMyStoreAction]", err);
    return fail("Gagal memperbarui profil toko.");
  }
}
