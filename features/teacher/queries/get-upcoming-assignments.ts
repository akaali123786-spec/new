"use server";

import { db } from "@/lib/db";
import { getAuthOrRedirect } from "@/features/auth/queries/get-auth-or-redirect";
import { getActiveAcademicYear } from "@/features/admin/academic-year/queries/get-active-academic-year";

export async function getUpcomingAssignments(limit: number = 5) {
  const auth = await getAuthOrRedirect();
  const academicYear = await getActiveAcademicYear();

  // Get the teacher's staff ID
  const user = await db.user.findUnique({
    where: { id: auth.user.id },
    select: { staffId: true },
  });

  if (!user?.staffId) {
    return [];
  }

  // Get grade subjects for this teacher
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

  const gradeSubjectIds = await db.gradeSubject.findMany({
    where: {
      gradeSectionId: { in: [...new Set(timetableEntries.map(e => e.gradeSectionId))] },
      subjectId: { in: [...new Set(timetableEntries.map(e => e.subjectId))] },
    },
    select: { id: true },
  });

  // Get upcoming assignments (due in next 7 days or not yet due)
  const now = new Date();
  const nextWeek = new Date(now);
  nextWeek.setDate(now.getDate() + 7);

  const assignments = await db.assignment.findMany({
    where: {
      gradeSubjectId: { in: gradeSubjectIds.map(gs => gs.id) },
      academicYearId: academicYear.id,
      dueDate: {
        gte: now,
        lte: nextWeek,
      },
    },
    include: {
      gradeSubject: {
        include: {
          subject: {
            select: {
              id: true,
              name: true,
              code: true,
            },
          },
          gradeSection: {
            include: {
              grade: {
                select: {
                  id: true,
                  name: true,
                },
              },
            },
          },
        },
      },
      _count: {
        select: {
          grades: true,
        },
      },
    },
    orderBy: {
      dueDate: "asc",
    },
    take: limit,
  });

  // Get student counts for each grade section
  const studentCounts = await db.studentEnrollment.groupBy({
    by: ["gradeSectionId"],
    where: {
      gradeSectionId: { in: [...new Set(timetableEntries.map(e => e.gradeSectionId))] },
      academicYearId: academicYear.id,
    },
    _count: {
      studentId: true,
    },
  });

  const studentCountMap = new Map(
    studentCounts.map(sc => [sc.gradeSectionId, sc._count.studentId])
  );

  return assignments.map((assignment) => {
    const gradeSectionId = assignment.gradeSubject.gradeSection.id;
    const totalStudents = studentCountMap.get(gradeSectionId) || 0;
    const submittedCount = assignment._count.grades;
    const daysUntilDue = Math.ceil(
      (assignment.dueDate!.getTime() - now.getTime()) / (1000 * 60 * 60 * 24)
    );

    return {
      id: assignment.id,
      title: assignment.title,
      courseName: `${assignment.gradeSubject.subject.name} - ${assignment.gradeSubject.gradeSection.grade.name} Section ${assignment.gradeSubject.gradeSection.section}`,
      courseCode: assignment.gradeSubject.subject.code || assignment.gradeSubject.subject.name.substring(0, 3).toUpperCase(),
      dueDate: assignment.dueDate!,
      daysUntilDue,
      submittedCount,
      totalStudents,
      assignmentType: assignment.assignmentType,
      gradeSubjectId: assignment.gradeSubjectId,
    };
  });
}

