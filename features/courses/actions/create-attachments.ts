"use server";

import { db } from "@/lib/db";
import { s3 } from "@/lib/aws/s3";
import { PutObjectCommand } from "@aws-sdk/client-s3";
import { getAuthOrRedirect } from "@/features/auth/queries/get-auth-or-redirect";
import { getCurrentUser } from "@/features/auth/queries/get-current-user";
import { generateS3Key } from "@/utils/generate-s3-key";
import { ACCEPTED_FILE_TYPES, MAX_FILE_SIZE } from "@/lib/constants";

/**
 * Create attachments for content (Assignment or Resource)
 */
export async function createAttachments(
  contentId: string,
  files: File[]
) {
  try {
    await getAuthOrRedirect();
    
    // Check if S3 bucket is configured
    if (!process.env.AWS_S3_BUCKET_NAME) {
      return {
        success: false,
        error: "AWS S3 bucket is not configured. Please set AWS_S3_BUCKET_NAME environment variable.",
      };
    }

    // Check if content exists as Assignment or Resource
    const assignment = await db.assignment.findUnique({
      where: { id: contentId },
      select: { id: true },
    });

    const resource = assignment 
      ? null 
      : await db.resource.findUnique({
          where: { id: contentId },
          select: { id: true },
        });

    if (!assignment && !resource) {
      return {
        success: false,
        error: "Content not found",
      };
    }

    // Get current user to find staff ID
    const auth = await getAuthOrRedirect();
    const user = await db.user.findUnique({
      where: { id: auth.user.id },
      select: { staffId: true },
    });

    if (!user) {
      return {
        success: false,
        error: "User not authenticated",
      };
    }

    // Validate files
    if (files.length === 0) {
      return {
        success: false,
        error: "No files selected. Please select at least one file to upload.",
      };
    }

    const validationErrors: string[] = [];
    files.forEach((file) => {
      const fileSizeMB = file.size / (1024 * 1024);
      if (fileSizeMB > MAX_FILE_SIZE) {
        validationErrors.push(
          `"${file.name}": File size (${fileSizeMB.toFixed(2)}MB) exceeds maximum allowed size of ${MAX_FILE_SIZE}MB`
        );
      }
      if (!ACCEPTED_FILE_TYPES.some((type) => type === file.type)) {
        validationErrors.push(
          `"${file.name}": File type "${file.type || "unknown"}" is not supported`
        );
      }
    });

    if (validationErrors.length > 0) {
      return {
        success: false,
        error: validationErrors.join(". "),
      };
    }

    const uploadedAttachments: any[] = [];

    for (const file of files) {
      let attachment: { id: string } | null = null;
      try {
        const buffer = Buffer.from(await file.arrayBuffer());

        // Create database record first (needed for S3 key generation)
        attachment = await db.attachment.create({
          data: {
            name: file.name,
            s3Key: "", // Will be updated after S3 upload
            url: "", // Will be updated after S3 upload
            mimeType: file.type,
      fileSize: file.size,
            assignmentId: assignment ? assignment.id : null,
            resourceId: resource ? resource.id : null,
            uploadedByStaffId: user.staffId || null,
          },
        });

        // Generate S3 key
        const s3Key = generateS3Key({
          assignmentId: assignment ? assignment.id : undefined,
          resourceId: resource ? resource.id : undefined,
          filename: file.name,
          attachmentId: attachment.id,
        });

        // Upload to S3
        await s3.send(
          new PutObjectCommand({
            Bucket: process.env.AWS_S3_BUCKET_NAME,
            Key: s3Key,
            Body: buffer,
            ContentType: file.type,
          })
        );

        // Update attachment with S3 key and URL
        const s3Url = `https://${process.env.AWS_S3_BUCKET_NAME}.s3.${process.env.AWS_REGION || "us-east-1"}.amazonaws.com/${s3Key}`;
        const updatedAttachment = await db.attachment.update({
          where: { id: attachment.id },
          data: {
            s3Key: s3Key,
            url: s3Url,
          },
        });

        uploadedAttachments.push({
          id: updatedAttachment.id,
          name: updatedAttachment.name,
          fileName: updatedAttachment.name,
          fileSize: updatedAttachment.fileSize,
          fileType: updatedAttachment.mimeType,
          url: updatedAttachment.url,
          createdAt: updatedAttachment.createdAt.toISOString(),
        });
      } catch (fileError) {
        // If attachment was created but upload failed, try to delete it
        if (attachment) {
          try {
            await db.attachment.delete({ where: { id: attachment.id } });
          } catch (deleteError) {
            // Failed to delete attachment record
          }
        }
        throw fileError;
      }
    }
    
    return { 
      success: true, 
      attachments: uploadedAttachments,
    };
  } catch (error) {
    return { 
      success: false, 
      error: error instanceof Error ? error.message : "Failed to create attachments",
    };
  }
}

