"use server";

import { getAuthOrRedirect } from "@/features/auth/queries/get-auth-or-redirect";

/**
 * Get attendance sessions for a course
 * Dummy implementation for now
 */
export async function getAttendanceSessions(courseId: string) {
  try {
    await getAuthOrRedirect();
    
    // Dummy implementation - return empty array
    return [];
  } catch (error) {
    console.error("Error fetching attendance sessions:", error);
    return [];
  }
}

