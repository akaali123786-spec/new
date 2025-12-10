"use server";

import { db } from "@/lib/db";
import { PaymentTransactionStatus } from "@prisma/client";
import { isAdmin } from "@/features/auth/queries/is-admin";
import { logSuccess } from "@/lib/audit/log-audit-event";
import { getAuthOrRedirect } from "@/features/auth/queries/get-auth-or-redirect";

interface CancelPaymentParams {
  paymentTransactionId: string;
  reason: string;
}

export async function cancelPayment({
  paymentTransactionId,
  reason,
}: CancelPaymentParams) {
  // Check admin access
  await isAdmin();
  const auth = await getAuthOrRedirect();

  // Validate inputs
  if (!paymentTransactionId) {
    throw new Error("Payment ID is required");
  }

  if (!reason.trim()) {
    throw new Error("Cancellation reason is required");
  }

  const result = await db.$transaction(async (tx) => {
    // Get the original payment transaction
    const originalPayment = await tx.paymentTransaction.findUnique({
      where: { id: paymentTransactionId },
      include: {
        student: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            totalBalanceAmount: true,
          },
        },
      },
    });

    if (!originalPayment) {
      throw new Error("Payment not found");
    }

    if (originalPayment.status === PaymentTransactionStatus.Cancelled) {
      throw new Error("This payment has already been cancelled");
    }

    if (originalPayment.status !== PaymentTransactionStatus.Paid) {
      throw new Error("Only paid transactions can be cancelled");
    }

    const paymentAmount = Number(originalPayment.amount);
    const studentName = `${originalPayment.student.firstName} ${originalPayment.student.lastName}`;
    const currentBalance = Number(originalPayment.student.totalBalanceAmount);

    // Add the payment amount back to balance
    const newBalance = currentBalance + paymentAmount;

    // Update student's balance
    await tx.student.update({
      where: { id: originalPayment.studentId },
      data: {
        totalBalanceAmount: newBalance,
      },
    });

    // Update the payment transaction to cancelled
    const updatedPayment = await tx.paymentTransaction.update({
      where: { id: paymentTransactionId },
      data: {
        status: PaymentTransactionStatus.Cancelled,
        cancelledAt: new Date(),
        cancelReason: reason,
        cancelledById: auth.user.id,
      },
    });

    return {
      updatedPayment,
      studentId: originalPayment.studentId,
      studentName,
      paymentAmount,
      reason,
      balanceBefore: currentBalance,
      balanceAfter: newBalance,
      method: originalPayment.method,
    };
  });

  try {
    await logSuccess("UPDATE", "PaymentCancellation", {
      userId: auth.user.id,
      userEmail: auth.user.email,
      details: `Cancelled payment of ₹${result.paymentAmount.toLocaleString('en-IN')} for "${result.studentName}" - Reason: ${reason} - Balance restored from ₹${result.balanceBefore.toLocaleString('en-IN')} to ₹${result.balanceAfter.toLocaleString('en-IN')}`,
      metadata: {
        paymentTransactionId,
        studentId: result.studentId,
        studentName: result.studentName,
        paymentAmount: result.paymentAmount,
        reason,
        balanceBefore: result.balanceBefore,
        balanceAfter: result.balanceAfter,
      },
    });
  } catch (logError) {
    console.error("Failed to log payment cancellation:", logError);
  }

  return {
    success: true,
    paymentTransactionId,
    studentName: result.studentName,
    amountRestored: result.paymentAmount,
    newBalance: result.balanceAfter,
  };
}
