"use server";

import { db } from "@/lib/db";
import { getAuthOrRedirect } from "@/features/auth/queries/get-auth-or-redirect";
import { getActiveAcademicYear } from "@/features/admin/academic-year/queries/get-active-academic-year";

export interface StudentWiseCollectionReportItem {
  studentId: string;
  studentName: string;
  parentName: string;
  email: string;
  phone: string;
  grade: string;
  section: string | null;
  totalDue: number;
  totalPaid: number;
  totalBalance: number;
  totalDiscount: number;
  originalAmount: number;
  hasDiscount: boolean;
  fees: Array<{
    category: string;
    amount: number;
    originalAmount: number | null;
    discountAmount: number;
    paidAmount: number;
    balance: number;
    dueDate: string;
    status: string;
    termNumber: number | null;
  }>;
  paymentHistory: Array<{
    date: string;
    amount: number;
    method: string;
    category: string;
  }>;
  discounts: Array<{
    name: string;
    amount: number;
    isActive: boolean;
  }>;
}

export async function getStudentWiseCollectionReport(
  studentId?: string,
  gradeId?: string,
  sectionId?: string,
  academicYearId?: string
) {
  await getAuthOrRedirect();
  const academicYear = academicYearId
    ? await db.academicYear.findUnique({ where: { id: academicYearId } })
    : await getActiveAcademicYear();

  if (!academicYear) {
    throw new Error("Academic year not found");
  }

  const where: any = {
    academicYearId: academicYear.id,
  };

  if (studentId) {
    where.studentId = studentId;
  } else {
    where.student = {
      status: "ACTIVE",
      ...(gradeId && { gradeId }),
      ...(sectionId && { gradeSectionId: sectionId }),
    };
  }

  const fees = await db.fee.findMany({
    where,
    include: {
      student: {
        include: {
          grade: { select: { name: true } },
          gradeSection: { select: { section: true } },
          discounts: {
            where: {
              academicYearId: academicYear.id,
            },
            select: {
              name: true,
              amount: true,
              isActive: true,
            },
          },
        },
      },
      paymentTransactions: {
        where: { status: "Paid" },
        orderBy: { transactionDate: "desc" },
      },
    },
    orderBy: {
      student: {
        firstName: "asc",
      },
    },
  });

  // Group by student
  const studentMap = new Map<string, StudentWiseCollectionReportItem>();

  fees.forEach((fee) => {
    const student = fee.student;
    const studentKey = student.id;

    if (!studentMap.has(studentKey)) {
      // Calculate total discount for this student
      const totalDiscount = student.discounts
        .filter(d => d.isActive)
        .reduce((sum, d) => sum + Number(d.amount), 0);

      studentMap.set(studentKey, {
        studentId: student.id,
        studentName: `${student.firstName} ${student.lastName}`,
        parentName: student.fatherName || student.motherName || "N/A",
        email: student.primaryEmail,
        phone: student.mobileNumber,
        grade: student.grade?.name || "N/A",
        section: student.gradeSection?.section || null,
        totalDue: 0,
        totalPaid: 0,
        totalBalance: 0,
        totalDiscount,
        originalAmount: 0,
        hasDiscount: totalDiscount > 0,
        fees: [],
        paymentHistory: [],
        discounts: student.discounts.map(d => ({
          name: d.name,
          amount: Number(d.amount),
          isActive: d.isActive,
        })),
      });
    }

    const studentData = studentMap.get(studentKey)!;
    const feeAmount = Number(fee.amount);
    const originalAmount = fee.originalAmount ? Number(fee.originalAmount) : feeAmount;
    const discountAmount = fee.discountAmount ? Number(fee.discountAmount) : 0;
    const paidAmount = Number(fee.paidAmount);
    const balance = feeAmount - paidAmount;

    studentData.totalDue += feeAmount;
    studentData.totalPaid += paidAmount;
    studentData.totalBalance += balance;
    studentData.originalAmount += originalAmount;

    studentData.fees.push({
      category: fee.category,
      amount: feeAmount,
      originalAmount: fee.originalAmount ? Number(fee.originalAmount) : null,
      discountAmount,
      paidAmount,
      balance,
      dueDate: fee.dueDate.toISOString().split("T")[0],
      status: fee.status,
      termNumber: fee.termNumber,
    });

    fee.paymentTransactions.forEach((transaction) => {
      studentData.paymentHistory.push({
        date: transaction.transactionDate.toISOString().split("T")[0],
        amount: Number(transaction.amount),
        method: transaction.method,
        category: fee.category,
      });
    });
  });

  return Array.from(studentMap.values());
}

