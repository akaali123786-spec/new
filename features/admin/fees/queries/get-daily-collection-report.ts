"use server";

import { db } from "@/lib/db";
import { getAuthOrRedirect } from "@/features/auth/queries/get-auth-or-redirect";
import { getActiveAcademicYear } from "@/features/admin/academic-year/queries/get-active-academic-year";

export interface DailyCollectionReportItem {
  date: string;
  studentId: string;
  studentName: string;
  grade: string;
  section: string | null;
  amount: number;
  paymentMethod: string;
  transactionId: string;
  feeCategory: string;
}

export async function getDailyCollectionReport(
  fromDate?: Date,
  toDate?: Date,
  paymentMethod?: string,
  gradeId?: string,
  sectionId?: string
) {
  await getAuthOrRedirect();
  const academicYear = await getActiveAcademicYear();

  const where: any = {
    status: "Paid",
    transactionDate: {
      gte: fromDate || new Date(new Date().setHours(0, 0, 0, 0)),
      lte: toDate || new Date(new Date().setHours(23, 59, 59, 999)),
    },
    fee: {
      academicYearId: academicYear.id,
    },
  };

  if (paymentMethod) {
    where.method = paymentMethod;
  }

  if (gradeId || sectionId) {
    where.fee = {
      ...where.fee,
      student: {
        ...(gradeId && { gradeId }),
        ...(sectionId && { gradeSectionId: sectionId }),
      },
    };
  }

  const transactions = await db.paymentTransaction.findMany({
    where,
    include: {
      fee: {
        include: {
          student: {
            include: {
              grade: {
                select: { name: true },
              },
              gradeSection: {
                select: { section: true },
              },
            },
          },
        },
      },
    },
    orderBy: {
      transactionDate: "desc",
    },
  });

  return transactions.map((t) => ({
    date: t.transactionDate.toISOString().split("T")[0],
    studentId: t.fee.student.id,
    studentName: `${t.fee.student.firstName} ${t.fee.student.lastName}`,
    grade: t.fee.student.grade?.name || "N/A",
    section: t.fee.student.gradeSection?.section || null,
    amount: Number(t.amount),
    paymentMethod: t.method,
    transactionId: t.id,
    feeCategory: t.fee.category,
  }));
}

