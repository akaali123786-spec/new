"use server";

import { db } from "@/lib/db";
import { getAuthOrRedirect } from "@/features/auth/queries/get-auth-or-redirect";
import { getActiveAcademicYear } from "@/features/admin/academic-year/queries/get-active-academic-year";

export async function getStudentFinanceHistory(studentId: string) {
  await getAuthOrRedirect();
  const academicYear = await getActiveAcademicYear();
  
  const fees = await db.fee.findMany({
    where: {
      studentId,
      academicYearId: academicYear.id,
    },
    include: {
      paymentTransactions: {
        orderBy: {
          transactionDate: "desc",
        },
      },
    },
    orderBy: {
      dueDate: "asc",
    },
  });

  const totalDue = fees.reduce((sum, fee) => sum + Number(fee.amount), 0);
  const totalPaid = fees.reduce((sum, fee) => sum + Number(fee.paidAmount), 0);
  const totalBalance = totalDue - totalPaid;

  const allTransactions = fees.flatMap((fee) =>
    fee.paymentTransactions.map((tx) => ({
      id: tx.id,
      date: tx.transactionDate.toISOString().split("T")[0],
      description: fee.category.replace(/_/g, " "),
      amount: Number(tx.amount),
      status: tx.status,
      method: tx.method,
      feeId: fee.id,
      feeCategory: fee.category,
    }))
  );

  allTransactions.sort(
    (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()
  );

  return {
    summary: {
      totalDue,
      totalPaid,
      totalBalance,
    },
    fees: fees.map((fee) => ({
      id: fee.id,
      category: fee.category,
      amount: Number(fee.amount),
      paidAmount: Number(fee.paidAmount),
      balance: Number(fee.amount) - Number(fee.paidAmount),
      dueDate: fee.dueDate.toISOString().split("T")[0],
      status: fee.status,
    })),
    transactions: allTransactions,
  };
}

