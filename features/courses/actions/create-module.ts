"use server";

import { db } from "@/lib/db";
import { getAuthOrRedirect } from "@/features/auth/queries/get-auth-or-redirect";
import { getActiveAcademicYear } from "@/features/admin/academic-year/queries/get-active-academic-year";

/**
 * Create a new lesson (module) for a course
 */
export async function createModule(
  courseId: string,
  data: {
    title: string;
    description?: string;
    order?: number;
  }
) {
  try {
    await getAuthOrRedirect();
    const academicYear = await getActiveAcademicYear();

    // Verify the grade subject exists
    const gradeSubject = await db.gradeSubject.findUnique({
      where: { id: courseId },
    });

    if (!gradeSubject) {
      return {
        success: false,
        error: "Course not found",
      };
    }

    // Get the maximum order for lessons in this course to set the next order
    const maxOrderLesson = await db.lesson.findFirst({
      where: {
        gradeSubjectId: courseId,
        academicYearId: academicYear.id,
      },
      orderBy: {
        order: "desc",
      },
      select: {
        order: true,
      },
    });

    const nextOrder = data.order ?? (maxOrderLesson ? maxOrderLesson.order + 1 : 0);

    // Create the lesson
    const lesson = await db.lesson.create({
      data: {
        gradeSubjectId: courseId,
        academicYearId: academicYear.id,
        title: data.title.trim(),
        description: data.description?.trim() || null,
        lessonDate: new Date(), // Use today's date as default
        order: nextOrder,
      },
    });

    return { 
      success: true, 
      error: undefined,
      module: {
        id: lesson.id,
        courseId: courseId,
        title: lesson.title,
        description: lesson.description || null,
        order: lesson.order,
        contentItems: [],
        contents: [],
        createdAt: lesson.createdAt.toISOString(),
      },
    };
  } catch (error) {
    console.error("Error creating lesson:", error);
    return { 
      success: false, 
      error: error instanceof Error ? error.message : "Failed to create lesson",
    };
  }
}

