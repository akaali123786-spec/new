"use server";

import { db } from "@/lib/db";
import { getAuthOrRedirect } from "@/features/auth/queries/get-auth-or-redirect";
import { logSuccess, logFailure } from "@/lib/audit/log-audit-event";

type UpdateLessonInput = {
  id: string;
  title?: string;
  description?: string;
  content?: string;
  lessonDate?: Date;
  order?: number;
};

export async function updateLesson(input: UpdateLessonInput) {
  const auth = await getAuthOrRedirect();

  try {
    const lesson = await db.lesson.update({
      where: {
        id: input.id,
      },
      data: {
        ...(input.title !== undefined && { title: input.title }),
        ...(input.description !== undefined && { description: input.description }),
        ...(input.content !== undefined && { content: input.content }),
        ...(input.lessonDate !== undefined && { lessonDate: input.lessonDate }),
        ...(input.order !== undefined && { order: input.order }),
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

    await logSuccess("UPDATE", "Lesson", {
      userId: auth.user.id,
      userEmail: auth.user.email,
      details: `Updated lesson "${lesson.title}" for grade section "${lesson.gradeSubject.gradeSection.grade.name}-${lesson.gradeSubject.gradeSection.section || ""}" in subject "${lesson.gradeSubject.subject.name}"${input.lessonDate ? ` - New date: ${input.lessonDate.toLocaleDateString()}` : ""}`,
      metadata: {
        lessonId: lesson.id,
        title: lesson.title,
        gradeName: lesson.gradeSubject.gradeSection.grade.name,
        section: lesson.gradeSubject.gradeSection.section,
        subjectName: lesson.gradeSubject.subject.name,
        changes: Object.keys(input).filter(key => key !== 'id'),
      },
    });

    return lesson;
  } catch (error) {
    await logFailure("UPDATE", "Lesson", {
      userId: auth.user.id,
      userEmail: auth.user.email,
      details: `Failed to update lesson (ID: ${input.id}): ${error instanceof Error ? error.message : "Unknown error"}`,
    });
    throw error;
  }
}




