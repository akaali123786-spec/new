"use server";

import { db } from "@/lib/db";
import { getAuthOrRedirect } from "@/features/auth/queries/get-auth-or-redirect";

export async function getLessonWithContent(lessonId: string) {
  await getAuthOrRedirect();
  
  const lesson = await db.lesson.findUnique({
    where: {
      id: lessonId,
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
        orderBy: {
          createdAt: "asc",
        },
      },
      assignments: {
        include: {
          grades: {
            include: {
              student: {
                select: {
                  id: true,
                  firstName: true,
                  lastName: true,
                },
              },
            },
          },
        },
        orderBy: {
          assignedDate: "desc",
        },
      },
    },
  });

  return lesson;
}










