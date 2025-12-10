"use server";

import { db } from "@/lib/db";
import { getAuthOrRedirect } from "@/features/auth/queries/get-auth-or-redirect";
import { getActiveAcademicYear } from "@/features/admin/academic-year/queries/get-active-academic-year";

/**
 * Get students enrolled in a course (gradeSubject)
 */
export async function getCourseStudents(courseId: string) {
  try {
    await getAuthOrRedirect();
    const activeAcademicYear = await getActiveAcademicYear();

    // Get the gradeSubject to find the gradeSectionId
    const gradeSubject = await db.gradeSubject.findUnique({
      where: { id: courseId },
      select: {
        gradeSectionId: true,
      },
    });

    if (!gradeSubject) {
      return [];
    }

    // Get all student enrollments for this grade section in the active academic year
    const enrollments = await db.studentEnrollment.findMany({
      where: {
        gradeSectionId: gradeSubject.gradeSectionId,
        academicYearId: activeAcademicYear.id,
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
      },
      orderBy: [
        { rollNumber: "asc" },
        { student: { firstName: "asc" } },
      ],
    });

    // Transform to match the expected format
    return enrollments.map((enrollment) => ({
      id: enrollment.student.id,
      firstName: enrollment.student.firstName,
      lastName: enrollment.student.lastName,
      email: enrollment.student.primaryEmail,
      studentId: enrollment.rollNumber,
      enrolledAt: enrollment.enrolledAt,
    }));
  } catch (error) {
    return [];
  }
}

