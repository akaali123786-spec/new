"use server";

import { db } from "@/lib/db";
import { getAuthOrRedirect } from "@/features/auth/queries/get-auth-or-redirect";
import { isAdmin } from "@/features/auth/queries/is-admin";
import { logSuccess, logFailure } from "@/lib/audit/log-audit-event";

export async function removeSubjectFromSection(gradeSectionId: string, subjectId: string) {
  const auth = await getAuthOrRedirect();
  await isAdmin();
  
  try {
    // Get details before deletion for logging
    const gradeSubject = await db.gradeSubject.findUnique({
      where: {
        gradeSectionId_subjectId: {
          gradeSectionId,
          subjectId,
        },
      },
      include: {
        subject: true,
        gradeSection: {
          include: {
            grade: true,
          },
        },
      },
    });

    await db.gradeSubject.delete({
      where: {
        gradeSectionId_subjectId: {
          gradeSectionId,
          subjectId,
        },
      },
    });

    await logSuccess("UPDATE", "Grade", {
      userId: auth.user.id,
      userEmail: auth.user.email,
      details: `Removed subject "${gradeSubject?.subject.name}"${gradeSubject?.subject.code ? ` (${gradeSubject.subject.code})` : ""} from grade section "${gradeSubject?.gradeSection.grade.name}-${gradeSubject?.gradeSection.section}"`,
      metadata: {
        gradeSectionId,
        subjectId,
        subjectName: gradeSubject?.subject.name,
        subjectCode: gradeSubject?.subject.code,
        gradeName: gradeSubject?.gradeSection.grade.name,
        gradeId: gradeSubject?.gradeSection.grade.id,
        section: gradeSubject?.gradeSection.section,
      },
    });

    return { success: true };
  } catch (error) {
    await logFailure("UPDATE", "Grade", {
      userId: auth.user.id,
      userEmail: auth.user.email,
      details: `Failed to remove subject from grade section: ${error instanceof Error ? error.message : "Unknown error"}`,
    });
    throw error;
  }
}

