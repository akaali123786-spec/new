"use server";

import { db } from "@/lib/db";
import { getAuthOrRedirect } from "@/features/auth/queries/get-auth-or-redirect";
import { getActiveAcademicYear } from "@/features/admin/academic-year/queries/get-active-academic-year";

export interface RecentPayment {
  transactionId: string;
  studentId: string;
  studentName: string;
  grade: string;
  section: string | null;
  amount: number;
  paymentMethod: string;
  transactionDate: Date;
  feeCategory: string;
}

export async function getRecentPayments(limit: number = 5): Promise<RecentPayment[]> {
  await getAuthOrRedirect();
  const academicYear = await getActiveAcademicYear();

  if (!academicYear) {
    return [];
  }

  const transactions = await db.paymentTransaction.findMany({
    where: {
      status: "Paid",
      fee: {
        academicYearId: academicYear.id,
      },
    },
    include: {
      fee: {
        include: {
          student: {
            include: {
              grade: { select: { name: true } },
              gradeSection: { select: { section: true } },
            },
          },
        },
      },
    },
    orderBy: {
      transactionDate: "desc",
    },
    take: limit,
  });

  return transactions.map((t) => ({
    transactionId: t.id,
    studentId: t.fee.student.id,
    studentName: `${t.fee.student.firstName} ${t.fee.student.lastName}`,
    grade: t.fee.student.grade?.name || "N/A",
    section: t.fee.student.gradeSection?.section || null,
    amount: Number(t.amount),
    paymentMethod: t.method,
    transactionDate: t.transactionDate,
    feeCategory: t.fee.category,
  }));
}
