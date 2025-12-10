"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";
import { s3 } from "@/lib/aws/s3";
import { PutObjectCommand, DeleteObjectCommand } from "@aws-sdk/client-s3";
import { generateS3Key } from "@/utils/generate-s3-key";
import { MAX_FILE_SIZE } from "@/lib/constants";
import { isAdmin } from "@/features/auth/queries/is-admin";
import { logSuccess, logFailure } from "@/lib/audit/log-audit-event";
import { getAuthOrRedirect } from "@/features/auth/queries/get-auth-or-redirect";

// Only image types allowed for event banner
const ACCEPTED_IMAGE_TYPES = [
  "image/jpeg",
  "image/jpg",
  "image/png",
  "image/gif",
  "image/webp",
];

type UpdateEventParams = {
  eventId: string;
  title: string;
  description?: string;
  startDate: Date;
  endDate?: Date;
  location?: string;
  bannerFile?: File;
  removeBanner?: boolean;
};

export async function updateEvent({
  eventId,
  title,
  description,
  startDate,
  endDate,
  location,
  bannerFile,
  removeBanner = false,
}: UpdateEventParams): Promise<{ ok: true } | { ok: false; message: string }> {
  try {
    // Check admin access
    await isAdmin();

    // Check if event exists
    const existingEvent = await prisma.events.findUnique({
      where: { id: eventId },
    });

    if (!existingEvent) {
      return {
        ok: false,
        message: "Event not found",
      };
    }

    // Check if S3 bucket is configured (only needed if uploading banner)
    if (bannerFile && !process.env.AWS_S3_BUCKET_NAME) {
      return {
        ok: false,
        message: "AWS S3 bucket is not configured. Please set AWS_S3_BUCKET_NAME environment variable.",
      };
    }

    // Validate banner file if provided
    if (bannerFile) {
      const fileSizeMB = bannerFile.size / (1024 * 1024);

      if (fileSizeMB > MAX_FILE_SIZE) {
        return {
          ok: false,
          message: `Banner image size is ${fileSizeMB.toFixed(2)}MB, which exceeds the maximum allowed size of ${MAX_FILE_SIZE}MB`,
        };
      }

      if (!ACCEPTED_IMAGE_TYPES.includes(bannerFile.type)) {
        return {
          ok: false,
          message: `Banner image type "${bannerFile.type || "unknown"}" is not supported. Only image files (JPG, PNG, GIF, WEBP) are allowed.`,
        };
      }
    }

    // Handle banner removal or replacement
    let newS3Key = existingEvent.s3Key;

    if (removeBanner && existingEvent.s3Key) {
      // Delete old banner from S3
      if (process.env.AWS_S3_BUCKET_NAME) {
        try {
          await s3.send(
            new DeleteObjectCommand({
              Bucket: process.env.AWS_S3_BUCKET_NAME,
              Key: existingEvent.s3Key,
            })
          );
        } catch (deleteError) {
          console.error("Error deleting old banner:", deleteError);
          // Continue with update even if deletion fails
        }
      }
      newS3Key = null;
    } else if (bannerFile) {
      // Delete old banner if it exists
      if (existingEvent.s3Key && process.env.AWS_S3_BUCKET_NAME) {
        try {
          await s3.send(
            new DeleteObjectCommand({
              Bucket: process.env.AWS_S3_BUCKET_NAME,
              Key: existingEvent.s3Key,
            })
          );
        } catch (deleteError) {
          console.error("Error deleting old banner:", deleteError);
          // Continue with upload even if deletion fails
        }
      }

      // Upload new banner
      try {
        const buffer = Buffer.from(await bannerFile.arrayBuffer());

        // Generate S3 key for event banner
        const s3Key = generateS3Key({
          eventId: eventId,
          filename: bannerFile.name,
          isEventBanner: true,
        });

        // Upload to S3
        await s3.send(
          new PutObjectCommand({
            Bucket: process.env.AWS_S3_BUCKET_NAME!,
            Key: s3Key,
            Body: buffer,
            ContentType: bannerFile.type,
          })
        );

        newS3Key = s3Key;
      } catch (uploadError) {
        console.error("Error uploading banner image:", uploadError);
        return {
          ok: false,
          message: `Failed to upload banner image: ${uploadError instanceof Error ? uploadError.message : "Upload failed"}`,
        };
      }
    }

    // Update event
    await prisma.events.update({
      where: { id: eventId },
      data: {
        title,
        description: description || null,
        startDate,
        endDate: endDate || null,
        location: location || null,
        s3Key: newS3Key,
      },
    });

    // Revalidate relevant paths
    revalidatePath("/admin/events");
    revalidatePath(`/admin/events/${eventId}`);
    revalidatePath("/admin");

    try {
      const auth = await getAuthOrRedirect();
      await logSuccess("UPDATE", "Event", {
        userId: auth.user.id,
        userEmail: auth.user.email,
        details: `Updated event "${title}"${location ? ` at ${location}` : ""} - Start: ${startDate.toLocaleDateString()}${endDate ? `, End: ${endDate.toLocaleDateString()}` : ""}${bannerFile ? " (banner updated)" : removeBanner ? " (banner removed)" : ""}`,
        metadata: {
          eventId,
          title,
          description,
          startDate: startDate.toISOString(),
          endDate: endDate?.toISOString(),
          location,
          bannerUpdated: !!bannerFile || removeBanner,
        },
      });
    } catch (logError) {
      console.error("Failed to log event update:", logError);
    }

    return { ok: true };
  } catch (error) {
    console.error("Error updating event:", error);
    
    try {
      const auth = await getAuthOrRedirect();
      await logFailure("UPDATE", "Event", {
        userId: auth.user.id,
        userEmail: auth.user.email,
        details: `Failed to update event (ID: ${eventId}): ${error instanceof Error ? error.message : "Unknown error"}`,
      });
    } catch (logError) {
      console.error("Failed to log event update failure:", logError);
    }
    
    return {
      ok: false,
      message: error instanceof Error ? error.message : "Failed to update event",
    };
  }
}

