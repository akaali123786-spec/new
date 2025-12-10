"use server";

import { prisma } from "@/lib/db";
import { getAuthOrRedirect } from "@/features/auth/queries/get-auth-or-redirect";

export async function getAllEvents() {
  await getAuthOrRedirect();
  const events = await prisma.events.findMany({
    orderBy: {
      startDate: "desc",
    },
  });

  return events;
}

