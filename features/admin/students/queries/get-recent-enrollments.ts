"use server";

import { db } from "@/lib/db";
import { getAuthOrRedirect } from "@/features/auth/queries/get-auth-or-redirect";
import { getActiveAcademicYear } from "@/features/admin/academic-year/queries/get-active-academic-year";

export interface RecentEnrollment {
  studentId: string;
  studentName: string;
  grade: string;
  section: string | null;
  enrolledAt: Date;
  rollNumber: string | null;
}

export async function getRecentEnrollments(limit: number = 5): Promise<RecentEnrollment[]> {
  await getAuthOrRedirect();
  const academicYear = await getActiveAcademicYear();

  if (!academicYear) {
    return [];
  }

  const enrollments = await db.studentEnrollment.findMany({
    where: {
      academicYearId: academicYear.id,
      student: {
        status: "ACTIVE",
      },
    },
    include: {
      student: {
        select: {
          id: true,
          firstName: true,
          lastName: true,
        },
      },
      grade: {
        select: {
          name: true,
        },
      },
    },
    orderBy: {
      enrolledAt: "desc",
    },
    take: limit,
  });

  return enrollments.map((enrollment) => ({
    studentId: enrollment.student.id,
    studentName: `${enrollment.student.firstName} ${enrollment.student.lastName}`,
    grade: enrollment.grade.name,
    section: enrollment.section,
    enrolledAt: enrollment.enrolledAt,
    rollNumber: enrollment.rollNumber,
  }));
}
