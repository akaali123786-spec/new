"use server";

import { db } from "@/lib/db";
import { LogType } from "@prisma/client";
import { isAdmin } from "@/features/auth/queries/is-admin";
import { logSuccess } from "@/lib/audit/log-audit-event";
import { getAuthOrRedirect } from "@/features/auth/queries/get-auth-or-redirect";

interface UpdateDiscountParams {
  discountId: string;
  name?: string;
  amount?: number;
  reason?: string;
  isActive?: boolean;
}

export async function updateDiscount({
  discountId,
  name,
  amount,
  reason,
  isActive,
}: UpdateDiscountParams) {
  // Check admin access
  await isAdmin();
  const auth = await getAuthOrRedirect();

  const result = await db.$transaction(async (tx) => {
    // Get existing discount with student info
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
    const oldAmount = Number(existingDiscount.amount);
    const wasActive = existingDiscount.isActive;
    const discountName = name || existingDiscount.name;

    // Validate inputs
    if (name !== undefined && !name.trim()) {
      throw new Error("Discount name cannot be empty");
    }

    if (amount !== undefined && amount <= 0) {
      throw new Error("Discount amount must be greater than 0");
    }

    // Update the discount record
    const discount = await tx.studentDiscount.update({
      where: { id: discountId },
      data: {
        ...(name !== undefined && { name }),
        ...(amount !== undefined && { amount }),
        ...(reason !== undefined && { reason }),
        ...(isActive !== undefined && { isActive }),
      },
    });

    const newAmount = amount !== undefined ? amount : oldAmount;
    const nowActive = isActive !== undefined ? isActive : wasActive;

    // Calculate the balance adjustment needed
    // Active discount reduces balance, inactive doesn't
    let balanceAdjustment = 0;
    let action = "Discount Updated";

    if (wasActive && !nowActive) {
      // Discount deactivated - add back the old amount to balance
      balanceAdjustment = oldAmount;
      action = "Discount Deactivated";
    } else if (!wasActive && nowActive) {
      // Discount reactivated - subtract the new amount from balance
      balanceAdjustment = -newAmount;
      action = "Discount Reactivated";
    } else if (wasActive && nowActive && amount !== undefined && amount !== oldAmount) {
      // Amount changed while active - adjust by the difference
      balanceAdjustment = oldAmount - newAmount; // positive if new is smaller, negative if new is bigger
      action = "Discount Amount Updated";
    }

    const currentBalance = Number(existingDiscount.student.totalBalanceAmount);
    let newBalance = currentBalance;

    if (balanceAdjustment !== 0) {
      newBalance = Math.max(0, currentBalance + balanceAdjustment);

      await tx.student.update({
        where: { id: existingDiscount.studentId },
        data: {
          totalBalanceAmount: newBalance,
        },
      });

      // Create activity log for the balance adjustment
      await tx.activityLog.create({
        data: {
          type: LogType.FEES,
          action,
          description: `${action}: "${discountName}" for ${studentName}\nAmount: ₹${oldAmount.toLocaleString('en-IN')} → ₹${newAmount.toLocaleString('en-IN')}\nBalance: ₹${currentBalance.toLocaleString('en-IN')} → ₹${newBalance.toLocaleString('en-IN')}`,
          affectedId: existingDiscount.studentId,
          creatorUserId: auth.user.id,
          metadata: JSON.stringify({
            discountId,
            discountName,
            oldAmount,
            newAmount,
            balanceBefore: currentBalance,
            balanceAfter: newBalance,
            type: "DISCOUNT_UPDATE",
          }),
        },
      });
    }

    return {
      discount,
      studentName,
      oldAmount,
      newAmount,
      wasActive,
      nowActive,
      balanceAdjustment,
      balanceBefore: currentBalance,
      balanceAfter: newBalance,
      action,
    };
  });

  const changes: string[] = [];
  if (name !== undefined) {
    changes.push(`name updated`);
  }
  if (result.oldAmount !== result.newAmount) {
    changes.push(`amount: ₹${result.oldAmount.toLocaleString('en-IN')} → ₹${result.newAmount.toLocaleString('en-IN')}`);
  }
  if (result.wasActive !== result.nowActive) {
    changes.push(`status: ${result.wasActive ? "Active" : "Inactive"} → ${result.nowActive ? "Active" : "Inactive"}`);
  }

  try {
    await logSuccess("UPDATE", "StudentDiscount", {
      userId: auth.user.id,
      userEmail: auth.user.email,
      details: `Updated discount for student "${result.studentName}" - ${result.action}`,
      metadata: {
        discountId,
        studentId: result.discount.studentId,
        studentName: result.studentName,
        changes,
        balanceAdjustment: result.balanceAdjustment,
      },
    });
  } catch (logError) {
    console.error("Failed to log discount update:", logError);
  }

  return {
    id: result.discount.id,
    studentId: result.discount.studentId,
    name: result.discount.name,
    amount: Number(result.discount.amount),
    reason: result.discount.reason,
    isActive: result.discount.isActive,
    updatedAt: result.discount.updatedAt.toISOString(),
    balanceChange: result.balanceAdjustment,
  };
}

