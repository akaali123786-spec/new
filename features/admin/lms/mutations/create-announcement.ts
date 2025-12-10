"use server";

import { db } from "@/lib/db";
import { getAuthOrRedirect } from "@/features/auth/queries/get-auth-or-redirect";
import { getActiveAcademicYear } from "@/features/admin/academic-year/queries/get-active-academic-year";
import { getAuth } from "@/features/auth/queries/get-auth";
import { logSuccess, logFailure } from "@/lib/audit/log-audit-event";

type CreateAnnouncementInput = {
  gradeSubjectId: string;
  title: string;
  content: string;
  isPinned?: boolean;
};

export async function createAnnouncement(input: CreateAnnouncementInput) {
  await getAuthOrRedirect();
  const academicYear = await getActiveAcademicYear();
  
  const auth = await getAuth();
  if (!auth.user) {
    throw new Error("Unauthorized");
  }

  const user = await db.user.findUnique({
    where: { id: auth.user.id },
    select: { staffId: true },
  });

  try {
    const announcement = await db.announcement.create({
      data: {
        gradeSubjectId: input.gradeSubjectId,
        academicYearId: academicYear.id,
        title: input.title,
        content: input.content,
        isPinned: input.isPinned ?? false,
        createdBy: user?.staffId || null,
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

    await logSuccess("CREATE", "Announcement", {
      userId: auth.user.id,
      userEmail: auth.user.email,
      details: `Created announcement "${announcement.title}"${announcement.isPinned ? " (pinned)" : ""} for grade section "${announcement.gradeSubject.gradeSection.grade.name}-${announcement.gradeSubject.gradeSection.section || ""}" in subject "${announcement.gradeSubject.subject.name}"`,
      metadata: {
        announcementId: announcement.id,
        title: announcement.title,
        gradeSubjectId: input.gradeSubjectId,
        gradeName: announcement.gradeSubject.gradeSection.grade.name,
        section: announcement.gradeSubject.gradeSection.section,
        subjectName: announcement.gradeSubject.subject.name,
        isPinned: announcement.isPinned,
      },
    });

    return announcement;
  } catch (error) {
    await logFailure("CREATE", "Announcement", {
      userId: auth.user.id,
      userEmail: auth.user.email,
      details: `Failed to create announcement: ${error instanceof Error ? error.message : "Unknown error"}`,
    });
    throw error;
  }
}




