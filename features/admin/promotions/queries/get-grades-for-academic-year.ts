"use server";

import { db } from "@/lib/db";
import { getAuthOrRedirect } from "@/features/auth/queries/get-auth-or-redirect";

export async function getGradesForAcademicYear(academicYearId: string) {
  await getAuthOrRedirect();
  
  const gradeSections = await db.gradeSection.findMany({
    where: {
      academicYearId,
    },
    include: {
      grade: {
        select: {
          id: true,
          name: true,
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
    });
  }

  return Array.from(gradesMap.values());
}

