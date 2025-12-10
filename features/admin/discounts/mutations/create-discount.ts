"use server";

import { db } from "@/lib/db";
import { LogType } from "@prisma/client";
import { isAdmin } from "@/features/auth/queries/is-admin";
import { getActiveAcademicYear } from "@/features/admin/academic-year/queries/get-active-academic-year";
import { logSuccess } from "@/lib/audit/log-audit-event";
import { getAuthOrRedirect } from "@/features/auth/queries/get-auth-or-redirect";

interface CreateDiscountParams {
  studentId: string;
  name: string;
  amount: number;
  reason?: string;
}

export async function createDiscount({
  studentId,
  name,
  amount,
  reason,
}: CreateDiscountParams) {
  // Check admin access
  await isAdmin();
  const auth = await getAuthOrRedirect();

  // Validate inputs
  if (!studentId) {
    throw new Error("Student ID is required");
  }

  if (!name.trim()) {
    throw new Error("Discount name is required");
  }

  if (amount <= 0) {
    throw new Error("Discount amount must be greater than 0");
  }

  const academicYear = await getActiveAcademicYear();

  // Use transaction to ensure consistency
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
        grade: {
          select: { name: true },
        },
      },
    });

    if (!student) {
      throw new Error("Student not found");
    }

    const studentName = `${student.firstName} ${student.lastName}`;
    const currentBalance = Number(student.totalBalanceAmount);

    // Create the discount record
    const discount = await tx.studentDiscount.create({
      data: {
        studentId,
        academicYearId: academicYear.id,
        name,
        amount,
        reason: reason || null,
        appliedBy: auth.user.id,
        isActive: true,
      },
    });

    // Reduce student's total balance by the FULL discount amount
    // The discount is a reduction in what's owed, regardless of current fee breakdown
    const newBalance = Math.max(0, currentBalance - amount);

    await tx.student.update({
      where: { id: studentId },
      data: {
        totalBalanceAmount: newBalance,
      },
    });

    // Create activity log entry for the discount (this will appear in Recent Activity/History)
    await tx.activityLog.create({
      data: {
        type: LogType.FEES,
        action: "Discount Applied",
        description: `Scholarship/Discount "${name}" of ₹${amount.toLocaleString('en-IN')} applied to ${studentName}\nBalance: ₹${currentBalance.toLocaleString('en-IN')} → ₹${newBalance.toLocaleString('en-IN')}${reason ? `\nReason: ${reason}` : ''}`,
        affectedId: studentId,
        creatorUserId: auth.user.id,
        metadata: JSON.stringify({
          discountId: discount.id,
          discountName: name,
          discountAmount: amount,
          balanceBefore: currentBalance,
          balanceAfter: newBalance,
          reason,
          type: "DISCOUNT",
        }),
      },
    });

    return {
      discount,
      student,
      studentName,
      balanceBefore: currentBalance,
      balanceAfter: newBalance,
    };
  });

  try {
    await logSuccess("CREATE", "StudentDiscount", {
      userId: auth.user.id,
      userEmail: auth.user.email,
      details: `Created discount "${name}" of ₹${amount.toLocaleString('en-IN')} for student "${result.studentName}" - Balance reduced from ₹${result.balanceBefore.toLocaleString('en-IN')} to ₹${result.balanceAfter.toLocaleString('en-IN')}${reason ? ` - Reason: ${reason}` : ''}`,
      metadata: {
        discountId: result.discount.id,
        studentId,
        studentName: result.studentName,
        studentEmail: result.student.primaryEmail,
        discountName: name,
        amount,
        balanceBefore: result.balanceBefore,
        balanceAfter: result.balanceAfter,
        reason,
      },
    });
  } catch (logError) {
    console.error("Failed to log discount creation:", logError);
  }

  return {
    id: result.discount.id,
    studentId: result.discount.studentId,
    name: result.discount.name,
    amount: Number(result.discount.amount),
    reason: result.discount.reason,
    isActive: result.discount.isActive,
    createdAt: result.discount.createdAt.toISOString(),
    newBalance: result.balanceAfter,
  };
}

