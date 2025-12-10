"use server";

import { getAuthOrRedirect } from "@/features/auth/queries/get-auth-or-redirect";

/**
 * Create a new announcement for a course
 * Dummy implementation for now
 */
export async function createAnnouncement(
  courseId: string,
  data: {
    title: string;
    content: string;
    isPinned?: boolean;
  }
) {
  try {
    await getAuthOrRedirect();
    
    // Dummy implementation - return success with dummy announcement
    return { 
      success: true, 
      announcement: {
        id: `announcement-${Date.now()}`,
        courseId,
        title: data.title,
        content: data.content,
        isPinned: data.isPinned || false,
        createdAt: new Date().toISOString(),
      }
    };
  } catch (error) {
    console.error("Error creating announcement:", error);
    return { 
      success: false, 
      error: error instanceof Error ? error.message : "Failed to create announcement" 
    };
  }
}

