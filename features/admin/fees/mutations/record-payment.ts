"use server";

import { db } from "@/lib/db";
import { PaymentTransactionStatus, FeeStatus, LogType } from "@prisma/client";
import { ADMIN_USER_ID } from "@/lib/school_constants";
import { isAdmin } from "@/features/auth/queries/is-admin";
import { getActiveAcademicYear } from "@/features/admin/academic-year/queries/get-active-academic-year";
import { logSuccess, logFailure } from "@/lib/audit/log-audit-event";
import { getAuthOrRedirect } from "@/features/auth/queries/get-auth-or-redirect";

interface RecordPaymentParams {
  studentId: string;
  amount: number;
  method: string; // "UPI", "Cash", "Card", etc.
}

export async function recordPayment({
  studentId,
  amount,
  method,
}: RecordPaymentParams) {
  // Check admin access
  await isAdmin();

  // Validate inputs
  if (amount <= 0) {
    throw new Error("Amount must be greater than 0");
  }

  if (!studentId) {
    throw new Error("Student ID is required");
  }

  const academicYear = await getActiveAcademicYear();

  // Use a transaction to ensure data consistency
  const result = await db.$transaction(async (tx) => {
    // 1. Get student with fees that have outstanding balance for current academic year
    const student = await tx.student.findUnique({
      where: { id: studentId },
      include: {
        fees: {
          where: {
            academicYearId: academicYear.id,
          },
          orderBy: {
            dueDate: "asc", // Oldest due date first (FIFO)
          },
        },
      },
    });

    if (!student) {
      throw new Error("Student not found");
    }

    const studentName = `${student.firstName} ${student.lastName}`;

    // 2. Get current student totals
    const currentPaidAmount = Number(student.totalPaidAmount);
    const currentBalance = Number(student.totalBalanceAmount);

    // 3. Validate that student has outstanding balance
    if (currentBalance <= 0) {
      throw new Error("Student has no outstanding balance");
    }

    // 4. Filter fees that have outstanding balance (amount > paidAmount)
    const feesWithBalance = student.fees.filter((fee) => {
      const feeAmount = Number(fee.amount);
      const feePaidAmount = Number(fee.paidAmount);
      return feeAmount > feePaidAmount;
    });

    if (feesWithBalance.length === 0) {
      throw new Error("No fees with outstanding balance found");
    }

    // 5. Validate payment amount doesn't exceed total balance
    if (amount > currentBalance) {
      throw new Error(`Payment amount (${amount}) exceeds outstanding balance (${currentBalance})`);
    }

    // 6. Apply payment to fees (FIFO - First In First Out)
    let remainingAmount = amount;
    const paymentTransactions = [];
    const firstFeeId = feesWithBalance[0]?.id;

    for (const fee of feesWithBalance) {
      if (remainingAmount <= 0) break;

      const feeAmount = Number(fee.amount);
      const feePaidAmount = Number(fee.paidAmount);
      const feeBalance = feeAmount - feePaidAmount;

      // Calculate how much to apply to this fee
      const amountToApply = Math.min(remainingAmount, feeBalance);
      const newPaidAmount = feePaidAmount + amountToApply;
      const isFullyPaid = newPaidAmount >= feeAmount;

      // Update fee
      await tx.fee.update({
        where: { id: fee.id },
        data: {
          paidAmount: newPaidAmount,
          status: isFullyPaid ? FeeStatus.PAID : FeeStatus.PENDING,
        },
      });

      // Create payment transaction
      const transaction = await tx.paymentTransaction.create({
        data: {
          feeId: fee.id,
          amount: amountToApply,
          status: PaymentTransactionStatus.Paid,
          method,
          transactionDate: new Date(),
        },
      });

      paymentTransactions.push(transaction);
      remainingAmount -= amountToApply;
    }

    // 7. Update student's totalPaidAmount and totalBalanceAmount
    const newPaidAmount = currentPaidAmount + amount;
    const newBalance = Math.max(0, currentBalance - amount); // Ensure balance doesn't go negative

    await tx.student.update({
      where: { id: studentId },
      data: {
        totalPaidAmount: newPaidAmount,
        totalBalanceAmount: newBalance,
      },
    });

    // 8. Create activity log for payment
    const invoiceNumber = firstFeeId 
      ? `INV-${firstFeeId.slice(-4).toUpperCase()}`
      : `INV-${studentId.slice(-4).toUpperCase()}`;
    
    await tx.activityLog.create({
      data: {
        type: LogType.FEES,
        action: "Payment Received",
        description: `Invoice #${invoiceNumber} Paid\nReceived from ${studentName} via ${method}`,
        affectedId: studentId,
        creatorUserId: ADMIN_USER_ID,
        metadata: JSON.stringify({
          amount: amount,
          method: method,
          paymentTransactions: paymentTransactions.map(tx => tx.id),
        }),
      },
    });

    // Convert Decimal values to numbers for serialization
    const serializedTransactions = paymentTransactions.map((tx) => ({
      id: tx.id,
      feeId: tx.feeId,
      amount: Number(tx.amount),
      status: tx.status,
      method: tx.method,
      transactionDate: tx.transactionDate.toISOString().split("T")[0],
      createdAt: tx.createdAt.toISOString(),
      updatedAt: tx.updatedAt.toISOString(),
    }));

    return {
      paymentTransactions: serializedTransactions,
      remainingAmount, // If payment exceeds all fees, this will be > 0
    };
  });

  try {
    const auth = await getAuthOrRedirect();
    // Get student name for logging
    const student = await db.student.findUnique({
      where: { id: studentId },
      select: { firstName: true, lastName: true, primaryEmail: true },
    });
    const studentName = student ? `${student.firstName} ${student.lastName}` : studentId;

    await logSuccess("PAYMENT", "Fee", {
      userId: auth.user.id,
      userEmail: auth.user.email,
      details: `Recorded payment of ₹${amount.toLocaleString('en-IN')} via ${method} for student "${studentName}" (${student?.primaryEmail || "N/A"}) - ${result.paymentTransactions.length} transaction(s) processed`,
      metadata: {
        studentId,
        studentName,
        studentEmail: student?.primaryEmail,
        amount,
        method,
        transactionCount: result.paymentTransactions.length,
        transactionIds: result.paymentTransactions.map(tx => tx.id),
      },
    });
  } catch (logError) {
    // Don't fail the payment if logging fails
    console.error("Failed to log payment to audit:", logError);
  }

  return result;
}

