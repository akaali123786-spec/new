"use server";

import { db } from "@/lib/db";
import { getAuthOrRedirect } from "@/features/auth/queries/get-auth-or-redirect";
import { getActiveAcademicYear } from "@/features/admin/academic-year/queries/get-active-academic-year";

export interface GradeSectionFeeSummaryReportItem {
  gradeId: string;
  gradeName: string;
  sectionId: string | null;
  sectionName: string | null;
  totalStudents: number;
  totalDue: number;
  totalCollected: number;
  totalPending: number;
  collectionPercentage: number;
}

export async function getGradeSectionFeeSummaryReport(
  academicYearId?: string,
  gradeId?: string
) {
  await getAuthOrRedirect();
  const academicYear = academicYearId
    ? await db.academicYear.findUnique({ where: { id: academicYearId } })
    : await getActiveAcademicYear();

  if (!academicYear) {
    throw new Error("Academic year not found");
  }

  // Get all grade sections for the academic year
  const gradeSections = await db.gradeSection.findMany({
    where: {
      academicYearId: academicYear.id,
      ...(gradeId && { gradeId }),
    },
    include: {
      grade: {
        select: { id: true, name: true },
      },
      _count: {
        select: {
          studentEnrollments: {
            where: {
              student: { status: "ACTIVE" },
            },
          },
        },
      },
    },
    orderBy: [
      { grade: { name: "asc" } },
      { section: "asc" },
    ],
  });

  const results: GradeSectionFeeSummaryReportItem[] = [];

  for (const gradeSection of gradeSections) {
    const studentIds = await db.studentEnrollment.findMany({
      where: {
        gradeSectionId: gradeSection.id,
        academicYearId: academicYear.id,
        student: { status: "ACTIVE" },
      },
      select: { studentId: true },
    });

    const ids = studentIds.map((e) => e.studentId);

    if (ids.length === 0) continue;

    const fees = await db.fee.findMany({
      where: {
        academicYearId: academicYear.id,
        studentId: { in: ids },
      },
    });

    let totalDue = 0;
    let totalCollected = 0;
    let totalPending = 0;

    fees.forEach((fee) => {
      const feeAmount = Number(fee.amount);
      const paidAmount = Number(fee.paidAmount);
      totalDue += feeAmount;
      totalCollected += paidAmount;
      totalPending += feeAmount - paidAmount;
    });

    results.push({
      gradeId: gradeSection.grade.id,
      gradeName: gradeSection.grade.name,
      sectionId: gradeSection.id,
      sectionName: gradeSection.section,
      totalStudents: gradeSection._count.studentEnrollments,
      totalDue,
      totalCollected,
      totalPending,
      collectionPercentage:
        totalDue > 0 ? (totalCollected / totalDue) * 100 : 0,
    });
  }

  return results;
}

