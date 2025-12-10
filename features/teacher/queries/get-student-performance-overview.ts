"use server";

import { db } from "@/lib/db";
import { getAuthOrRedirect } from "@/features/auth/queries/get-auth-or-redirect";
import { getActiveAcademicYear } from "@/features/admin/academic-year/queries/get-active-academic-year";

const COLORS = ["#3b82f6", "#8b5cf6", "#10b981", "#f59e0b", "#ef4444", "#06b6d4", "#f97316", "#84cc16"];

export async function getStudentPerformanceOverview() {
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

  // Get unique grade subjects for this teacher
  const timetableEntries = await db.timetableEntry.findMany({
    where: {
      teacherId: user.staffId,
      gradeSection: {
        academicYearId: academicYear.id,
      },
    },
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
    distinct: ["gradeSectionId", "subjectId"],
  });

  // Get grade subjects
  const gradeSubjects = await Promise.all(
    timetableEntries.map(async (entry) => {
      const gradeSubject = await db.gradeSubject.findUnique({
        where: {
          gradeSectionId_subjectId: {
            gradeSectionId: entry.gradeSectionId,
            subjectId: entry.subjectId,
          },
        },
        select: { id: true },
      });
      return gradeSubject ? { ...entry, gradeSubjectId: gradeSubject.id } : null;
    })
  );

  const validGradeSubjects = gradeSubjects.filter((gs): gs is NonNullable<typeof gs> => gs !== null);

  // Get performance data for each grade subject
  const performanceData = await Promise.all(
    validGradeSubjects.map(async (gs, index) => {
      const gradeSubjectId = gs.gradeSubjectId;

      // Get all students enrolled in this section
      const enrollments = await db.studentEnrollment.findMany({
        where: {
          gradeSectionId: gs.gradeSectionId,
          academicYearId: academicYear.id,
        },
        select: {
          studentId: true,
        },
      });

      const studentIds = enrollments.map(e => e.studentId);
      const totalStudents = studentIds.length;

      // Get assignment grades for these students in this subject
      const assignmentGrades = await db.assignmentGrade.findMany({
        where: {
          studentId: { in: studentIds },
          assignment: {
            gradeSubjectId: gradeSubjectId,
            academicYearId: academicYear.id,
          },
          marksObtained: { not: null },
        },
        select: {
          studentId: true,
          marksObtained: true,
          assignment: {
            select: {
              maxMarks: true,
    },
          },
        },
      });

      // Calculate average grade
      let averageGrade = 0;
      if (assignmentGrades.length > 0) {
        const totalMarks = assignmentGrades.reduce((sum, ag) => {
          const marks = Number(ag.marksObtained || 0);
          const maxMarks = Number(ag.assignment.maxMarks || 100);
          return sum + (marks / maxMarks) * 100;
        }, 0);
        averageGrade = Math.round(totalMarks / assignmentGrades.length);
      }

      // Calculate students at risk (below 60%)
      const studentAverages = new Map<string, { total: number; count: number }>();
      assignmentGrades.forEach(ag => {
        const studentId = ag.studentId;
        if (!studentAverages.has(studentId)) {
          studentAverages.set(studentId, { total: 0, count: 0 });
        }
        const avg = studentAverages.get(studentId)!;
        const marks = Number(ag.marksObtained || 0);
        const maxMarks = Number(ag.assignment.maxMarks || 100);
        avg.total += (marks / maxMarks) * 100;
        avg.count += 1;
      });

      let studentsAtRisk = 0;
      let topPerformers = 0;
      studentAverages.forEach((avg, studentId) => {
        const studentAvg = avg.total / avg.count;
        if (studentAvg < 60) {
          studentsAtRisk += 1;
        } else if (studentAvg >= 85) {
          topPerformers += 1;
        }
      });

      // For students with no grades, count them as at risk
      studentsAtRisk += totalStudents - studentAverages.size;

      return {
        courseId: gradeSubjectId,
        courseCode: gs.subject.code || gs.subject.name.substring(0, 3).toUpperCase(),
        courseName: `${gs.subject.name} - ${gs.gradeSection.grade.name} Section ${gs.gradeSection.section}`,
        courseColor: COLORS[index % COLORS.length],
        averageGrade,
        trend: "+0%", // Can be calculated by comparing with previous period
        totalStudents,
        studentsAtRisk,
        topPerformers,
      };
    })
  );

  return performanceData;
}

