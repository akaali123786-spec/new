"use server";

import { db } from "@/lib/db";
import { PaymentTransactionStatus } from "@prisma/client";
import { isAdmin } from "@/features/auth/queries/is-admin";
import { getActiveAcademicYear } from "@/features/admin/academic-year/queries/get-active-academic-year";
import { logSuccess } from "@/lib/audit/log-audit-event";
import { getAuthOrRedirect } from "@/features/auth/queries/get-auth-or-redirect";

interface CreateCreditParams {
  studentId: string;
  amount: number;
  reason: string;
  date?: string; // ISO date string, defaults to today
}

/**
 * Creates a credit adjustment for a student.
 * Credits REDUCE the student's outstanding balance (e.g., refund, route change credit, overpayment)
 * 
 * For adding charges, use the proper fee/invoice creation flow instead.
 */
export async function createAdjustment({
  studentId,
  amount,
  reason,
  date,
}: CreateCreditParams) {
  // Check admin access
  await isAdmin();
  const auth = await getAuthOrRedirect();
  const academicYear = await getActiveAcademicYear();

  // Validate inputs
  if (!studentId) {
    throw new Error("Student ID is required");
  }

  if (amount <= 0) {
    throw new Error("Amount must be greater than 0");
  }

  if (!reason?.trim()) {
    throw new Error("Reason is required for credit adjustments");
  }

  const result = await db.$transaction(async (tx) => {
    // Get student info with current balance
    const student = await tx.student.findUnique({
      where: { id: studentId },
      select: {
        id: true,
        firstName: true,
        lastName: true,
        primaryEmail: true,
        totalBalanceAmount: true,
        fatherName: true,
        motherName: true,
      },
    });

    if (!student) {
      throw new Error("Student not found");
    }

    const studentName = `${student.firstName} ${student.lastName}`;
    const currentBalance = Number(student.totalBalanceAmount);

    // Credit reduces what student owes
    const newBalance = currentBalance - amount;

    // Update student's total balance
    await tx.student.update({
      where: { id: studentId },
      data: {
        totalBalanceAmount: newBalance,
      },
    });

    // Create PaymentTransaction record
    const adjustmentTransaction = await tx.paymentTransaction.create({
      data: {
        studentId,
        academicYearId: academicYear.id,
        amount: amount,
        status: PaymentTransactionStatus.Paid,
        method: "Credit Adjustment",
        methodDetails: "Balance Credit",
        remarks: reason,
        transactionDate: date ? new Date(date) : new Date(),
        balanceBefore: currentBalance,
        balanceAfter: newBalance,
        createdById: auth.user.id,
      },
    });

    return {
      adjustmentTransaction,
      student,
      studentName,
      amount,
      reason,
      balanceBefore: currentBalance,
      balanceAfter: newBalance,
    };
  });

  // Log the adjustment
  try {
    await logSuccess("CREATE", "Credit Adjustment", {
      userId: auth.user.id,
      userEmail: auth.user.email,
      details: `Created credit adjustment of ₹${amount.toLocaleString('en-IN')} for "${result.studentName}" - Reason: ${reason} - Balance: ₹${result.balanceBefore.toLocaleString('en-IN')} → ₹${result.balanceAfter.toLocaleString('en-IN')}`,
      metadata: {
        adjustmentTransactionId: result.adjustmentTransaction.id,
        studentId,
        studentName: result.studentName,
        amount,
        reason,
        balanceBefore: result.balanceBefore,
        balanceAfter: result.balanceAfter,
      },
    });
  } catch (logError) {
    console.error("Failed to log credit adjustment:", logError);
  }

  return {
    success: true,
    adjustmentTransactionId: result.adjustmentTransaction.id,
    studentId,
    studentName: result.studentName,
    amount,
    newBalance: result.balanceAfter,
  };
}

