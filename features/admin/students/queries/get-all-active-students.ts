
"use server";

import { db } from "@/lib/db";
import { PaymentTransactionStatus, LogType } from "@prisma/client";
import { getAuthOrRedirect } from "@/features/auth/queries/get-auth-or-redirect";
import { getActiveAcademicYear } from "@/features/admin/academic-year/queries/get-active-academic-year";

export async function getActiveStudentsCount() {
  await getAuthOrRedirect();
  const count = await db.student.count({
    where: {
      status: "ACTIVE",
    },
  });
  return count;
}

export async function getAllActiveStudents() {
  await getAuthOrRedirect();
  
  const academicYear = await getActiveAcademicYear();
  
  const enrollments = await db.studentEnrollment.findMany({
    where: {
      academicYearId: academicYear.id,
      student: {
        status: "ACTIVE",
      },
    },
    include: {
      student: {
        include: {
          fees: {
            where: {
              academicYearId: academicYear.id,
            },
            orderBy: {
              dueDate: "asc",
            },
          },
          discounts: {
            where: {
              academicYearId: academicYear.id,
              isActive: true,
            },
          },
          // Get payment transactions directly from student
          paymentTransactions: {
            where: {
              academicYearId: academicYear.id,
            },
            orderBy: {
              transactionDate: "desc",
            },
          },
        },
      },
      grade: {
        select: {
          id: true,
          name: true,
        },
      },
    },
  });

  // Get discount-related activity logs for all students
  const studentIds = enrollments.map(e => e.student.id);
  const discountActivityLogs = await db.activityLog.findMany({
    where: {
      type: LogType.FEES,
      action: { in: [
        "Discount Applied", "Discount Removed", "Discount Deactivated", "Discount Reactivated", "Discount Amount Updated"
      ] },
      affectedId: { in: studentIds },
    },
    orderBy: { createdAt: "desc" },
  });

  // Group activity logs by student
  const logsByStudent = new Map<string, typeof discountActivityLogs>();
  for (const log of discountActivityLogs) {
    if (log.affectedId) {
      const existing = logsByStudent.get(log.affectedId) || [];
      existing.push(log);
      logsByStudent.set(log.affectedId, existing);
    }
  }

  return enrollments.map((enrollment) => {
    const student = enrollment.student;
    const currentYearFees = student.fees;

    // Calculate fee totals for current academic year only
    const totalFee = currentYearFees.reduce(
      (sum, fee) => sum + Number(fee.amount),
      0
    );
    const paidAmount = currentYearFees.reduce(
      (sum, fee) => sum + Number(fee.paidAmount),
      0
    );
    
    // Calculate total active discounts
    const totalDiscounts = student.discounts.reduce(
      (sum, discount) => sum + Number(discount.amount),
      0
    );
    
    // Balance from totalBalanceAmount (already accounts for discounts)
    const balance = Number(student.totalBalanceAmount);

    // Convert payment transactions to display format
    const paymentTransactions = student.paymentTransactions.map((tx) => {
      const methodDisplay = tx.methodDetails ? `${tx.method} (${tx.methodDetails})` : tx.method;
      const isAdjustment = tx.method === "Credit Adjustment" || tx.method === "Debit Adjustment";
      const isDebitAdjustment = tx.method === "Debit Adjustment";
      
      if (tx.status === PaymentTransactionStatus.Cancelled) {
        return {
          id: tx.id,
          date: tx.cancelledAt?.toISOString().split("T")[0] || tx.transactionDate.toISOString().split("T")[0],
          description: `Payment Cancelled${tx.cancelReason ? `: ${tx.cancelReason}` : ''}`,
          amount: -Number(tx.amount), // Negative to show reversal
          status: "Cancelled" as const,
          method: methodDisplay,
          rawMethod: tx.method, // Base method without details
          methodDetails: tx.methodDetails || undefined,
          remarks: tx.remarks || undefined,
          balanceBefore: tx.balanceBefore ? Number(tx.balanceBefore) : undefined,
          balanceAfter: tx.balanceAfter ? Number(tx.balanceAfter) : undefined,
          cancelReason: tx.cancelReason || undefined,
          canCancel: false,
          originalDate: tx.transactionDate.toISOString().split("T")[0],
        };
      }
      
      // For debit adjustments, show as negative amount (increases balance)
      const displayAmount = isDebitAdjustment ? -Number(tx.amount) : Number(tx.amount);
      
      return {
        id: tx.id,
        date: tx.transactionDate.toISOString().split("T")[0],
        description: tx.remarks || (isAdjustment ? tx.method : "Fee Payment"),
        amount: displayAmount,
        status: "Paid" as const,
        method: methodDisplay,
        rawMethod: tx.method, // Base method without details
        methodDetails: tx.methodDetails || undefined,
        remarks: tx.remarks || undefined,
        balanceBefore: tx.balanceBefore ? Number(tx.balanceBefore) : undefined,
        balanceAfter: tx.balanceAfter ? Number(tx.balanceAfter) : undefined,
        canCancel: !isAdjustment, // Adjustments cannot be cancelled (only regular payments can)
      };
    });

    // Get discount activity logs for this student
    const studentLogs = logsByStudent.get(student.id) || [];
    
    // Convert discount activity logs to transaction format
    const discountTransactions = studentLogs.map((log) => {
      const metadata = log.metadata ? JSON.parse(log.metadata) : {};
      const discountAmount = metadata.discountAmount || metadata.amount || 0;
      const isRemoval = log.action === "Discount Removed" || log.action === "Discount Deactivated";
      
      return {
        id: `discount-${log.id}`,
        date: log.createdAt.toISOString().split("T")[0],
        description: metadata.discountName || "Scholarship/Discount",
        amount: isRemoval ? -discountAmount : discountAmount,
        status: "Paid" as const,
        method: log.action === "Discount Applied" 
          ? "Scholarship/Discount" 
          : log.action === "Discount Removed" 
          ? "Discount Removed"
          : log.action === "Discount Deactivated"
          ? "Discount Deactivated"
          : log.action === "Discount Reactivated"
          ? "Discount Reactivated"
          : "Discount Updated",
        canCancel: false,
      };
    });

    // Combine all transactions
    const allTransactions = [...paymentTransactions, ...discountTransactions];

    // Sort transactions by date (newest first)
    allTransactions.sort(
      (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()
    );

    // Get last payment date (from actual paid transactions, not cancelled)
    const lastPaidTransaction = student.paymentTransactions.find(
      (tx) => tx.status === PaymentTransactionStatus.Paid
    );
    const lastPaymentDate = lastPaidTransaction?.transactionDate.toISOString().split("T")[0] || "";

    // Get earliest due date from unpaid fees (current academic year only)
    const unpaidFees = currentYearFees.filter(
      (fee) => Number(fee.amount) > Number(fee.paidAmount)
    );
    const dueDate =
      unpaidFees.length > 0
        ? unpaidFees[0].dueDate.toISOString().split("T")[0]
        : undefined;

    // Determine payment status
    let status: "Paid" | "Partial" | "Overdue" | "Pending";
    if (balance <= 0) {
      status = "Paid";
    } else if (paidAmount > 0 || totalDiscounts > 0) {
      // Student has paid something or has discounts
      if (dueDate) {
        const due = new Date(dueDate);
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        status = due < today ? "Overdue" : "Partial";
      } else {
        status = "Partial";
      }
    } else {
      // Student hasn't paid anything yet
      if (dueDate) {
        const due = new Date(dueDate);
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        status = due < today ? "Overdue" : "Pending";
      } else {
        status = "Pending";
      }
    }

    // Get parent name (prefer father, fallback to mother)
    const parentName =
      student.fatherName || student.motherName || "Parent Name";
    const email = student.fatherEmail || student.motherEmail || student.primaryEmail;
    const phone = student.fatherPhoneNumber || student.motherPhoneNumber || student.mobileNumber;

    // Generate avatar URL from name
    const avatar = `https://i.pravatar.cc/150?u=${student.id}`;

    // Get pending fees (fees with outstanding balance)
    const pendingFees = currentYearFees
      .filter((fee) => Number(fee.amount) > Number(fee.paidAmount))
      .map((fee) => ({
        id: fee.id,
        category: fee.category.replace(/_/g, " "),
        amount: Number(fee.amount),
        paidAmount: Number(fee.paidAmount),
        balance: Number(fee.amount) - Number(fee.paidAmount),
        dueDate: fee.dueDate.toISOString().split("T")[0],
        status: fee.status,
      }));

    // Get all fees (for breakdown display)
    const allFees = currentYearFees.map((fee) => ({
      id: fee.id,
      category: fee.category.replace(/_/g, " "),
      amount: Number(fee.amount),
      paidAmount: Number(fee.paidAmount),
      balance: Number(fee.amount) - Number(fee.paidAmount),
      dueDate: fee.dueDate.toISOString().split("T")[0],
      status: fee.status,
    }));

    return {
      id: student.id,
      name: `${student.firstName} ${student.lastName}`,
      parentName,
      email,
      phone,
      grade: `${enrollment.grade.name}-${enrollment.section || ""}`,
      rollNumber: enrollment.rollNumber || "",
      avatar,
      status,
      totalFee,
      paidAmount,
      balance,
      totalDiscounts,
      lastPaymentDate,
      dueDate,
      address: student.residentialAddress || student.permanentAddress || "",
      transactions: allTransactions,
      fees: pendingFees,
      allFees: allFees,
    };
  });
}
