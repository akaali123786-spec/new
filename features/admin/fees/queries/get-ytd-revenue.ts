"use server";

import { db } from "@/lib/db";
import { getAuthOrRedirect } from "@/features/auth/queries/get-auth-or-redirect";

/**
 * Get Year-To-Date (YTD) revenue
 * Calculates total revenue from January 1st of the current year to today
 */
export async function getYTDRevenue() {
  await getAuthOrRedirect();

  // Get the start of the current year (January 1st)
  const now = new Date();
  const startOfYear = new Date(now.getFullYear(), 0, 1); // January 1st of current year
  console.log("Start of year", startOfYear);

  const result = await db.paymentTransaction.aggregate({
    where: {
      transactionDate: {
        gte: startOfYear,
        lte: now,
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



