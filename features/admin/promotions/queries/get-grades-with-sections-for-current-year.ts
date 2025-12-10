"use server";

import { db } from "@/lib/db";
import { getAuthOrRedirect } from "@/features/auth/queries/get-auth-or-redirect";
import { getActiveAcademicYear } from "@/features/admin/academic-year/queries/get-active-academic-year";

export async function getGradesWithSectionsForCurrentYear() {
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
    id: string;
    name: string;
    sections: Array<{
      id: string;
      section: string;
      studentCount: number;
    }>;
  }>();

  for (const gradeSection of gradeSections) {
    const gradeId = gradeSection.grade.id;
    if (!gradesMap.has(gradeId)) {
      gradesMap.set(gradeId, {
        id: gradeId,
        name: gradeSection.grade.name,
        sections: [],
      });
    }
    gradesMap.get(gradeId)!.sections.push({
      id: gradeSection.id,
      section: gradeSection.section,
      studentCount: gradeSection._count.studentEnrollments,
    });
  }

  return Array.from(gradesMap.values());
}

