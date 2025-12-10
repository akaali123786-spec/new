"use server";

import { db } from "@/lib/db";
import { getAuthOrRedirect } from "@/features/auth/queries/get-auth-or-redirect";
import { getAuth } from "@/features/auth/queries/get-auth";
import { logSuccess, logFailure } from "@/lib/audit/log-audit-event";

type GradeAssignmentInput = {
  assignmentId: string;
  studentId: string;
  marksObtained?: number;
  grade?: string;
  remarks?: string;
};

export async function gradeAssignment(input: GradeAssignmentInput) {
  await getAuthOrRedirect();
  
  const auth = await getAuth();
  if (!auth.user) {
    throw new Error("Unauthorized");
  }

  const user = await db.user.findUnique({
    where: { id: auth.user.id },
    select: { staffId: true },
  });
  
  if (!user || !user.staffId) {
    throw new Error("Unauthorized: Only staff can grade assignments");
  }

  try {
    const assignmentGrade = await db.assignmentGrade.upsert({
      where: {
        assignmentId_studentId: {
          assignmentId: input.assignmentId,
          studentId: input.studentId,
        },
      },
      create: {
        assignmentId: input.assignmentId,
        studentId: input.studentId,
        marksObtained: input.marksObtained,
        grade: input.grade,
        remarks: input.remarks,
        gradedBy: user.staffId!,
        gradedAt: new Date(),
      },
      update: {
        marksObtained: input.marksObtained,
        grade: input.grade,
        remarks: input.remarks,
        gradedBy: user.staffId!,
        gradedAt: new Date(),
      },
      include: {
        student: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
          },
        },
        assignment: {
          select: {
            id: true,
            title: true,
            maxMarks: true,
          },
        },
      },
    });

    await logSuccess("UPDATE", "Assignment", {
      userId: auth.user.id,
      userEmail: auth.user.email,
      details: `Graded ${assignmentGrade.assignment.assignmentType.toLowerCase()} assignment "${assignmentGrade.assignment.title}" for student "${assignmentGrade.student.firstName} ${assignmentGrade.student.lastName}" - ${input.marksObtained || 0}/${assignmentGrade.assignment.maxMarks || "N/A"}${input.grade ? ` (Grade: ${input.grade})` : ""}${input.remarks ? ` (Remarks: ${input.remarks})` : ""}`,
      metadata: {
        assignmentId: input.assignmentId,
        assignmentTitle: assignmentGrade.assignment.title,
        assignmentType: assignmentGrade.assignment.assignmentType,
        studentId: input.studentId,
        studentName: `${assignmentGrade.student.firstName} ${assignmentGrade.student.lastName}`,
        marksObtained: input.marksObtained,
        maxMarks: assignmentGrade.assignment.maxMarks,
        grade: input.grade,
        remarks: input.remarks,
      },
    });

    return assignmentGrade;
  } catch (error) {
    await logFailure("UPDATE", "Assignment", {
      userId: auth.user.id,
      userEmail: auth.user.email,
      details: `Failed to grade assignment: ${error instanceof Error ? error.message : "Unknown error"}`,
    });
    throw error;
  }
}

