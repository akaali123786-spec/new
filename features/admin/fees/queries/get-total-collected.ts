"use server";

import { db } from "@/lib/db";
import { getAuthOrRedirect } from "@/features/auth/queries/get-auth-or-redirect";

export async function getTotalCollected() {
  await getAuthOrRedirect();
  const thirtyDaysAgo = new Date();
  thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

  const result = await db.paymentTransaction.aggregate({
    where: {
      transactionDate: {
        gte: thirtyDaysAgo,
      },
      status: "Paid",
    },
    _sum: {
      amount: true,
    },
  });

  // Convert Prisma Decimal to number for serialization
  const amount = result._sum.amount;
  return amount ? Number(amount) : 0;
}