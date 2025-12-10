"use server";

import { db } from "@/lib/db";
import { PaymentTransactionStatus } from "@prisma/client";
import { isAdmin } from "@/features/auth/queries/is-admin";
import { getActiveAcademicYear } from "@/features/admin/academic-year/queries/get-active-academic-year";
import { logSuccess } from "@/lib/audit/log-audit-event";
import { getAuthOrRedirect } from "@/features/auth/queries/get-auth-or-redirect";

interface ProcessPaymentParams {
  studentId: string;
  amount: number;
  method: string;
  date: string; // ISO date string
  remarks?: string;
  paymentDetails?: {
    chequeNumber?: string;
    chequeDate?: string;
    bankName?: string;
    ddNumber?: string;
    ddDate?: string;
    transactionId?: string;
    upiId?: string;
    transactionReference?: string;
    cardType?: string;
    cardHolderName?: string;
  };
}

export async function processPayment({
  studentId,
  amount,
  method,
  date,
  remarks,
  paymentDetails,
}: ProcessPaymentParams) {
  // Check admin access
  await isAdmin();
  const auth = await getAuthOrRedirect();
  const academicYear = await getActiveAcademicYear();

  // Validate inputs
  if (!studentId) {
    throw new Error("Student ID is required");
  }

  if (amount <= 0) {
    throw new Error("Payment amount must be greater than 0");
  }

  if (!method) {
    throw new Error("Payment method is required");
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
    const parentName = student.fatherName || student.motherName || "Parent";
    const currentBalance = Number(student.totalBalanceAmount);

    // Check if payment exceeds balance
    if (amount > currentBalance) {
      throw new Error(`Payment amount (₹${amount.toLocaleString('en-IN')}) exceeds outstanding balance (₹${currentBalance.toLocaleString('en-IN')})`);
    }

    // Calculate new balance
    const newBalance = currentBalance - amount;

    // Update student's total balance
    await tx.student.update({
      where: { id: studentId },
      data: {
        totalBalanceAmount: newBalance,
      },
    });

    // Build method details string
    let methodDetails: string | null = null;
    if (paymentDetails) {
      const details: string[] = [];
      if (paymentDetails.chequeNumber) details.push(`Cheque #${paymentDetails.chequeNumber}`);
      if (paymentDetails.chequeDate) details.push(`Date: ${paymentDetails.chequeDate}`);
      if (paymentDetails.ddNumber) details.push(`DD #${paymentDetails.ddNumber}`);
      if (paymentDetails.ddDate) details.push(`Date: ${paymentDetails.ddDate}`);
      if (paymentDetails.transactionId) details.push(`TXN: ${paymentDetails.transactionId}`);
      if (paymentDetails.upiId) details.push(`UPI: ${paymentDetails.upiId}`);
      if (paymentDetails.transactionReference) details.push(`Ref: ${paymentDetails.transactionReference}`);
      if (paymentDetails.cardType) details.push(`Type: ${paymentDetails.cardType}`);
      if (paymentDetails.cardHolderName) details.push(`Name: ${paymentDetails.cardHolderName}`);
      if (paymentDetails.bankName) details.push(`Bank: ${paymentDetails.bankName}`);
      if (details.length > 0) {
        methodDetails = details.join(", ");
      }
    }

    // Create PaymentTransaction record
    const paymentTransaction = await tx.paymentTransaction.create({
      data: {
        studentId,
        academicYearId: academicYear.id,
        amount: amount,
        status: PaymentTransactionStatus.Paid,
        method,
        methodDetails,
        remarks,
        transactionDate: new Date(date),
        balanceBefore: currentBalance,
        balanceAfter: newBalance,
        createdById: auth.user.id,
      },
    });

    return {
      paymentTransaction,
      student,
      studentName,
      parentName,
      amount,
      method,
      methodDetails,
      balanceBefore: currentBalance,
      balanceAfter: newBalance,
    };
  });

  try {
    const methodDisplay = result.methodDetails ? `${result.method} (${result.methodDetails})` : result.method;
    await logSuccess("CREATE", "Payment", {
      userId: auth.user.id,
      userEmail: auth.user.email,
      details: `Received payment of ₹${amount.toLocaleString('en-IN')} from "${result.studentName}" via ${methodDisplay} - Balance: ₹${result.balanceBefore.toLocaleString('en-IN')} → ₹${result.balanceAfter.toLocaleString('en-IN')}`,
      metadata: {
        paymentTransactionId: result.paymentTransaction.id,
        studentId,
        studentName: result.studentName,
        amount,
        method: result.method,
        balanceBefore: result.balanceBefore,
        balanceAfter: result.balanceAfter,
        remarks,
      },
    });
  } catch (logError) {
    console.error("Failed to log payment:", logError);
  }

  return {
    success: true,
    paymentTransactionId: result.paymentTransaction.id,
    studentId,
    studentName: result.studentName,
    amount,
    method: result.method,
    newBalance: result.balanceAfter,
  };
}
