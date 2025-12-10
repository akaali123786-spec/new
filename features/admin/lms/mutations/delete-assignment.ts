"use server";

import { db } from "@/lib/db";
import { getAuthOrRedirect } from "@/features/auth/queries/get-auth-or-redirect";
import { logSuccess, logFailure } from "@/lib/audit/log-audit-event";

export async function deleteAssignment(assignmentId: string) {
  const auth = await getAuthOrRedirect();

  try {
    // Get assignment details before deletion for logging
    const assignment = await db.assignment.findUnique({
      where: { id: assignmentId },
      select: { id: true, title: true },
    });

    await db.assignment.delete({
      where: {
        id: assignmentId,
      },
    });

    await logSuccess("DELETE", "Assignment", {
      userId: auth.user.id,
      userEmail: auth.user.email,
      details: `Deleted assignment "${assignment?.title || assignmentId}"`,
      metadata: { assignmentId, title: assignment?.title, assignmentType: assignment?.assignmentType },
    });

    return { success: true };
  } catch (error) {
    await logFailure("DELETE", "Assignment", {
      userId: auth.user.id,
      userEmail: auth.user.email,
      details: `Failed to delete assignment (ID: ${assignmentId}): ${error instanceof Error ? error.message : "Unknown error"}`,
    });
    throw error;
  }
}




