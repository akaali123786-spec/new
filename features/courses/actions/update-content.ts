"use server";

import { db } from "@/lib/db";
import { getAuthOrRedirect } from "@/features/auth/queries/get-auth-or-redirect";

/**
 * Update existing content
 * Tries to update as Assignment first, then as Resource
 */
export async function updateContent(
  contentId: string,
  data: {
    title?: string;
    contentType?: string;
    description?: string;
    content?: string;
    isPublished?: boolean;
    order?: number;
    maxPoints?: number;
    dueDate?: Date | string;
    isGradeable?: boolean;
    notifyParents?: boolean;
    moduleId?: string | null;
    url?: string;
    duration?: number;
  }
) {
  try {
    await getAuthOrRedirect();
    
    // Try to find as Assignment first
    const assignment = await db.assignment.findUnique({
      where: { id: contentId },
    });

    if (assignment) {
      // Map contentType to assignmentType if provided
      let assignmentType: "HOMEWORK" | "TEST" | "EXAM" | undefined = undefined;
      if (data.contentType) {
        if (data.contentType === "homework") {
          assignmentType = "HOMEWORK";
        } else if (data.contentType === "exam") {
          assignmentType = "EXAM";
        } else if (data.contentType === "assignment") {
          assignmentType = "TEST";
        }
      }

      // Convert dueDate string to Date if needed
      let dueDate: Date | null | undefined = data.dueDate;
      if (typeof data.dueDate === "string") {
        dueDate = data.dueDate ? new Date(data.dueDate) : null;
      }

      const updated = await db.assignment.update({
        where: { id: contentId },
        data: {
          ...(data.title !== undefined && { title: data.title }),
          ...(data.description !== undefined && { description: data.description }),
          ...(assignmentType !== undefined && { assignmentType }),
          ...(data.maxPoints !== undefined && { maxMarks: data.maxPoints }),
          ...(dueDate !== undefined && { dueDate }),
        },
        include: {
          lesson: {
            select: {
              id: true,
              title: true,
            },
          },
        },
      });

      return {
        success: true,
        content: {
          id: updated.id,
          title: updated.title,
          description: updated.description || null,
          contentType: data.contentType || (assignment.assignmentType === "HOMEWORK" ? "homework" : assignment.assignmentType === "EXAM" ? "exam" : "assignment"),
          isPublished: true,
          isGradeable: true,
          maxPoints: updated.maxMarks ? Number(updated.maxMarks) : null,
          dueDate: updated.dueDate ? updated.dueDate.toISOString() : null,
          updatedAt: updated.updatedAt.toISOString(),
        },
      };
    }

    // Try to find as Resource
    const resource = await db.resource.findUnique({
      where: { id: contentId },
    });

    if (resource) {
      const updated = await db.resource.update({
        where: { id: contentId },
        data: {
          ...(data.title !== undefined && { title: data.title }),
          ...(data.description !== undefined && { description: data.description }),
          ...(data.url !== undefined && { url: data.url }),
        },
        include: {
          lesson: {
            select: {
              id: true,
              title: true,
            },
          },
        },
      });

    return { 
      success: true, 
      content: {
          id: updated.id,
          title: updated.title,
          description: updated.description || null,
          contentType: data.contentType || (updated.resourceType === "VIDEO" ? "video" : updated.resourceType === "DOCUMENT" ? "lecture" : "resource"),
          isPublished: true,
          isGradeable: false,
          maxPoints: null,
          dueDate: null,
          url: updated.url || null,
          updatedAt: updated.updatedAt.toISOString(),
        },
      };
    }

    // Content not found
    return {
      success: false,
      error: "Content not found",
    };
  } catch (error) {
    console.error("Error updating content:", error);
    return { 
      success: false, 
      error: error instanceof Error ? error.message : "Failed to update content",
    };
  }
}

