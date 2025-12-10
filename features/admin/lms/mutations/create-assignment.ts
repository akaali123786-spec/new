"use server";

import { db } from "@/lib/db";
import { getAuthOrRedirect } from "@/features/auth/queries/get-auth-or-redirect";
import { getActiveAcademicYear } from "@/features/admin/academic-year/queries/get-active-academic-year";
import { logSuccess, logFailure } from "@/lib/audit/log-audit-event";

type CreateAssignmentInput = {
  lessonId: string; // Required - assignment must belong to a lesson
  title: string;
  description?: string;
  assignmentType: "HOMEWORK" | "TEST" | "EXAM";
  maxMarks?: number;
  dueDate?: Date;
  assignedDate?: Date;
};

export async function createAssignment(input: CreateAssignmentInput) {
  await getAuthOrRedirect();
  
  // Get lesson to get gradeSubjectId and academicYearId
  const lesson = await db.lesson.findUnique({
    where: { id: input.lessonId },
    select: { gradeSubjectId: true, academicYearId: true },
  });

  if (!lesson) {
    throw new Error("Lesson not found");
  }

  try {
    const auth = await getAuthOrRedirect();
    const assignment = await db.assignment.create({
      data: {
        gradeSubjectId: lesson.gradeSubjectId,
        academicYearId: lesson.academicYearId,
        lessonId: input.lessonId,
        title: input.title,
        description: input.description,
        assignmentType: input.assignmentType,
        maxMarks: input.maxMarks,
        dueDate: input.dueDate,
        assignedDate: input.assignedDate ?? new Date(),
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
        lesson: {
          select: {
            id: true,
            title: true,
          },
        },
      },
    });

    await logSuccess("CREATE", "Assignment", {
      userId: auth.user.id,
      userEmail: auth.user.email,
      details: `Created ${assignment.assignmentType.toLowerCase()} assignment "${assignment.title}"${assignment.maxMarks ? ` (Max Marks: ${assignment.maxMarks})` : ""} for grade section "${assignment.gradeSubject.gradeSection.grade.name}-${assignment.gradeSubject.gradeSection.section || ""}" in subject "${assignment.gradeSubject.subject.name}"${assignment.dueDate ? ` (Due: ${assignment.dueDate.toLocaleDateString()})` : ""}`,
      metadata: {
        assignmentId: assignment.id,
        title: assignment.title,
        assignmentType: assignment.assignmentType,
        lessonId: input.lessonId,
        lessonTitle: assignment.lesson.title,
        gradeName: assignment.gradeSubject.gradeSection.grade.name,
        section: assignment.gradeSubject.gradeSection.section,
        subjectName: assignment.gradeSubject.subject.name,
        maxMarks: assignment.maxMarks,
        dueDate: assignment.dueDate?.toISOString(),
      },
    });

    return assignment;
  } catch (error) {
    const auth = await getAuthOrRedirect();
    await logFailure("CREATE", "Assignment", {
      userId: auth.user.id,
      userEmail: auth.user.email,
      details: `Failed to create assignment: ${error instanceof Error ? error.message : "Unknown error"}`,
    });
    throw error;
  }
}

