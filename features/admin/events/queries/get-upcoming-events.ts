"use server";

import { prisma } from "@/lib/db";
import { getAuthOrRedirect } from "@/features/auth/queries/get-auth-or-redirect";

export async function getUpcomingEvents(limit?: number) {
  await getAuthOrRedirect();
  
  const today = new Date();
  today.setHours(0, 0, 0, 0); // Start of today
  
  const events = await prisma.events.findMany({
    where: {
      startDate: {
        gte: today,
      },
    },
    orderBy: {
      startDate: "asc", // Order by earliest first
    },
    take: limit,
  });

  return events;
}

