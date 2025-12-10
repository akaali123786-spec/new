"use server";

import { db } from "@/lib/db";
import { getAuthOrRedirect } from "@/features/auth/queries/get-auth-or-redirect";
import { getActiveAcademicYear } from "@/features/admin/academic-year/queries/get-active-academic-year";

export interface MonthlyRevenueReportItem {
  month: string;
  monthNumber: number;
  year: number;
  totalCollected: number;
  totalDue: number;
  collectionPercentage: number;
  previousMonthCollected: number | null;
  growthPercentage: number | null;
}

export async function getMonthlyRevenueReport(
  academicYearId?: string,
  fromDate?: Date,
  toDate?: Date
) {
  await getAuthOrRedirect();
  const academicYear = academicYearId
    ? await db.academicYear.findUnique({ where: { id: academicYearId } })
    : await getActiveAcademicYear();

  if (!academicYear) {
    throw new Error("Academic year not found");
  }

  const startDate = fromDate || academicYear.startDate;
  const endDate = toDate || new Date();

  // Get all fees for the academic year
  const fees = await db.fee.findMany({
    where: {
      academicYearId: academicYear.id,
    },
    include: {
      paymentTransactions: {
        where: {
          status: "Paid",
          transactionDate: {
            gte: startDate,
            lte: endDate,
          },
        },
      },
    },
  });

  // Group by month
  const monthMap = new Map<string, MonthlyRevenueReportItem>();
  const monthNames = [
    "January",
    "February",
    "March",
    "April",
    "May",
    "June",
    "July",
    "August",
    "September",
    "October",
    "November",
    "December",
  ];

  // Initialize months in range
  const currentDate = new Date(startDate);
  while (currentDate <= endDate) {
    const monthKey = `${currentDate.getFullYear()}-${currentDate.getMonth()}`;
    if (!monthMap.has(monthKey)) {
      monthMap.set(monthKey, {
        month: monthNames[currentDate.getMonth()],
        monthNumber: currentDate.getMonth(),
        year: currentDate.getFullYear(),
        totalCollected: 0,
        totalDue: 0,
        collectionPercentage: 0,
        previousMonthCollected: null,
        growthPercentage: null,
      });
    }
    currentDate.setMonth(currentDate.getMonth() + 1);
  }

  // Calculate totals per month
  fees.forEach((fee) => {
    const feeAmount = Number(fee.amount);
    const feeDate = new Date(fee.dueDate);
    const monthKey = `${feeDate.getFullYear()}-${feeDate.getMonth()}`;

    if (monthMap.has(monthKey)) {
      const monthData = monthMap.get(monthKey)!;
      monthData.totalDue += feeAmount;
    }

    fee.paymentTransactions.forEach((transaction) => {
      const transDate = new Date(transaction.transactionDate);
      const transMonthKey = `${transDate.getFullYear()}-${transDate.getMonth()}`;

      if (monthMap.has(transMonthKey)) {
        const monthData = monthMap.get(transMonthKey)!;
        monthData.totalCollected += Number(transaction.amount);
      }
    });
  });

  // Calculate percentages and growth
  const sortedMonths = Array.from(monthMap.values()).sort(
    (a, b) => a.year - b.year || a.monthNumber - b.monthNumber
  );

  sortedMonths.forEach((month, index) => {
    month.collectionPercentage =
      month.totalDue > 0 ? (month.totalCollected / month.totalDue) * 100 : 0;

    if (index > 0) {
      const previousMonth = sortedMonths[index - 1];
      month.previousMonthCollected = previousMonth.totalCollected;
      month.growthPercentage =
        previousMonth.totalCollected > 0
          ? ((month.totalCollected - previousMonth.totalCollected) /
              previousMonth.totalCollected) *
            100
          : null;
    }
  });

  return sortedMonths;
}

