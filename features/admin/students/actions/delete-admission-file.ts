"use server";

import { db } from "@/lib/db";
import { s3 } from "@/lib/aws/s3";
import { DeleteObjectCommand } from "@aws-sdk/client-s3";
import { isAdmin } from "@/features/auth/queries/is-admin";

export async function deleteAdmissionFile(
  studentId: string,
  fileId: string
): Promise<{ success: true } | { success: false; error: string }> {
  try {
    // Check admin access
    await isAdmin();

    if (!studentId || !fileId) {
      return {
        success: false,
        error: "Student ID and File ID are required",
      };
    }

    // Verify file exists and belongs to student
    const admissionFile = await db.admissionFile.findFirst({
      where: {
        id: fileId,
        studentId: studentId,
      },
      select: { id: true, s3Key: true },
    });

    if (!admissionFile) {
      return {
        success: false,
        error: "File not found or does not belong to this student",
      };
    }

    // Delete from S3 if key exists
    if (admissionFile.s3Key && process.env.AWS_S3_BUCKET_NAME) {
      try {
        await s3.send(
          new DeleteObjectCommand({
            Bucket: process.env.AWS_S3_BUCKET_NAME,
            Key: admissionFile.s3Key,
          })
        );
      } catch (deleteError) {
        console.error("Error deleting file from S3:", deleteError);
        // Continue with database deletion even if S3 deletion fails
      }
    }

    // Delete from database
    await db.admissionFile.delete({
      where: { id: fileId },
    });

    return {
      success: true,
    };
  } catch (error) {
    console.error("Error deleting admission file:", error);
    return {
      success: false,
      error: error instanceof Error ? error.message : "Failed to delete file",
    };
  }
}










