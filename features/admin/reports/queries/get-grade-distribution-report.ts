"use server";

import { db } from "@/lib/db";
import { getAuthOrRedirect } from "@/features/auth/queries/get-auth-or-redirect";
import { getActiveAcademicYear } from "@/features/admin/academic-year/queries/get-active-academic-year";

export interface GradeDistributionReportItem {
  gradeId: string;
  gradeName: string;
  sectionCount: number;
  studentCount: number;
  sections: Array<{
    sectionId: string;
    section: string;
    studentCount: number;
  }>;
}

export async function getGradeDistributionReport(): Promise<GradeDistributionReportItem[]> {
  await getAuthOrRedirect();
  const academicYear = await getActiveAcademicYear();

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
    sectionCount: number;
    studentCount: number;
    sections: Array<{
      sectionId: string;
      section: string;
      studentCount: number;
    }>;
  }>();

  for (const gradeSection of gradeSections) {
    const gradeId = gradeSection.grade.id;
    if (!gradesMap.has(gradeId)) {
      gradesMap.set(gradeId, {
        gradeId,
        gradeName: gradeSection.grade.name,
        sectionCount: 0,
        studentCount: 0,
        sections: [],
      });
    }
    const gradeData = gradesMap.get(gradeId)!;
    gradeData.sectionCount += 1;
    gradeData.studentCount += gradeSection._count.studentEnrollments;
    gradeData.sections.push({
      sectionId: gradeSection.id,
      section: gradeSection.section,
      studentCount: gradeSection._count.studentEnrollments,
    });
  }

  return Array.from(gradesMap.values())
    .sort((a, b) => a.gradeName.localeCompare(b.gradeName));
}





