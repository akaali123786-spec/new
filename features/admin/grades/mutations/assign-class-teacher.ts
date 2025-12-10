"use server";

import { db } from "@/lib/db";
import { getAuthOrRedirect } from "@/features/auth/queries/get-auth-or-redirect";
import { isAdmin } from "@/features/auth/queries/is-admin";
import { logSuccess, logFailure } from "@/lib/audit/log-audit-event";

export async function assignClassTeacher(gradeSectionId: string, teacherId: string | null) {
  await isAdmin();
  
  try {
    const auth = await getAuthOrRedirect();
    const gradeSection = await db.gradeSection.update({
      where: { id: gradeSectionId },
      data: {
        classTeacherId: teacherId,
      },
      include: {
        grade: {
          select: {
            id: true,
            name: true,
          },
        },
        classTeacher: {
          select: {
            id: true,
            name: true,
            email: true,
            phone: true,
            pictures3Key: true,
          },
        },
      },
    });

    await logSuccess("UPDATE", "GradeSection", {
      userId: auth.user.id,
      userEmail: auth.user.email,
      details: teacherId
        ? `Assigned class teacher "${gradeSection.classTeacher?.name || teacherId}" (${gradeSection.classTeacher?.email || "N/A"}) to grade section "${gradeSection.grade.name}-${gradeSection.section}"`
        : `Removed class teacher from grade section "${gradeSection.grade.name}-${gradeSection.section}"`,
      metadata: {
        gradeSectionId,
        gradeName: gradeSection.grade.name,
        gradeId: gradeSection.grade.id,
        section: gradeSection.section,
        teacherId,
        teacherName: gradeSection.classTeacher?.name,
        teacherEmail: gradeSection.classTeacher?.email,
      },
    });

    return {
      id: gradeSection.id,
      section: gradeSection.section,
      gradeName: gradeSection.grade.name,
      classTeacher: gradeSection.classTeacher
        ? {
            id: gradeSection.classTeacher.id,
            name: gradeSection.classTeacher.name,
            email: gradeSection.classTeacher.email,
            phone: gradeSection.classTeacher.phone,
            picture: gradeSection.classTeacher.pictures3Key,
          }
        : null,
    };
  } catch (error) {
    const auth = await getAuthOrRedirect();
    await logFailure("UPDATE", "GradeSection", {
      userId: auth.user.id,
      userEmail: auth.user.email,
      details: `Failed to assign class teacher: ${error instanceof Error ? error.message : "Unknown error"}`,
    });
    throw error;
  }
}

