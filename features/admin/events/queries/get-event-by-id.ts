"use server";

import { prisma } from "@/lib/db";
import { getAuthOrRedirect } from "@/features/auth/queries/get-auth-or-redirect";

export async function getEventById(eventId: string) {
  await getAuthOrRedirect();
  const event = await prisma.events.findUnique({
    where: { id: eventId },
  });

  return event;
}

