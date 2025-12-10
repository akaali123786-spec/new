"use server";

import { db } from "@/lib/db";
import { s3 } from "@/lib/aws/s3";
import { PutObjectCommand, DeleteObjectCommand } from "@aws-sdk/client-s3";
import { getAuthOrRedirect } from "@/features/auth/queries/get-auth-or-redirect";
import { isAdmin } from "@/features/auth/queries/is-admin";
import { generateS3Key } from "@/utils/generate-s3-key";
import { ACCEPTED_FILE_TYPES, MAX_FILE_SIZE } from "@/lib/constants";
import { DocumentType } from "@prisma/client";

export async function uploadAdmissionFile(
  studentId: string,
  file: File,
  documentType?: DocumentType,
  replaceFileId?: string
): Promise<{ success: true; fileId: string } | { success: false; error: string }> {
  try {
    // Check admin access
    await isAdmin();

    if (!studentId) {
      return {
        success: false,
        error: "Student ID is required",
      };
    }

    // Verify student exists
    const student = await db.student.findUnique({
      where: { id: studentId },
      select: { id: true },
    });

    if (!student) {
      return {
        success: false,
        error: "Student not found",
      };
    }

    // Check if S3 bucket is configured
    if (!process.env.AWS_S3_BUCKET_NAME) {
      return {
        success: false,
        error: "AWS S3 bucket is not configured. Please set AWS_S3_BUCKET_NAME environment variable.",
      };
    }

    // Validate file
    const fileSizeMB = file.size / (1024 * 1024);
    if (fileSizeMB > MAX_FILE_SIZE) {
      return {
        success: false,
        error: `File size (${fileSizeMB.toFixed(2)}MB) exceeds maximum allowed size of ${MAX_FILE_SIZE}MB`,
      };
    }

    if (!ACCEPTED_FILE_TYPES.some((type) => type === file.type)) {
      return {
        success: false,
        error: `File type "${file.type || "unknown"}" is not supported. Accepted types: PDF, DOC, DOCX, XLS, XLSX, PPT, PPTX, images (JPG, PNG, GIF, WEBP), or ZIP files.`,
      };
    }

    // If replacing, delete old file first
    if (replaceFileId) {
      const oldFile = await db.admissionFile.findFirst({
        where: {
          id: replaceFileId,
          studentId: studentId,
        },
        select: { id: true, s3Key: true },
      });

      if (oldFile) {
        // Delete from S3
        if (oldFile.s3Key && process.env.AWS_S3_BUCKET_NAME) {
          try {
            await s3.send(
              new DeleteObjectCommand({
                Bucket: process.env.AWS_S3_BUCKET_NAME,
                Key: oldFile.s3Key,
              })
            );
          } catch (deleteError) {
            console.error("Error deleting old file from S3:", deleteError);
            // Continue with upload even if deletion fails
          }
        }

        // Delete from database
        await db.admissionFile.delete({
          where: { id: oldFile.id },
        });
      }
    }

    // Convert file to buffer
    const buffer = Buffer.from(await file.arrayBuffer());

    // Create database record first (needed for S3 key generation)
    const admissionFile = await db.admissionFile.create({
      data: {
        studentId: studentId,
        name: file.name,
        s3Key: "", // Will be updated after S3 upload
        size: file.size,
        mimeType: file.type,
        documentType: documentType || null,
      },
    });

    // Generate S3 key for admission file
    const s3Key = generateS3Key({
      studentId: studentId,
      filename: file.name,
      attachmentId: admissionFile.id,
      isAdmissionFile: true,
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

    // Update admission file with S3 key
    await db.admissionFile.update({
      where: { id: admissionFile.id },
      data: {
        s3Key: s3Key,
      },
    });

    return {
      success: true,
      fileId: admissionFile.id,
    };
  } catch (error) {
    console.error("Error uploading admission file:", error);
    return {
      success: false,
      error: error instanceof Error ? error.message : "Failed to upload file",
    };
  }
}

