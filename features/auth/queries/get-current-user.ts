"use server";

import { getAuth } from "./get-auth";
import { prisma } from "@/lib/db";

/**
 * Server action to get the current user with full details
 * This can be called from client components via server actions
 */
export async function getCurrentUser() {
  const auth = await getAuth();
  if (!auth.user) {
    console.log("No user found");
    return null;
  }

  // Fetch full user details from database
  const user = await prisma.user.findUnique({
    where: { id: auth.user.id },
    select: {
      id: true,
      email: true,
      firstName: true,
      lastName: true,
      role: true,
      phoneNumber: true,
    },
  });

  console.log("Actualuser", user);

  return user;
}

