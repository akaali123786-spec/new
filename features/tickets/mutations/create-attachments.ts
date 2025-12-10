"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";
import { s3 } from "@/lib/aws/s3";
import { PutObjectCommand } from "@aws-sdk/client-s3";
import { generateS3Key } from "@/utils/generate-s3-key";
import { ACCEPTED_FILE_TYPES, MAX_FILE_SIZE } from "@/lib/constants";

type CreateAttachmentsParams = {
  ticketId: string;
  commentId?: string;
  historyId?: string;
  formData: FormData;
  uploadedByStaffId?: string;
  uploadedByStudentId?: string;
};

export async function createAttachments({
  ticketId,
  commentId,
  historyId,
  formData,
  uploadedByStaffId,
  uploadedByStudentId,
}: CreateAttachmentsParams): Promise<{ ok: true } | { ok: false; message: string }> {
  try {
    // Check if S3 bucket is configured
    if (!process.env.AWS_S3_BUCKET_NAME) {
      return {
        ok: false,
        message: "AWS S3 bucket is not configured. Please set AWS_S3_BUCKET_NAME environment variable.",
      };
    }

    // Get the ticket to verify it exists
    const ticket = await prisma.ticket.findUnique({
      where: { id: ticketId },
    });

    if (!ticket) {
      return { ok: false, message: "Ticket not found" };
    }

    // If commentId is provided, verify the comment exists and belongs to the ticket
    if (commentId) {
      const comment = await prisma.ticketComment.findFirst({
        where: {
          id: commentId,
          ticketId: ticketId,
        },
      });

      if (!comment) {
        return { ok: false, message: "Comment not found or does not belong to this ticket" };
      }
    }

    // If historyId is provided, verify the history entry exists and belongs to the ticket
    if (historyId) {
      const history = await prisma.ticketHistory.findFirst({
        where: {
          id: historyId,
          ticketId: ticketId,
        },
      });

      if (!history) {
        return { ok: false, message: "History entry not found or does not belong to this ticket" };
      }
    }

    // Parse and validate files
    const fileList = formData.getAll("files") as File[];

    // Validate files individually to provide better error messages
    const validationErrors: string[] = [];

    if (fileList.length === 0) {
      return {
        ok: false,
        message: "No files selected. Please select at least one file to upload.",
      };
    }

    fileList.forEach((file) => {
      const fileSizeMB = file.size / (1024 * 1024);

      if (fileSizeMB > MAX_FILE_SIZE) {
        validationErrors.push(
          `"${file.name}": File size is ${fileSizeMB.toFixed(2)}MB, which exceeds the maximum allowed size of ${MAX_FILE_SIZE}MB`
        );
      }

      if (!ACCEPTED_FILE_TYPES.some((type) => type === file.type)) {
        validationErrors.push(
          `"${file.name}": File type "${file.type || "unknown"}" is not supported. Accepted types: PDF, DOC, DOCX, XLS, XLSX, PPT, PPTX, Images, ZIP`
        );
      }
    });

    if (validationErrors.length > 0) {
      return {
        ok: false,
        message: validationErrors.join(". "),
      };
    }

    // Filter out empty files
    const files = fileList.filter((file) => file.size > 0);

    // Process each file
    const uploadErrors: string[] = [];
    const uploadedFiles: string[] = [];

    for (const file of files) {
      let attachment: { id: string } | null = null;
      try {
        const buffer = Buffer.from(await file.arrayBuffer());

        // Create database record first (needed for S3 key generation)
        attachment = await prisma.attachment.create({
          data: {
            name: file.name,
            s3Key: "", // Will be updated after S3 upload
            url: "", // Will be updated after S3 upload
            mimeType: file.type,
            fileSize: file.size,
            ticketId: commentId || historyId ? null : ticketId,
            ticketCommentId: commentId || null,
            ticketHistoryId: historyId || null,
            uploadedByStaffId: uploadedByStaffId || null,
            uploadedByStudentId: uploadedByStudentId || null,
          },
        });

        // Generate S3 key
        const s3Key = generateS3Key({
          ticketId: ticketId,
          filename: file.name,
          attachmentId: attachment.id,
          commentId: commentId,
          historyId: historyId,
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
        await prisma.attachment.update({
          where: { id: attachment.id },
          data: {
            s3Key: s3Key,
            url: s3Url,
          },
        });

        uploadedFiles.push(file.name);
      } catch (fileError) {
        console.error(`Error uploading file ${file.name}:`, fileError);

        // If DB record was created but S3 upload failed, delete the DB record
        if (attachment) {
          try {
            await prisma.attachment.delete({ where: { id: attachment.id } });
          } catch (deleteError) {
            console.error(`Error deleting attachment record for ${file.name}:`, deleteError);
            uploadErrors.push(
              `"${file.name}": Upload failed and cleanup failed. Please contact support.`
            );
          }
        }

        uploadErrors.push(
          `"${file.name}": ${fileError instanceof Error ? fileError.message : "Upload failed"}`
        );
      }
    }

    // If some files failed, return error but mention successful ones
    if (uploadErrors.length > 0) {
      let errorMessage = uploadErrors.join(". ");
      if (uploadedFiles.length > 0) {
        errorMessage += ` Note: ${uploadedFiles.length} file(s) were successfully uploaded: ${uploadedFiles.join(", ")}`;
      }
      return {
        ok: false,
        message: errorMessage,
      };
    }

    // Revalidate relevant paths
    revalidatePath(`/tickets/${ticketId}`);
    revalidatePath(`/admin/tickets`);
    if (commentId) {
      revalidatePath(`/tickets/${ticketId}/comments`);
    }

    return { ok: true };
  } catch (error) {
    console.error("Error creating attachments:", error);
    return {
      ok: false,
      message: error instanceof Error ? error.message : "Failed to upload attachments",
    };
  }
}

