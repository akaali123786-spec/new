"use server";

import { db } from "@/lib/db";
import { getAuthOrRedirect } from "@/features/auth/queries/get-auth-or-redirect";

export interface PaymentMethodAnalysisReportItem {
  method: string;
  transactionCount: number;
  totalAmount: number;
  percentage: number;
}

export async function getPaymentMethodAnalysisReport(
  fromDate?: Date,
  toDate?: Date
) {
  await getAuthOrRedirect();

  const where: any = {
    status: "Paid",
    ...(fromDate || toDate
      ? {
          transactionDate: {
            ...(fromDate && { gte: fromDate }),
            ...(toDate && { lte: toDate }),
          },
        }
      : {}),
  };

  const transactions = await db.paymentTransaction.findMany({
    where,
    select: {
      method: true,
      amount: true,
    },
  });

  const methodMap = new Map<string, PaymentMethodAnalysisReportItem>();
  let totalAmount = 0;

  transactions.forEach((transaction) => {
    const method = transaction.method || "Unknown";
    const amount = Number(transaction.amount);
    totalAmount += amount;

    if (!methodMap.has(method)) {
      methodMap.set(method, {
        method,
        transactionCount: 0,
        totalAmount: 0,
        percentage: 0,
      });
    }

    const methodData = methodMap.get(method)!;
    methodData.transactionCount += 1;
    methodData.totalAmount += amount;
  });

  // Calculate percentages
  methodMap.forEach((data) => {
    data.percentage = totalAmount > 0 ? (data.totalAmount / totalAmount) * 100 : 0;
  });

  return Array.from(methodMap.values()).sort(
    (a, b) => b.totalAmount - a.totalAmount
  );
}

