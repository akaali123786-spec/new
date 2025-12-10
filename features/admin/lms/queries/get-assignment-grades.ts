"use server";

import { db } from "@/lib/db";
import { getAuthOrRedirect } from "@/features/auth/queries/get-auth-or-redirect";

export async function getAssignmentGrades(assignmentId: string) {
  await getAuthOrRedirect();
  
  const grades = await db.assignmentGrade.findMany({
    where: {
      assignmentId,
    },
    include: {
      student: {
        select: {
          id: true,
          firstName: true,
          lastName: true,
        },
      },
      assignment: {
        select: {
          id: true,
          title: true,
          maxMarks: true,
          assignmentType: true,
        },
      },
    },
    orderBy: {
      student: {
        firstName: "asc",
      },
    },
  });

  return grades;
}










