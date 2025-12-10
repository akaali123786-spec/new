"use server";

import { db } from "@/lib/db";
import { getAuthOrRedirect } from "@/features/auth/queries/get-auth-or-redirect";

export async function getResourcesByGradeSubject(gradeSubjectId: string, academicYearId: string, lessonId?: string) {
  await getAuthOrRedirect();
  
  const resources = await db.resource.findMany({
    where: {
      gradeSubjectId,
      academicYearId,
      ...(lessonId ? { lessonId } : {}),
    },
    orderBy: {
      createdAt: "desc",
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
      lesson: {
        select: {
          id: true,
          title: true,
          lessonDate: true,
        },
      },
    },
  });

  return resources;
}










