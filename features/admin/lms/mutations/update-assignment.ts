"use server";

import { db } from "@/lib/db";
import { getAuthOrRedirect } from "@/features/auth/queries/get-auth-or-redirect";
import { logSuccess, logFailure } from "@/lib/audit/log-audit-event";

type UpdateAssignmentInput = {
  id: string;
  title?: string;
  description?: string;
  assignmentType?: "HOMEWORK" | "TEST" | "EXAM";
  maxMarks?: number;
  dueDate?: Date | null;
  assignedDate?: Date;
  // lessonId cannot be changed - assignment must stay with its lesson
};

export async function updateAssignment(input: UpdateAssignmentInput) {
  const auth = await getAuthOrRedirect();

  try {
    const assignment = await db.assignment.update({
      where: {
        id: input.id,
      },
      data: {
        ...(input.title !== undefined && { title: input.title }),
        ...(input.description !== undefined && { description: input.description }),
        ...(input.assignmentType !== undefined && { assignmentType: input.assignmentType }),
        ...(input.maxMarks !== undefined && { maxMarks: input.maxMarks }),
        ...(input.dueDate !== undefined && { dueDate: input.dueDate }),
        ...(input.assignedDate !== undefined && { assignedDate: input.assignedDate }),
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

    await logSuccess("UPDATE", "Assignment", {
      userId: auth.user.id,
      userEmail: auth.user.email,
      details: `Updated ${assignment.assignmentType.toLowerCase()} assignment "${assignment.title}" for grade section "${assignment.gradeSubject.gradeSection.grade.name}-${assignment.gradeSubject.gradeSection.section || ""}" in subject "${assignment.gradeSubject.subject.name}"${input.maxMarks !== undefined ? ` (Max Marks: ${input.maxMarks})` : ""}${input.dueDate !== undefined ? ` (Due: ${input.dueDate.toLocaleDateString()})` : ""}`,
      metadata: {
        assignmentId: assignment.id,
        title: assignment.title,
        assignmentType: assignment.assignmentType,
        gradeName: assignment.gradeSubject.gradeSection.grade.name,
        section: assignment.gradeSubject.gradeSection.section,
        subjectName: assignment.gradeSubject.subject.name,
        changes: Object.keys(input).filter(key => key !== 'id'),
      },
    });

    return assignment;
  } catch (error) {
    await logFailure("UPDATE", "Assignment", {
      userId: auth.user.id,
      userEmail: auth.user.email,
      details: `Failed to update assignment (ID: ${input.id}): ${error instanceof Error ? error.message : "Unknown error"}`,
    });
    throw error;
  }
}

