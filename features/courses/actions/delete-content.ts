"use server";

import { db } from "@/lib/db";
import { getAuthOrRedirect } from "@/features/auth/queries/get-auth-or-redirect";

/**
 * Delete content from a course
 * Tries to delete as Assignment first, then as Resource
 */
export async function deleteContent(contentId: string) {
  try {
    await getAuthOrRedirect();
    
    // Try to find and delete as Assignment first
    const assignment = await db.assignment.findUnique({
      where: { id: contentId },
    });

    if (assignment) {
      await db.assignment.delete({
        where: { id: contentId },
      });
      return { success: true };
    }

    // Try to find and delete as Resource
    const resource = await db.resource.findUnique({
      where: { id: contentId },
    });

    if (resource) {
      await db.resource.delete({
        where: { id: contentId },
      });
    return { success: true };
    }

    // Content not found
    return {
      success: false,
      error: "Content not found",
    };
  } catch (error) {
    console.error("Error deleting content:", error);
    return { 
      success: false, 
      error: error instanceof Error ? error.message : "Failed to delete content",
    };
  }
}

