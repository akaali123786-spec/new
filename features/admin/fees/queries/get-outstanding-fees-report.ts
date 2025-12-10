"use server";

import { db } from "@/lib/db";
import { getAuthOrRedirect } from "@/features/auth/queries/get-auth-or-redirect";
import { getActiveAcademicYear } from "@/features/admin/academic-year/queries/get-active-academic-year";

export interface OutstandingFeesReportItem {
  studentId: string;
  studentName: string;
  parentName: string;
  email: string;
  phone: string;
  grade: string;
  section: string | null;
  totalOutstanding: number;
  overdueAmount: number;
  daysOverdue: number;
  fees: Array<{
    category: string;
    amount: number;
    paidAmount: number;
    balance: number;
    dueDate: string;
    daysOverdue: number;
  }>;
}

export async function getOutstandingFeesReport(
  gradeId?: string,
  sectionId?: string,
  overdueThreshold?: number,
  academicYearId?: string
) {
  await getAuthOrRedirect();
  const academicYear = academicYearId
    ? await db.academicYear.findUnique({ where: { id: academicYearId } })
    : await getActiveAcademicYear();

  if (!academicYear) {
    throw new Error("Academic year not found");
  }

  const now = new Date();
  const where: any = {
    academicYearId: academicYear.id,
    status: "PENDING",
    student: {
      status: "ACTIVE",
      ...(gradeId && { gradeId }),
      ...(sectionId && { gradeSectionId: sectionId }),
    },
  };

  const fees = await db.fee.findMany({
    where,
    include: {
      student: {
        include: {
          grade: { select: { name: true } },
          gradeSection: { select: { section: true } },
        },
      },
    },
  });

  const studentMap = new Map<string, OutstandingFeesReportItem>();

  fees.forEach((fee) => {
    const student = fee.student;
    const studentKey = student.id;
    const feeAmount = Number(fee.amount);
    const paidAmount = Number(fee.paidAmount);
    const balance = feeAmount - paidAmount;

    if (balance <= 0) return; // Skip fully paid fees

    const dueDate = new Date(fee.dueDate);
    const daysOverdue = Math.floor(
      (now.getTime() - dueDate.getTime()) / (1000 * 60 * 60 * 24)
    );

    if (overdueThreshold && daysOverdue < overdueThreshold) {
      return; // Skip if not overdue enough
    }

    if (!studentMap.has(studentKey)) {
      studentMap.set(studentKey, {
        studentId: student.id,
        studentName: `${student.firstName} ${student.lastName}`,
        parentName: student.fatherName || student.motherName || "N/A",
        email: student.primaryEmail,
        phone: student.mobileNumber,
        grade: student.grade?.name || "N/A",
        section: student.gradeSection?.section || null,
        totalOutstanding: 0,
        overdueAmount: 0,
        daysOverdue: 0,
        fees: [],
      });
    }

    const studentData = studentMap.get(studentKey)!;
    studentData.totalOutstanding += balance;
    if (daysOverdue > 0) {
      studentData.overdueAmount += balance;
      studentData.daysOverdue = Math.max(studentData.daysOverdue, daysOverdue);
    }

    studentData.fees.push({
      category: fee.category,
      amount: feeAmount,
      paidAmount,
      balance,
      dueDate: fee.dueDate.toISOString().split("T")[0],
      daysOverdue,
    });
  });

  return Array.from(studentMap.values()).sort(
    (a, b) => b.totalOutstanding - a.totalOutstanding
  );
}

