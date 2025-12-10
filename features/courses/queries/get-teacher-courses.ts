"use server";

import { db } from "@/lib/db";
import { getAuthOrRedirect } from "@/features/auth/queries/get-auth-or-redirect";
import { getActiveAcademicYear } from "@/features/admin/academic-year/queries/get-active-academic-year";

export async function getTeacherCourses() {
  const auth = await getAuthOrRedirect();
  const academicYear = await getActiveAcademicYear();

  // Get the teacher's staff ID from the user
  const user = await db.user.findUnique({
    where: { id: auth.user.id },
    select: { staffId: true },
  });

  if (!user?.staffId) {
    return [];
  }

  // Get all timetable entries for this teacher to find unique grade subjects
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

  // Get unique grade subjects
  const gradeSubjectMap = new Map<string, {
    gradeSubjectId: string;
    subjectId: string;
    subjectName: string;
    subjectCode: string | null;
    gradeId: string;
    gradeName: string;
    sectionId: string;
    section: string;
  }>();

  for (const entry of timetableEntries) {
    const key = `${entry.gradeSectionId}-${entry.subjectId}`;
    if (!gradeSubjectMap.has(key)) {
      // Get the grade subject ID
      const gradeSubject = await db.gradeSubject.findUnique({
        where: {
          gradeSectionId_subjectId: {
            gradeSectionId: entry.gradeSectionId,
            subjectId: entry.subjectId,
    },
        },
        select: { id: true },
      });

      if (gradeSubject) {
        gradeSubjectMap.set(key, {
          gradeSubjectId: gradeSubject.id,
          subjectId: entry.subject.id,
          subjectName: entry.subject.name,
          subjectCode: entry.subject.code,
          gradeId: entry.gradeSection.grade.id,
          gradeName: entry.gradeSection.grade.name,
          sectionId: entry.gradeSection.id,
          section: entry.gradeSection.section,
        });
      }
    }
  }

  // Convert to course format
  const courses = Array.from(gradeSubjectMap.values()).map((gs) => {
    // Calculate progress based on lessons/assignments
    // For now, we'll use a simple calculation
    const courseId = gs.gradeSubjectId;
    
    return {
      id: courseId,
      title: `${gs.subjectName} - ${gs.gradeName} Section ${gs.section}`,
      courseCode: gs.subjectCode || gs.subjectName.substring(0, 3).toUpperCase(),
      category: gs.subjectName,
      instructor: "", // Will be filled from staff name if needed
      duration: "Full Year",
      progress: 0, // Can be calculated from lessons/assignments
      progressStatus: "IN_PROGRESS" as const,
      gradeId: gs.gradeId,
      gradeName: gs.gradeName,
      section: gs.section,
      sectionId: gs.sectionId,
      subjectId: gs.subjectId,
    };
  });

  return courses;
}

