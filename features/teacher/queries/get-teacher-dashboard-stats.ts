"use server";

import { db } from "@/lib/db";
import { getAuthOrRedirect } from "@/features/auth/queries/get-auth-or-redirect";
import { getActiveAcademicYear } from "@/features/admin/academic-year/queries/get-active-academic-year";

export async function getTeacherDashboardStats() {
  const auth = await getAuthOrRedirect();
  const academicYear = await getActiveAcademicYear();

  // Get the teacher's staff ID
  const user = await db.user.findUnique({
    where: { id: auth.user.id },
    select: { staffId: true },
  });

  if (!user?.staffId) {
    return {
      totalCourses: 0,
      totalStudents: 0,
      pendingAssignments: 0,
    };
  }

  // Get unique grade subjects (courses) for this teacher
  const timetableEntries = await db.timetableEntry.findMany({
    where: {
      teacherId: user.staffId,
      gradeSection: {
        academicYearId: academicYear.id,
      },
    },
    select: {
      gradeSectionId: true,
      subjectId: true,
    },
    distinct: ["gradeSectionId", "subjectId"],
  });

  const totalCourses = timetableEntries.length;

  // Get total students across all sections this teacher teaches
  const gradeSectionIds = [...new Set(timetableEntries.map(e => e.gradeSectionId))];
  
  const totalStudents = await db.studentEnrollment.count({
    where: {
      gradeSectionId: { in: gradeSectionIds },
      academicYearId: academicYear.id,
    },
  });

  // Get pending assignments (assignments with ungraded submissions)
  const gradeSubjectIds = await db.gradeSubject.findMany({
    where: {
      gradeSectionId: { in: gradeSectionIds },
      subjectId: { in: [...new Set(timetableEntries.map(e => e.subjectId))] },
    },
    select: { id: true },
  });

  const pendingAssignments = await db.assignment.count({
    where: {
      gradeSubjectId: { in: gradeSubjectIds.map(gs => gs.id) },
      academicYearId: academicYear.id,
      grades: {
        some: {
          marksObtained: null, // Ungraded
        },
      },
    },
  });

  return {
    totalCourses,
    totalStudents,
    pendingAssignments,
  };
}

