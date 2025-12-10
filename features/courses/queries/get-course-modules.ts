"use server";

import { db } from "@/lib/db";
import { getAuthOrRedirect } from "@/features/auth/queries/get-auth-or-redirect";
import { getActiveAcademicYear } from "@/features/admin/academic-year/queries/get-active-academic-year";

/**
 * Get lessons (modules) for a course
 */
export async function getCourseModules(courseId: string) {
  try {
    await getAuthOrRedirect();
    const academicYear = await getActiveAcademicYear();

    // Get lessons for this course (gradeSubject) and academic year
    const lessons = await db.lesson.findMany({
      where: {
        gradeSubjectId: courseId,
        academicYearId: academicYear.id,
      },
      orderBy: { order: "asc" },
      select: {
        id: true,
        title: true,
        description: true,
        order: true,
      },
    });

    // Transform to match expected format
    return lessons.map((lesson) => ({
      id: lesson.id,
      name: lesson.title,
      title: lesson.title,
      description: lesson.description,
      order: lesson.order,
    }));
  } catch (error) {
    console.error("Error fetching course lessons:", error);
    return [];
  }
}

