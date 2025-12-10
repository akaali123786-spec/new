"use server";

import { db } from "@/lib/db";
import { getAuthOrRedirect } from "@/features/auth/queries/get-auth-or-redirect";
import { s3 } from "@/lib/aws/s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { GetObjectCommand } from "@aws-sdk/client-s3";

/**
 * Get content by ID
 * Tries to find as Assignment first, then as Resource
 */
export async function getContentById(contentId: string) {
  try {
    const auth = await getAuthOrRedirect();
    if (!auth || !auth.user) {
      return null;
    }

    if (!contentId || contentId.trim() === "") {
      return null;
    }

    // Try to find as Assignment first
    let assignment = await db.assignment.findUnique({
      where: { id: contentId },
    });

    // If found, fetch lesson separately to avoid relationship issues
    let lessonData = null;
    if (assignment) {
      try {
        lessonData = await db.lesson.findUnique({
          where: { id: assignment.lessonId },
          select: { id: true, title: true },
        });
      } catch (lessonError) {
        // Lesson fetch failed, continue without lesson data
      }
    }

    // Fetch attachments separately to avoid type issues
    let assignmentAttachments: any[] = [];
    if (assignment) {
      try {
        const rawAttachments = await db.$queryRaw`
          SELECT * FROM attachments 
          WHERE assignment_id = ${assignment.id}
          ORDER BY created_at DESC
        ` as any[];

        // Generate signed URLs for each attachment
        assignmentAttachments = await Promise.all(
          rawAttachments.map(async (att: any) => {
            let signedUrl = att.url;
            if (att.s3_key && process.env.AWS_S3_BUCKET_NAME) {
              try {
                signedUrl = await getSignedUrl(
                  s3,
                  new GetObjectCommand({
                    Bucket: process.env.AWS_S3_BUCKET_NAME,
                    Key: att.s3_key,
                  }),
                  { expiresIn: 3600 } // 1 hour
                );
              } catch (urlError) {
                // Fall back to stored URL if signed URL generation fails
              }
            }
            return {
              ...att,
              url: signedUrl,
            };
          })
        );
      } catch (error) {
        // If the column doesn't exist yet, return empty array
        assignmentAttachments = [];
      }
    }

    if (assignment) {
      // Determine contentType from assignmentType
      let contentType = "assignment";
      if (assignment.assignmentType === "HOMEWORK") {
        contentType = "homework";
      } else if (assignment.assignmentType === "EXAM") {
        contentType = "exam";
      } else if (assignment.assignmentType === "TEST") {
        contentType = "assignment";
      }

      return {
        id: assignment.id,
        title: assignment.title,
        description: assignment.description || null,
        contentType: contentType,
        isPublished: true,
        isGradeable: true,
        maxPoints: assignment.maxMarks ? Number(assignment.maxMarks) : null,
        dueDate: assignment.dueDate ? assignment.dueDate.toISOString() : null,
        url: null,
        duration: null,
        createdAt: assignment.createdAt.toISOString(),
        updatedAt: assignment.updatedAt.toISOString(),
        module: {
          id: assignment.lessonId,
          name: lessonData?.title || "",
        },
        attachments: assignmentAttachments.map((att: any) => ({
          id: att.id,
          name: att.name,
          fileName: att.name,
          fileSize: att.file_size || att.fileSize,
          fileType: att.mime_type || att.mimeType,
          url: att.url,
          createdAt: (att.created_at || att.createdAt) ? new Date(att.created_at || att.createdAt).toISOString() : new Date().toISOString(),
        })),
      };
    }

    // Try to find as Resource
    let resource = await db.resource.findUnique({
      where: { id: contentId },
    });

    // If found, fetch lesson separately to avoid relationship issues
    let resourceLessonData = null;
    if (resource) {
      try {
        resourceLessonData = await db.lesson.findUnique({
          where: { id: resource.lessonId },
          select: { id: true, title: true },
        });
      } catch (lessonError) {
        // Lesson fetch failed, continue without lesson data
      }
    }

    // Fetch attachments separately to avoid type issues
    let resourceAttachments: any[] = [];
    if (resource) {
      try {
        const rawAttachments = await db.$queryRaw`
          SELECT * FROM attachments 
          WHERE resource_id = ${resource.id}
          ORDER BY created_at DESC
        ` as any[];

        // Generate signed URLs for each attachment
        resourceAttachments = await Promise.all(
          rawAttachments.map(async (att: any) => {
            let signedUrl = att.url;
            if (att.s3_key && process.env.AWS_S3_BUCKET_NAME) {
              try {
                signedUrl = await getSignedUrl(
                  s3,
                  new GetObjectCommand({
                    Bucket: process.env.AWS_S3_BUCKET_NAME,
                    Key: att.s3_key,
                  }),
                  { expiresIn: 3600 } // 1 hour
                );
              } catch (urlError) {
                // Fall back to stored URL if signed URL generation fails
              }
            }
            return {
              ...att,
              url: signedUrl,
            };
          })
        );
      } catch (error) {
        // If the column doesn't exist yet, return empty array
        resourceAttachments = [];
      }
    }

    if (resource) {
      // Determine contentType from resourceType or default
      let contentType = "resource";
      // We can't determine the exact content type from resource alone,
      // but we can try to infer from title or use a default
      // For now, we'll use a generic approach
      if (resource.resourceType === "VIDEO") {
        contentType = "video";
      } else if (resource.resourceType === "DOCUMENT") {
        contentType = "lecture"; // Default for documents
      } else if (resource.resourceType === "LINK") {
        contentType = "resource";
      }

      return {
        id: resource.id,
        title: resource.title,
        description: resource.description || null,
        contentType: contentType,
        isPublished: true,
        isGradeable: false,
        maxPoints: null,
        dueDate: null,
        url: resource.url || null,
        duration: null,
        createdAt: resource.createdAt.toISOString(),
        updatedAt: resource.updatedAt.toISOString(),
        module: {
          id: resource.lessonId,
          name: resourceLessonData?.title || "",
        },
        attachments: resourceAttachments.map((att: any) => ({
          id: att.id,
          name: att.name,
          fileName: att.name,
          fileSize: att.file_size || att.fileSize,
          fileType: att.mime_type || att.mimeType,
          url: att.url,
          createdAt: (att.created_at || att.createdAt) ? new Date(att.created_at || att.createdAt).toISOString() : new Date().toISOString(),
        })),
      };
    }

    // Content not found
    return null;
  } catch (error) {
    return null;
  }
}

