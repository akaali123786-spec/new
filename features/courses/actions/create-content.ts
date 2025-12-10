"use server";

import { db } from "@/lib/db";
import { getAuthOrRedirect } from "@/features/auth/queries/get-auth-or-redirect";

/**
 * Create new content for a course module (lesson)
 * Creates either an Assignment or Resource based on contentType
 */
export async function createContent(
  courseId: string,
  data: {
    moduleId: string; // This is actually lessonId
    contentType: string;
    title?: string;
    description?: string;
    content?: string;
    isPublished?: boolean;
    order?: number;
    maxPoints?: number;
    dueDate?: Date;
    isGradeable?: boolean;
  }
) {
  try {
    await getAuthOrRedirect();
    
    const lessonId = data.moduleId;

    // Get lesson to retrieve gradeSubjectId and academicYearId
    const lesson = await db.lesson.findUnique({
      where: { id: lessonId },
      select: { gradeSubjectId: true, academicYearId: true },
    });

    if (!lesson) {
      return {
        success: false,
        error: "Lesson not found",
      };
    }

    // Map content types to database models
    const assignmentTypes = ["homework", "assignment", "exam"];
    const resourceTypes = ["lecture", "reading", "project"];

    if (assignmentTypes.includes(data.contentType)) {
      // Create an Assignment
      let assignmentType: "HOMEWORK" | "TEST" | "EXAM" = "HOMEWORK";
      if (data.contentType === "homework") {
        assignmentType = "HOMEWORK";
      } else if (data.contentType === "exam") {
        assignmentType = "EXAM";
      } else if (data.contentType === "assignment") {
        assignmentType = "TEST";
      }

      const assignment = await db.assignment.create({
        data: {
          gradeSubjectId: lesson.gradeSubjectId,
          academicYearId: lesson.academicYearId,
          lessonId: lessonId,
          title: data.title || `${data.contentType.charAt(0).toUpperCase() + data.contentType.slice(1)} - ${new Date().toLocaleDateString()}`,
          description: data.description,
          assignmentType: assignmentType,
          maxMarks: data.maxPoints ? data.maxPoints : null,
          dueDate: data.dueDate || null,
          assignedDate: new Date(),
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
          id: assignment.id,
          moduleId: lessonId,
          title: assignment.title,
        contentType: data.contentType,
          description: assignment.description || null,
          content: null,
          isPublished: true, // Assignments are published by default
          order: 0,
          maxPoints: assignment.maxMarks ? Number(assignment.maxMarks) : null,
          dueDate: assignment.dueDate ? assignment.dueDate.toISOString() : null,
          isGradeable: true, // Assignments are gradeable
          createdAt: assignment.createdAt.toISOString(),
          module: {
            id: lessonId,
          },
        },
      };
    } else if (resourceTypes.includes(data.contentType)) {
      // Create a Resource
      let resourceType = "DOCUMENT";
      if (data.contentType === "lecture") {
        resourceType = "DOCUMENT";
      } else if (data.contentType === "reading") {
        resourceType = "DOCUMENT";
      } else if (data.contentType === "project") {
        resourceType = "DOCUMENT";
      }

      const resource = await db.resource.create({
        data: {
          gradeSubjectId: lesson.gradeSubjectId,
          academicYearId: lesson.academicYearId,
          lessonId: lessonId,
          title: data.title || `${data.contentType.charAt(0).toUpperCase() + data.contentType.slice(1)} - ${new Date().toLocaleDateString()}`,
          description: data.description,
          resourceType: resourceType,
          url: null,
          s3Key: null,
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
          id: resource.id,
          moduleId: lessonId,
          title: resource.title,
          contentType: data.contentType,
          description: resource.description || null,
          content: null,
          isPublished: true, // Resources are published by default
          order: 0,
          maxPoints: null,
          dueDate: null,
          isGradeable: false, // Resources are not gradeable
          createdAt: resource.createdAt.toISOString(),
          module: {
            id: lessonId,
          },
        },
      };
    } else {
      return {
        success: false,
        error: `Unsupported content type: ${data.contentType}`,
      };
    }
  } catch (error) {
    console.error("Error creating content:", error);
    return { 
      success: false, 
      error: error instanceof Error ? error.message : "Failed to create content",
    };
  }
}

