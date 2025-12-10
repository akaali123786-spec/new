"use server";

import { db } from "@/lib/db";
import { getAuthOrRedirect } from "@/features/auth/queries/get-auth-or-redirect";
import { logSuccess, logFailure } from "@/lib/audit/log-audit-event";

export async function deleteLesson(lessonId: string) {
  const auth = await getAuthOrRedirect();

  try {
    // Get lesson details before deletion for logging
    const lesson = await db.lesson.findUnique({
      where: { id: lessonId },
      select: { id: true, title: true },
    });

    await db.lesson.delete({
      where: {
        id: lessonId,
      },
    });

    await logSuccess("DELETE", "Lesson", {
      userId: auth.user.id,
      userEmail: auth.user.email,
      details: `Deleted lesson "${lesson?.title || lessonId}"`,
      metadata: { lessonId, title: lesson?.title },
    });

    return { success: true };
  } catch (error) {
    await logFailure("DELETE", "Lesson", {
      userId: auth.user.id,
      userEmail: auth.user.email,
      details: `Failed to delete lesson (ID: ${lessonId}): ${error instanceof Error ? error.message : "Unknown error"}`,
    });
    throw error;
  }
}




