"use server";

import { db } from "@/lib/db";
import { getAuthOrRedirect } from "@/features/auth/queries/get-auth-or-redirect";

export async function getLessonsByGradeSubject(gradeSubjectId: string, academicYearId: string) {
  await getAuthOrRedirect();
  
  const lessons = await db.lesson.findMany({
    where: {
      gradeSubjectId,
      academicYearId,
    },
    orderBy: {
      lessonDate: "desc",
    },
    include: {
      gradeSubject: {
        include: {
          gradeSection: {
            include: {
              grade: true,
            },
          },
          subject: true,
        },
      },
      resources: {
        select: {
          id: true,
          title: true,
          resourceType: true,
        },
      },
      assignments: {
        select: {
          id: true,
          title: true,
          assignmentType: true,
        },
      },
    },
  });

  return lessons;
}










