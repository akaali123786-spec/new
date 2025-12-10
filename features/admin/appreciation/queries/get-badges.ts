"use server";

import { db } from "@/lib/db";
import { getAuthOrRedirect } from "@/features/auth/queries/get-auth-or-redirect";

interface GetBadgesParams {
  includeInactive?: boolean;
}

export async function getBadges({ includeInactive = false }: GetBadgesParams = {}) {
  await getAuthOrRedirect();

  const badges = await db.badge.findMany({
    where: includeInactive ? {} : { isActive: true },
    include: {
      _count: {
        select: {
          studentBadges: true,
        },
      },
    },
    orderBy: {
      name: "asc",
    },
  });

  return badges.map((badge) => ({
    id: badge.id,
    name: badge.name,
    description: badge.description,
    imageUrl: badge.imageUrl,
    isActive: badge.isActive,
    timesAwarded: badge._count.studentBadges,
    createdAt: badge.createdAt,
    updatedAt: badge.updatedAt,
  }));
}
