"use server";

import { db } from "@/lib/db";
import { getAuthOrRedirect } from "@/features/auth/queries/get-auth-or-redirect";

export async function getAssignmentsByGradeSubject(gradeSubjectId: string, academicYearId: string, lessonId?: string, assignmentType?: "HOMEWORK" | "TEST" | "EXAM") {
  await getAuthOrRedirect();
  
  const assignments = await db.assignment.findMany({
    where: {
      gradeSubjectId,
      academicYearId,
      ...(lessonId ? { lessonId } : {}),
      ...(assignmentType ? { assignmentType } : {}),
    },
    orderBy: {
      assignedDate: "desc",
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
  });

  return assignments;
}

