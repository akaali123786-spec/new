"use server";

import { db } from "@/lib/db";
import { getAuthOrRedirect } from "@/features/auth/queries/get-auth-or-redirect";

/**
 * Get monthly revenue data for Year-To-Date (YTD)
 * Returns revenue grouped by month from January 1st of the current year to today
 */
export async function getMonthlyRevenueYTD() {
  await getAuthOrRedirect();

  // Get the start of the current year (January 1st)
  const now = new Date();
  const startOfYear = new Date(now.getFullYear(), 0, 1); // January 1st of current year

  // Get all paid transactions for the year
  const transactions = await db.paymentTransaction.findMany({
    where: {
      transactionDate: {
        gte: startOfYear,
        lte: now,
      },
      status: "Paid",
    },
    select: {
      amount: true,
      transactionDate: true,
    },
  });

  // Group by month and sum amounts
  const monthlyData: Record<number, number> = {};
  
  // Initialize all months from January to current month with 0
  const currentMonth = now.getMonth();
  for (let month = 0; month <= currentMonth; month++) {
    monthlyData[month] = 0;
  }

  // Aggregate transactions by month
  transactions.forEach((transaction) => {
    // Ensure transactionDate is a Date object
    const transactionDate = transaction.transactionDate instanceof Date 
      ? transaction.transactionDate 
      : new Date(transaction.transactionDate);
    const month = transactionDate.getMonth();
    const amount = Number(transaction.amount);
    monthlyData[month] = (monthlyData[month] || 0) + amount;
  });

  // Convert to array format with month names
  const monthNames = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  
  const result = Object.entries(monthlyData)
    .map(([month, collected]) => ({
      month: monthNames[parseInt(month)],
      collected: collected,
    }))
    .sort((a, b) => {
      // Sort by month index
      const monthA = monthNames.indexOf(a.month);
      const monthB = monthNames.indexOf(b.month);
      return monthA - monthB;
    });

  return result;
}

