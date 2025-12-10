"use server";

import { db } from "@/lib/db";
import { getAuthOrRedirect } from "@/features/auth/queries/get-auth-or-redirect";
import { logSuccess, logFailure } from "@/lib/audit/log-audit-event";

export async function deleteAnnouncement(announcementId: string) {
  const auth = await getAuthOrRedirect();

  try {
    // Get announcement details before deletion for logging
    const announcement = await db.announcement.findUnique({
      where: { id: announcementId },
      select: { id: true, title: true },
    });

    await db.announcement.delete({
      where: {
        id: announcementId,
      },
    });

    await logSuccess("DELETE", "Announcement", {
      userId: auth.user.id,
      userEmail: auth.user.email,
      details: `Deleted announcement "${announcement?.title || announcementId}"`,
      metadata: { announcementId, title: announcement?.title },
    });

    return { success: true };
  } catch (error) {
    await logFailure("DELETE", "Announcement", {
      userId: auth.user.id,
      userEmail: auth.user.email,
      details: `Failed to delete announcement (ID: ${announcementId}): ${error instanceof Error ? error.message : "Unknown error"}`,
    });
    throw error;
  }
}




