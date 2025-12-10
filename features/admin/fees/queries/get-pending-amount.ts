"use server";

import { db } from "@/lib/db";
import { getAuthOrRedirect } from "@/features/auth/queries/get-auth-or-redirect";

export async function getPendingAmount() {
  await getAuthOrRedirect();
  const totalPending = await db.student.aggregate({
    _sum: {
      totalBalanceAmount: true,
    },
  });
  console.log("totalPending", totalPending);

  // Convert Prisma Decimal to number for serialization
  const amount = totalPending._sum.totalBalanceAmount;
  return amount ? Number(amount) : 0;
}

