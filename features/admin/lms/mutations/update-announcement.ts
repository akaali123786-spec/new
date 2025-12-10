"use server";

import { db } from "@/lib/db";
import { getAuthOrRedirect } from "@/features/auth/queries/get-auth-or-redirect";
import { logSuccess, logFailure } from "@/lib/audit/log-audit-event";

type UpdateAnnouncementInput = {
  id: string;
  title?: string;
  content?: string;
  isPinned?: boolean;
};

export async function updateAnnouncement(input: UpdateAnnouncementInput) {
  const auth = await getAuthOrRedirect();

  try {
    const announcement = await db.announcement.update({
      where: {
        id: input.id,
      },
      data: {
        ...(input.title !== undefined && { title: input.title }),
        ...(input.content !== undefined && { content: input.content }),
        ...(input.isPinned !== undefined && { isPinned: input.isPinned }),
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

    await logSuccess("UPDATE", "Announcement", {
      userId: auth.user.id,
      userEmail: auth.user.email,
      details: `Updated announcement "${announcement.title}"${announcement.isPinned ? " (pinned)" : ""} for grade section "${announcement.gradeSubject.gradeSection.grade.name}-${announcement.gradeSubject.gradeSection.section || ""}" in subject "${announcement.gradeSubject.subject.name}"`,
      metadata: {
        announcementId: announcement.id,
        title: announcement.title,
        gradeName: announcement.gradeSubject.gradeSection.grade.name,
        section: announcement.gradeSubject.gradeSection.section,
        subjectName: announcement.gradeSubject.subject.name,
        changes: Object.keys(input).filter(key => key !== 'id'),
        isPinned: announcement.isPinned,
      },
    });

    return announcement;
  } catch (error) {
    await logFailure("UPDATE", "Announcement", {
      userId: auth.user.id,
      userEmail: auth.user.email,
      details: `Failed to update announcement (ID: ${input.id}): ${error instanceof Error ? error.message : "Unknown error"}`,
    });
    throw error;
  }
}




