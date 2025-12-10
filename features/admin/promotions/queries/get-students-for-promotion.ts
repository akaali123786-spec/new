"use server";

import { db } from "@/lib/db";
import { getAuthOrRedirect } from "@/features/auth/queries/get-auth-or-redirect";
import { getActiveAcademicYear } from "@/features/admin/academic-year/queries/get-active-academic-year";

export async function getStudentsForPromotion(gradeId: string, section?: string) {
  await getAuthOrRedirect();
  
  const academicYear = await getActiveAcademicYear();
  
  const enrollments = await db.studentEnrollment.findMany({
    where: {
      academicYearId: academicYear.id,
      gradeId,
      ...(section && { section }),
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
          primaryEmail: true,
        },
      },
      grade: {
        select: {
          id: true,
          name: true,
        },
      },
      gradeSection: {
        select: {
          id: true,
          section: true,
        },
      },
    },
    orderBy: [
      { rollNumber: "asc" },
      { student: { firstName: "asc" } },
    ],
  });

  return enrollments.map((enrollment) => ({
    id: enrollment.student.id,
    firstName: enrollment.student.firstName,
    lastName: enrollment.student.lastName,
    displayName: `${enrollment.student.firstName} ${enrollment.student.lastName}`,
    email: enrollment.student.primaryEmail,
    rollNumber: enrollment.rollNumber,
    currentGrade: enrollment.grade.name,
    currentSection: enrollment.section || "",
    enrollmentId: enrollment.id,
    gradeSectionId: enrollment.gradeSectionId,
  }));
}

