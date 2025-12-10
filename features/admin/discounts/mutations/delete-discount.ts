"use server";

import { db } from "@/lib/db";
import { LogType, PaymentTransactionStatus } from "@prisma/client";
import { isAdmin } from "@/features/auth/queries/is-admin";
import { logSuccess } from "@/lib/audit/log-audit-event";
import { getAuthOrRedirect } from "@/features/auth/queries/get-auth-or-redirect";

interface DeleteDiscountParams {
  discountId: string;
}

export async function deleteDiscount({ discountId }: DeleteDiscountParams) {
  // Check admin access
  await isAdmin();
  const auth = await getAuthOrRedirect();

  const result = await db.$transaction(async (tx) => {
    // Get existing discount for logging
    const existingDiscount = await tx.studentDiscount.findUnique({
      where: { id: discountId },
      include: {
        student: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            primaryEmail: true,
            totalBalanceAmount: true,
          },
        },
      },
    });

    if (!existingDiscount) {
      throw new Error("Discount not found");
    }

    const studentName = `${existingDiscount.student.firstName} ${existingDiscount.student.lastName}`;
    const discountAmount = Number(existingDiscount.amount);
    const discountName = existingDiscount.name;
    const currentBalance = Number(existingDiscount.student.totalBalanceAmount);
    let newBalance = currentBalance;
    let legacyTransactionsReversed = 0;

    // Check for legacy payment transactions created by old discount system
    // and reverse them if found
    const feesWithLegacyDiscounts = await tx.fee.findMany({
      where: {
        studentId: existingDiscount.studentId,
        academicYearId: existingDiscount.academicYearId,
      },
      include: {
        paymentTransactions: {
          where: {
            method: `Discount: ${discountName}`,
            status: PaymentTransactionStatus.Paid,
          },
        },
      },
    });

    let legacyDiscountApplied = 0;
    for (const fee of feesWithLegacyDiscounts) {
      for (const tx_payment of fee.paymentTransactions) {
        if (Number(tx_payment.amount) > 0) {
          legacyDiscountApplied += Number(tx_payment.amount);
          
          // Reverse the paidAmount on the fee
          const newPaidAmount = Math.max(0, Number(fee.paidAmount) - Number(tx_payment.amount));
          const newDiscountAmount = Math.max(0, Number(fee.discountAmount || 0) - Number(tx_payment.amount));
          const newStatus = newPaidAmount >= Number(fee.amount) ? "PAID" : "PENDING";
          
          await tx.fee.update({
            where: { id: fee.id },
            data: {
              paidAmount: newPaidAmount,
              discountAmount: newDiscountAmount,
              status: newStatus,
            },
          });
          
          // Delete the legacy payment transaction
          await tx.paymentTransaction.delete({
            where: { id: tx_payment.id },
          });
          
          legacyTransactionsReversed++;
        }
      }
    }

    // If the discount was active, add it back to the balance
    // Use the full discount amount (not just what was applied via legacy system)
    if (existingDiscount.isActive) {
      // If there were legacy transactions, we only add back what was actually applied
      // Otherwise, add back the full discount amount (new system)
      const amountToRestore = legacyDiscountApplied > 0 ? legacyDiscountApplied : discountAmount;
      newBalance = currentBalance + amountToRestore;

      await tx.student.update({
        where: { id: existingDiscount.studentId },
        data: {
          totalBalanceAmount: newBalance,
        },
      });

      // Create activity log for the discount removal
      await tx.activityLog.create({
        data: {
          type: LogType.FEES,
          action: "Discount Removed",
          description: `Scholarship/Discount "${discountName}" (₹${discountAmount.toLocaleString('en-IN')}) removed from ${studentName}\nBalance: ₹${currentBalance.toLocaleString('en-IN')} → ₹${newBalance.toLocaleString('en-IN')}${legacyTransactionsReversed > 0 ? `\n(Cleaned up ${legacyTransactionsReversed} legacy transaction(s))` : ''}`,
          affectedId: existingDiscount.studentId,
          creatorUserId: auth.user.id,
          metadata: JSON.stringify({
            discountId,
            discountName,
            discountAmount,
            balanceBefore: currentBalance,
            balanceAfter: newBalance,
            legacyTransactionsReversed,
            legacyDiscountApplied,
            type: "DISCOUNT_REMOVED",
          }),
        },
      });
    }

    // Delete the discount
    await tx.studentDiscount.delete({
      where: { id: discountId },
    });

    return {
      studentName,
      discountName,
      discountAmount,
      wasActive: existingDiscount.isActive,
      balanceBefore: currentBalance,
      balanceAfter: newBalance,
      studentId: existingDiscount.studentId,
      legacyTransactionsReversed,
    };
  });

  try {
    await logSuccess("DELETE", "StudentDiscount", {
      userId: auth.user.id,
      userEmail: auth.user.email,
      details: `Deleted discount "${result.discountName}" (₹${result.discountAmount.toLocaleString('en-IN')}) for student "${result.studentName}"${result.wasActive ? ` - Balance restored from ₹${result.balanceBefore.toLocaleString('en-IN')} to ₹${result.balanceAfter.toLocaleString('en-IN')}` : ' (was inactive)'}${result.legacyTransactionsReversed > 0 ? ` - Cleaned up ${result.legacyTransactionsReversed} legacy transaction(s)` : ''}`,
      metadata: {
        discountId,
        studentId: result.studentId,
        studentName: result.studentName,
        discountName: result.discountName,
        amount: result.discountAmount,
        wasActive: result.wasActive,
        balanceBefore: result.balanceBefore,
        balanceAfter: result.balanceAfter,
        legacyTransactionsReversed: result.legacyTransactionsReversed,
      },
    });
  } catch (logError) {
    console.error("Failed to log discount deletion:", logError);
  }

  return { 
    success: true, 
    deletedId: discountId,
    balanceRestored: result.wasActive ? (result.balanceAfter - result.balanceBefore) : 0,
    legacyTransactionsReversed: result.legacyTransactionsReversed,
  };
}

