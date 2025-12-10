"use server";

import { db } from "@/lib/db";
import { getAuthOrRedirect } from "@/features/auth/queries/get-auth-or-redirect";
import { getActiveAcademicYear } from "@/features/admin/academic-year/queries/get-active-academic-year";
import { logSuccess, logFailure } from "@/lib/audit/log-audit-event";

type CreateLessonInput = {
  gradeSubjectId: string;
  title: string;
  description?: string;
  content?: string;
  lessonDate: Date;
  order?: number;
};

export async function createLesson(input: CreateLessonInput) {
  await getAuthOrRedirect();
  const academicYear = await getActiveAcademicYear();

  try {
    const auth = await getAuthOrRedirect();
    const lesson = await db.lesson.create({
      data: {
        gradeSubjectId: input.gradeSubjectId,
        academicYearId: academicYear.id,
        title: input.title,
        description: input.description,
        content: input.content,
        lessonDate: input.lessonDate,
        order: input.order ?? 0,
      },
      include: {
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

    await logSuccess("CREATE", "Lesson", {
      userId: auth.user.id,
      userEmail: auth.user.email,
      details: `Created lesson "${lesson.title}" for grade section "${lesson.gradeSubject.gradeSection.grade.name}-${lesson.gradeSubject.gradeSection.section || ""}" in subject "${lesson.gradeSubject.subject.name}" on ${input.lessonDate.toLocaleDateString()}`,
      metadata: {
        lessonId: lesson.id,
        title: lesson.title,
        gradeSubjectId: input.gradeSubjectId,
        gradeName: lesson.gradeSubject.gradeSection.grade.name,
        section: lesson.gradeSubject.gradeSection.section,
        subjectName: lesson.gradeSubject.subject.name,
        lessonDate: input.lessonDate.toISOString(),
        order: lesson.order,
      },
    });

    return lesson;
  } catch (error) {
    const auth = await getAuthOrRedirect();
    await logFailure("CREATE", "Lesson", {
      userId: auth.user.id,
      userEmail: auth.user.email,
      details: `Failed to create lesson: ${error instanceof Error ? error.message : "Unknown error"}`,
    });
    throw error;
  }
}




