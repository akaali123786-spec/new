"use server";

import { db } from "@/lib/db";
import { getAuthOrRedirect } from "@/features/auth/queries/get-auth-or-redirect";
import { isAdmin } from "@/features/auth/queries/is-admin";
import { logSuccess, logFailure } from "@/lib/audit/log-audit-event";

export async function addSubjectToSection(gradeSectionId: string, subjectId: string) {
  await isAdmin();
  
  // Check if subject already exists for this section
  const existing = await db.gradeSubject.findUnique({
    where: {
      gradeSectionId_subjectId: {
        gradeSectionId,
        subjectId,
      },
    },
  });

  if (existing) {
    throw new Error("Subject is already added to this section");
  }

  try {
    const auth = await getAuthOrRedirect();
    const gradeSubject = await db.gradeSubject.create({
      data: {
        gradeSectionId,
        subjectId,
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
            grade: true,
          },
        },
      },
    });

    await logSuccess("UPDATE", "Grade", {
      userId: auth.user.id,
      userEmail: auth.user.email,
      details: `Added subject "${gradeSubject.subject.name}"${gradeSubject.subject.code ? ` (${gradeSubject.subject.code})` : ""} to grade section "${gradeSubject.gradeSection.grade.name}-${gradeSubject.gradeSection.section}"`,
      metadata: {
        gradeSectionId,
        subjectId,
        subjectName: gradeSubject.subject.name,
        subjectCode: gradeSubject.subject.code,
        gradeName: gradeSubject.gradeSection.grade.name,
        gradeId: gradeSubject.gradeSection.grade.id,
        section: gradeSubject.gradeSection.section,
      },
    });

    return {
      id: gradeSubject.subject.id,
      name: gradeSubject.subject.name,
      code: gradeSubject.subject.code,
    };
  } catch (error) {
    const auth = await getAuthOrRedirect();
    await logFailure("UPDATE", "Grade", {
      userId: auth.user.id,
      userEmail: auth.user.email,
      details: `Failed to add subject to grade section: ${error instanceof Error ? error.message : "Unknown error"}`,
    });
    throw error;
  }
}

