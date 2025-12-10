"use server";

import { db } from "@/lib/db";
import { getAuthOrRedirect } from "@/features/auth/queries/get-auth-or-redirect";
import { getActiveAcademicYear } from "@/features/admin/academic-year/queries/get-active-academic-year";

export interface GradeDistribution {
  gradeId: string;
  gradeName: string;
  studentCount: number;
  sectionCount: number;
}

export async function getGradeDistribution(): Promise<GradeDistribution[]> {
  await getAuthOrRedirect();
  const academicYear = await getActiveAcademicYear();

  if (!academicYear) {
    return [];
  }

  const gradeSections = await db.gradeSection.findMany({
    where: {
      academicYearId: academicYear.id,
    },
    include: {
      grade: {
        select: {
          id: true,
          name: true,
        },
      },
      _count: {
        select: {
          studentEnrollments: true,
        },
      },
    },
    orderBy: [
      { grade: { name: "asc" } },
      { section: "asc" },
    ],
  });

  // Group by grade
  const gradesMap = new Map<string, {
    gradeId: string;
    gradeName: string;
    studentCount: number;
    sectionCount: number;
  }>();

  for (const gradeSection of gradeSections) {
    const gradeId = gradeSection.grade.id;
    if (!gradesMap.has(gradeId)) {
      gradesMap.set(gradeId, {
        gradeId,
        gradeName: gradeSection.grade.name,
        studentCount: 0,
        sectionCount: 0,
      });
    }
    const gradeData = gradesMap.get(gradeId)!;
    gradeData.studentCount += gradeSection._count.studentEnrollments;
    gradeData.sectionCount += 1;
  }

  return Array.from(gradesMap.values())
    .sort((a, b) => a.gradeName.localeCompare(b.gradeName));
}
