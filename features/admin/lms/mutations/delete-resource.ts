"use server";

import { db } from "@/lib/db";
import { getAuthOrRedirect } from "@/features/auth/queries/get-auth-or-redirect";
import { logSuccess, logFailure } from "@/lib/audit/log-audit-event";

export async function deleteResource(resourceId: string) {
  const auth = await getAuthOrRedirect();

  try {
    // Get resource details before deletion for logging
    const resource = await db.resource.findUnique({
      where: { id: resourceId },
      select: { id: true, title: true },
    });

    await db.resource.delete({
      where: {
        id: resourceId,
      },
    });

    await logSuccess("DELETE", "Resource", {
      userId: auth.user.id,
      userEmail: auth.user.email,
      details: `Deleted resource "${resource?.title || resourceId}"`,
      metadata: { resourceId, title: resource?.title, resourceType: resource?.resourceType },
    });

    return { success: true };
  } catch (error) {
    await logFailure("DELETE", "Resource", {
      userId: auth.user.id,
      userEmail: auth.user.email,
      details: `Failed to delete resource (ID: ${resourceId}): ${error instanceof Error ? error.message : "Unknown error"}`,
    });
    throw error;
  }
}




