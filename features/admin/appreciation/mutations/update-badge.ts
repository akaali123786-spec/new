"use server";

import { db } from "@/lib/db";
import { isAdmin } from "@/features/auth/queries/is-admin";
import { getAuthOrRedirect } from "@/features/auth/queries/get-auth-or-redirect";

interface UpdateBadgeParams {
  id: string;
  name?: string;
  description?: string;
  imageUrl?: string | null;
  isActive?: boolean;
}

export async function updateBadge({
  id,
  name,
  description,
  imageUrl,
  isActive,
}: UpdateBadgeParams) {
  await isAdmin();
  await getAuthOrRedirect();

  // Validate inputs
  if (!id) {
    throw new Error("Badge ID is required");
  }

  // Check if badge exists
  const existing = await db.badge.findUnique({
    where: { id },
  });

  if (!existing) {
    throw new Error("Badge not found");
  }

  // If name is being updated, check for duplicates
  if (name && name.trim() !== existing.name) {
    const duplicate = await db.badge.findFirst({
      where: {
        id: { not: id },
        name: {
          equals: name.trim(),
          mode: "insensitive",
        },
      },
    });

    if (duplicate) {
      throw new Error(`A badge with the name "${name}" already exists`);
    }
  }

  const badge = await db.badge.update({
    where: { id },
    data: {
      ...(name !== undefined && { name: name.trim() }),
      ...(description !== undefined && {
        description: description?.trim() || null,
      }),
      ...(imageUrl !== undefined && { imageUrl }),
      ...(isActive !== undefined && { isActive }),
    },
  });

  return badge;
}
