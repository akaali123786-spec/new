"use server";

import { db } from "@/lib/db";
import { getAuthOrRedirect } from "@/features/auth/queries/get-auth-or-redirect";
import { getActiveAcademicYear } from "@/features/admin/academic-year/queries/get-active-academic-year";

export interface ReceiptInvoiceReportItem {
  receiptNumber: string;
  transactionId: string;
  date: string;
  studentId: string;
  studentName: string;
  grade: string;
  section: string | null;
  amount: number;
  paymentMethod: string;
  feeCategory: string;
  feeId: string;
}

export async function getReceiptInvoiceReport(
  receiptNumber?: string,
  studentId?: string,
  fromDate?: Date,
  toDate?: Date,
  academicYearId?: string
) {
  await getAuthOrRedirect();
  const academicYear = academicYearId
    ? await db.academicYear.findUnique({ where: { id: academicYearId } })
    : await getActiveAcademicYear();

  if (!academicYear) {
    throw new Error("Academic year not found");
  }

  const where: any = {
    status: "Paid",
    fee: {
      academicYearId: academicYear.id,
    },
    ...(fromDate || toDate
      ? {
          transactionDate: {
            ...(fromDate && { gte: fromDate }),
            ...(toDate && { lte: toDate }),
          },
        }
      : {}),
  };

  if (studentId) {
    where.fee = {
      ...where.fee,
      studentId,
    };
  }

  const transactions = await db.paymentTransaction.findMany({
    where,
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
  });

  return transactions.map((t, index) => ({
    receiptNumber: receiptNumber || `RCP-${t.id.slice(-8).toUpperCase()}`,
    transactionId: t.id,
    date: t.transactionDate.toISOString().split("T")[0],
    studentId: t.fee.student.id,
    studentName: `${t.fee.student.firstName} ${t.fee.student.lastName}`,
    grade: t.fee.student.grade?.name || "N/A",
    section: t.fee.student.gradeSection?.section || null,
    amount: Number(t.amount),
    paymentMethod: t.method,
    feeCategory: t.fee.category,
    feeId: t.fee.id,
  }));
}

