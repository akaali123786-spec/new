"use server";

import { db } from "@/lib/db";
import { getAuthOrRedirect } from "@/features/auth/queries/get-auth-or-redirect";
import { getActiveAcademicYear } from "@/features/admin/academic-year/queries/get-active-academic-year";
import { FeeCategory } from "@prisma/client";

export interface CategoryWiseCollectionReportItem {
  category: string;
  totalDue: number;
  totalCollected: number;
  totalPending: number;
  collectionPercentage: number;
  transactionCount: number;
}

export async function getCategoryWiseCollectionReport(
  fromDate?: Date,
  toDate?: Date,
  academicYearId?: string,
  gradeId?: string
) {
  await getAuthOrRedirect();
  const academicYear = academicYearId
    ? await db.academicYear.findUnique({ where: { id: academicYearId } })
    : await getActiveAcademicYear();

  if (!academicYear) {
    throw new Error("Academic year not found");
  }

  const where: any = {
    academicYearId: academicYear.id,
  };

  if (gradeId) {
    where.student = { gradeId };
  }

  const fees = await db.fee.findMany({
    where,
    include: {
      paymentTransactions: {
        where: {
          status: "Paid",
          ...(fromDate || toDate
            ? {
                transactionDate: {
                  ...(fromDate && { gte: fromDate }),
                  ...(toDate && { lte: toDate }),
                },
              }
            : {}),
        },
      },
    },
  });

  const categoryMap = new Map<string, CategoryWiseCollectionReportItem>();

  // Initialize all categories
  Object.values(FeeCategory).forEach((category) => {
    categoryMap.set(category, {
      category,
      totalDue: 0,
      totalCollected: 0,
      totalPending: 0,
      collectionPercentage: 0,
      transactionCount: 0,
    });
  });

  fees.forEach((fee) => {
    const categoryData = categoryMap.get(fee.category)!;
    const feeAmount = Number(fee.amount);
    const paidAmount = Number(fee.paidAmount);

    categoryData.totalDue += feeAmount;
    categoryData.totalCollected += paidAmount;
    categoryData.totalPending += feeAmount - paidAmount;
    categoryData.transactionCount += fee.paymentTransactions.length;
  });

  // Calculate percentages
  categoryMap.forEach((data) => {
    data.collectionPercentage =
      data.totalDue > 0 ? (data.totalCollected / data.totalDue) * 100 : 0;
  });

  return Array.from(categoryMap.values())
    .filter((item) => item.totalDue > 0)
    .sort((a, b) => b.totalCollected - a.totalCollected);
}

