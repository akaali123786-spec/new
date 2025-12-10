"use server";

import { db } from "@/lib/db";
import { FeeStatus, LogType } from "@prisma/client";
import { CURRENT_ACADEMIC_YEAR, ADMIN_USER_ID } from "@/lib/school_constants";
import { isAdmin } from "@/features/auth/queries/is-admin";
import { logSuccess, logFailure } from "@/lib/audit/log-audit-event";
import { getAuthOrRedirect } from "@/features/auth/queries/get-auth-or-redirect";

interface UpdateFeeParams {
  feeId: string;
  amount?: number;
  dueDate?: Date;
}

export async function updateFee({
  feeId,
  amount,
  dueDate,
}: UpdateFeeParams) {
  // Check admin access
  await isAdmin();

  // Validate inputs
  if (!feeId) {
    throw new Error("Fee ID is required");
  }

  if (amount !== undefined && amount < 0) {
    throw new Error("Amount cannot be negative");
  }

  const result = await db.$transaction(async (tx) => {
    // 1. Get the fee with student information
    const fee = await tx.fee.findUnique({
      where: { id: feeId },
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

    if (!fee) {
      throw new Error("Fee not found");
    }

    // 2. Check if fee belongs to current academic year
    if (fee.academicYear !== CURRENT_ACADEMIC_YEAR) {
      throw new Error("Can only update fees for current academic year");
    }

    const student = fee.student;
    const studentName = `${student.firstName} ${student.lastName}`;
    const studentEmail = student.primaryEmail;
    const oldAmount = Number(fee.amount);
    const paidAmount = Number(fee.paidAmount);

    // 3. Validate amount change
    if (amount !== undefined) {
      // If amount is being decreased, check if it's less than paid amount
      if (amount < paidAmount) {
        throw new Error(`Cannot set amount (₹${amount.toLocaleString('en-IN')}) less than paid amount (₹${paidAmount.toLocaleString('en-IN')})`);
      }

      // If amount is being decreased, check if it would make balance negative
      const currentBalance = Number(student.totalBalanceAmount);
      const amountDifference = amount - oldAmount;
      const newBalance = currentBalance + amountDifference;

      if (newBalance < 0) {
        throw new Error("Cannot decrease amount as it would result in negative balance");
      }
    }

    // 4. Update the fee
    const updateData: any = {};
    if (amount !== undefined) {
      updateData.amount = amount;
    }
    if (dueDate !== undefined) {
      updateData.dueDate = dueDate;
    }

    const updatedFee = await tx.fee.update({
      where: { id: feeId },
      data: updateData,
    });

    // 5. Update student's totalBalanceAmount if amount changed
    if (amount !== undefined && amount !== oldAmount) {
      const currentBalance = Number(student.totalBalanceAmount);
      const amountDifference = amount - oldAmount;
      const newBalance = currentBalance + amountDifference;

      await tx.student.update({
        where: { id: student.id },
        data: {
          totalBalanceAmount: newBalance,
        },
      });
    }

    // 6. Create activity log
    const changes: string[] = [];
    if (amount !== undefined && amount !== oldAmount) {
      changes.push(`Amount: ₹${oldAmount.toLocaleString('en-IN')} → ₹${amount.toLocaleString('en-IN')}`);
    }
    if (dueDate !== undefined) {
      const oldDueDate = fee.dueDate.toISOString().split('T')[0];
      const newDueDate = dueDate.toISOString().split('T')[0];
      if (oldDueDate !== newDueDate) {
        changes.push(`Due Date: ${oldDueDate} → ${newDueDate}`);
      }
    }

    if (changes.length > 0) {
      await tx.activityLog.create({
        data: {
          type: LogType.FEES,
          action: "Fee Updated",
          description: `Fee updated for ${studentName}\nCategory: ${fee.category.replace(/_/g, " ")}\n${changes.join("\n")}`,
          affectedId: student.id,
          creatorUserId: ADMIN_USER_ID,
          metadata: JSON.stringify({
            feeId: feeId,
            category: fee.category,
            oldAmount: oldAmount,
            newAmount: amount !== undefined ? amount : oldAmount,
            oldDueDate: fee.dueDate.toISOString(),
            newDueDate: dueDate !== undefined ? dueDate.toISOString() : fee.dueDate.toISOString(),
          }),
        },
      });
    }

    return {
      id: updatedFee.id,
      amount: Number(updatedFee.amount),
      paidAmount: Number(updatedFee.paidAmount),
      balance: Number(updatedFee.amount) - Number(updatedFee.paidAmount),
      dueDate: updatedFee.dueDate.toISOString().split("T")[0],
      status: updatedFee.status,
    };
  });

  try {
    const auth = await getAuthOrRedirect();
    if (changes.length > 0) {
      await logSuccess("UPDATE", "Fee", {
        userId: auth.user.id,
        userEmail: auth.user.email,
        details: `Updated fee for student "${studentName}" (${student.primaryEmail || "N/A"}) - Category: "${fee.category.replace(/_/g, " ")}" - ${changes.join(", ")}`,
        metadata: {
          feeId,
          studentId: student.id,
          studentName,
          studentEmail: student.primaryEmail,
          category: fee.category,
          oldAmount: oldAmount,
          newAmount: amount !== undefined ? amount : oldAmount,
          oldDueDate: fee.dueDate.toISOString(),
          newDueDate: dueDate !== undefined ? dueDate.toISOString() : fee.dueDate.toISOString(),
        },
      });
    }
  } catch (logError) {
    console.error("Failed to log fee update:", logError);
  }

  return result;
}

