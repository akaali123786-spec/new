"use server";

import { db } from "@/lib/db";
import { getAuthOrRedirect } from "@/features/auth/queries/get-auth-or-redirect";

/**
 * Delete a lesson (module) from a course
 */
export async function deleteModule(moduleId: string) {
  try {
    await getAuthOrRedirect();
    
    // Verify the lesson exists
    const lesson = await db.lesson.findUnique({
      where: { id: moduleId },
    });

    if (!lesson) {
      return {
        success: false,
        error: "Lesson not found",
      };
    }

    // Delete the lesson (cascade will handle resources and assignments)
    await db.lesson.delete({
      where: { id: moduleId },
    });

    return {
      success: true,
      error: undefined,
    };
  } catch (error) {
    console.error("Error deleting lesson:", error);
    return { 
      success: false, 
      error: error instanceof Error ? error.message : "Failed to delete lesson",
    };
  }
}

