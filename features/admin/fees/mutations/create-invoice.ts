"use server";

import { db } from "@/lib/db";
import { FeeCategory, LogType } from "@prisma/client";
import { ADMIN_USER_ID } from "@/lib/school_constants";
import { isAdmin } from "@/features/auth/queries/is-admin";
import { getActiveAcademicYear } from "@/features/admin/academic-year/queries/get-active-academic-year";
import { logSuccess, logFailure } from "@/lib/audit/log-audit-event";
import { getAuthOrRedirect } from "@/features/auth/queries/get-auth-or-redirect";

/**
 * Maps display name to Prisma FeeCategory enum value
 */
function mapCategoryToEnum(categoryName: string): FeeCategory {
  const categoryMap: Record<string, FeeCategory> = {
    "Tuition Fee": FeeCategory.Tuition_Fee,
    "Lab Fees": FeeCategory.Lab_Fees,
    "Library Fees": FeeCategory.Library_Fees,
    "Transport Fees": FeeCategory.Transport_Fees,
    "Sports Fees": FeeCategory.Sports_Fees,
    "Exam Fees": FeeCategory.Exam_Fees,
    "Admission Fee": FeeCategory.Admission_Fee,
    "Development Fee": FeeCategory.Development_Fee,
    "Hostel Fees": FeeCategory.Hostel_Fees,
    "Mess Fees": FeeCategory.Mess_Fees,
    "Uniform Fees": FeeCategory.Uniform_Fees,
    "Book Fees": FeeCategory.Book_Fees,
    "Activity Fees": FeeCategory.Activity_Fees,
    "Maintenance Fee": FeeCategory.Maintenance_Fee,
    "Other": FeeCategory.Other,
  };

  return categoryMap[categoryName] || FeeCategory.Other;
}

interface CreateInvoiceParams {
  studentId: string;
  amount: number;
  category: string; // Display name like "Tuition Fee"
  dueDate: Date;
}

export async function createInvoice({
  studentId,
  amount,
  category,
  dueDate,
}: CreateInvoiceParams) {
  // Check admin access
  await isAdmin();

  // Validate inputs
  if (amount <= 0) {
    throw new Error("Amount must be greater than 0");
  }

  if (!studentId) {
    throw new Error("Student ID is required");
  }

  // Map category name to enum
  const feeCategory = mapCategoryToEnum(category);
  
  const academicYear = await getActiveAcademicYear();

  // Use a transaction to ensure data consistency
  const result = await db.$transaction(async (tx) => {
    // 1. Create the Fee record
    const fee = await tx.fee.create({
      data: {
        studentId,
        academicYearId: academicYear.id,
        category: feeCategory,
        amount,
        paidAmount: 0, // New invoice, no payment yet
        status: "PENDING",
        dueDate,
      },
    });

    // 2. Get student information
    const student = await tx.student.findUnique({
      where: { id: studentId },
      select: { 
        totalBalanceAmount: true,
        firstName: true,
        lastName: true,
      },
    });

    if (!student) {
      throw new Error("Student not found");
    }

    const studentName = `${student.firstName} ${student.lastName}`;

    // 3. Update student's totalBalanceAmount
    const currentBalance = Number(student.totalBalanceAmount);
    const newBalance = currentBalance + amount;

    await tx.student.update({
      where: { id: studentId },
      data: {
        totalBalanceAmount: newBalance,
      },
    });

    // 4. Create activity log for invoice creation
    const invoiceNumber = `INV-${fee.id.slice(-4).toUpperCase()}`;
    await tx.activityLog.create({
      data: {
        type: LogType.FEES,
        action: "Invoice Created",
        description: `Invoice #${invoiceNumber} created for ${studentName}\nCategory: ${category}, Amount: ₹${amount.toLocaleString('en-IN')}, Due: ${dueDate.toISOString().split('T')[0]}`,
        affectedId: studentId,
        creatorUserId: ADMIN_USER_ID,
        metadata: JSON.stringify({
          feeId: fee.id,
          category: category,
          amount: amount,
          dueDate: dueDate.toISOString(),
        }),
      },
    });

    // Convert Decimal values to numbers for serialization
    return {
      id: fee.id,
      studentId: fee.studentId,
      academicYear: fee.academicYear,
      category: fee.category,
      amount: Number(fee.amount),
      paidAmount: Number(fee.paidAmount),
      status: fee.status,
      dueDate: fee.dueDate.toISOString().split("T")[0],
      createdAt: fee.createdAt.toISOString(),
      updatedAt: fee.updatedAt.toISOString(),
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

    await logSuccess("CREATE", "Invoice", {
      userId: auth.user.id,
      userEmail: auth.user.email,
      details: `Created invoice for category "${category}" - ₹${amount.toLocaleString('en-IN')} for student "${studentName}" (${student?.primaryEmail || "N/A"}) - Due: ${dueDate.toLocaleDateString()}`,
      metadata: {
        feeId: result.id,
        studentId,
        studentName,
        studentEmail: student?.primaryEmail,
        category,
        amount,
        dueDate: dueDate.toISOString(),
      },
    });
  } catch (logError) {
    console.error("Failed to log invoice creation:", logError);
  }

  return result;
}

