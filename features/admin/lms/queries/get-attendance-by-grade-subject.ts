"use server";

import { db } from "@/lib/db";
import { getAuthOrRedirect } from "@/features/auth/queries/get-auth-or-redirect";

export async function getAttendanceByGradeSubject(
  gradeSubjectId: string,
  academicYearId: string,
  startDate?: Date,
  endDate?: Date
) {
  await getAuthOrRedirect();
  
  const attendance = await db.attendance.findMany({
    where: {
      gradeSubjectId,
      academicYearId,
      ...(startDate && endDate
        ? {
            attendanceDate: {
              gte: startDate,
              lte: endDate,
            },
          }
        : {}),
    },
    orderBy: {
      attendanceDate: "desc",
    },
    include: {
      student: {
        select: {
          id: true,
          firstName: true,
          lastName: true,
        },
      },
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
    },
  });

  return attendance;
}










