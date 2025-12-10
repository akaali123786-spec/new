"use server";

import { db } from "@/lib/db";
import { isAdmin } from "@/features/auth/queries/is-admin";
import { getAuthOrRedirect } from "@/features/auth/queries/get-auth-or-redirect";

interface DeleteBadgeParams {
  id: string;
}

export async function deleteBadge({ id }: DeleteBadgeParams) {
  await isAdmin();
  await getAuthOrRedirect();

  // Validate inputs
  if (!id) {
    throw new Error("Badge ID is required");
  }

  // Check if badge exists
  const existing = await db.badge.findUnique({
    where: { id },
    include: {
      _count: {
        select: {
          studentBadges: true,
        },
      },
    },
  });

  if (!existing) {
    throw new Error("Badge not found");
  }

  // Check if badge has been awarded to any students
  if (existing._count.studentBadges > 0) {
    throw new Error(
      `Cannot delete badge "${existing.name}" because it has been awarded to ${existing._count.studentBadges} student(s). Consider deactivating it instead.`
    );
  }

  await db.badge.delete({
    where: { id },
  });

  return { success: true, deletedBadge: existing.name };
}
