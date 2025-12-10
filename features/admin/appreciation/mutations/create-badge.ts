"use server";

import { db } from "@/lib/db";
import { isAdmin } from "@/features/auth/queries/is-admin";
import { getAuthOrRedirect } from "@/features/auth/queries/get-auth-or-redirect";

interface CreateBadgeParams {
  name: string;
  description?: string;
  imageUrl?: string;
}

export async function createBadge({
  name,
  description,
  imageUrl,
}: CreateBadgeParams) {
  await isAdmin();
  await getAuthOrRedirect();

  // Validate inputs
  if (!name.trim()) {
    throw new Error("Badge name is required");
  }

  // Check if badge with same name already exists
  const existing = await db.badge.findFirst({
    where: {
      name: {
        equals: name.trim(),
        mode: "insensitive",
      },
    },
  });

  if (existing) {
    throw new Error(`A badge with the name "${name}" already exists`);
  }

  const badge = await db.badge.create({
    data: {
      name: name.trim(),
      description: description?.trim() || null,
      imageUrl: imageUrl || null,
      isActive: true,
    },
  });

  return badge;
}
