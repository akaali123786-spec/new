"use server";

import { db } from "@/lib/db";
import { getAuthOrRedirect } from "@/features/auth/queries/get-auth-or-redirect";
import { getActiveAcademicYear } from "@/features/admin/academic-year/queries/get-active-academic-year";

export interface TopOutstandingFee {
  studentId: string;
  studentName: string;
  grade: string;
  section: string | null;
  totalOutstanding: number;
  overdueAmount: number;
}

export async function getTopOutstandingFees(limit: number = 5): Promise<TopOutstandingFee[]> {
  await getAuthOrRedirect();
  const academicYear = await getActiveAcademicYear();

  if (!academicYear) {
    return [];
  }

  const now = new Date();
  const fees = await db.fee.findMany({
    where: {
      academicYearId: academicYear.id,
      status: "PENDING",
      student: {
        status: "ACTIVE",
      },
    },
    include: {
      student: {
        include: {
          grade: { select: { name: true } },
          gradeSection: { select: { section: true } },
        },
      },
    },
  });

  const studentMap = new Map<string, TopOutstandingFee>();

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

    if (!studentMap.has(studentKey)) {
      studentMap.set(studentKey, {
        studentId: student.id,
        studentName: `${student.firstName} ${student.lastName}`,
        grade: student.grade?.name || "N/A",
        section: student.gradeSection?.section || null,
        totalOutstanding: 0,
        overdueAmount: 0,
      });
    }

    const studentData = studentMap.get(studentKey)!;
    studentData.totalOutstanding += balance;
    if (daysOverdue > 0) {
      studentData.overdueAmount += balance;
    }
  });

  return Array.from(studentMap.values())
    .sort((a, b) => b.totalOutstanding - a.totalOutstanding)
    .slice(0, limit);
}
