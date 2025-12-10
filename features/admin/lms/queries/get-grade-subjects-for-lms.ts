"use server";

import { db } from "@/lib/db";
import { getAuthOrRedirect } from "@/features/auth/queries/get-auth-or-redirect";
import { getActiveAcademicYear } from "@/features/admin/academic-year/queries/get-active-academic-year";

export async function getGradeSubjectsForLMS(gradeId?: string, sectionId?: string) {
  await getAuthOrRedirect();
  const academicYear = await getActiveAcademicYear();
  
  const gradeSubjects = await db.gradeSubject.findMany({
    where: {
      gradeSection: {
        academicYearId: academicYear.id,
        ...(gradeId ? { gradeId } : {}),
        ...(sectionId ? { id: sectionId } : {}),
      },
    },
    include: {
      gradeSection: {
        include: {
          grade: true,
          academicYear: true,
        },
      },
      subject: true,
      _count: {
        select: {
          lessons: true,
          resources: true,
          assignments: true,
        },
      },
    },
    orderBy: {
      gradeSection: {
        grade: {
          name: "asc",
        },
      },
    },
  });

  return gradeSubjects;
}










