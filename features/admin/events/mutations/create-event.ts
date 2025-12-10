"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";
import { s3 } from "@/lib/aws/s3";
import { PutObjectCommand } from "@aws-sdk/client-s3";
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

type CreateEventParams = {
  title: string;
  description?: string;
  startDate: Date;
  endDate?: Date;
  location?: string;
  bannerFile?: File;
};

export async function createEvent({
  title,
  description,
  startDate,
  endDate,
  location,
  bannerFile,
}: CreateEventParams): Promise<{ ok: true; eventId: string } | { ok: false; message: string }> {
  try {
    // Check admin access
    await isAdmin();

    // Check if S3 bucket is configured
    if (!process.env.AWS_S3_BUCKET_NAME) {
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

    // Create event first (without s3Key, will update after upload)
    const event = await prisma.events.create({
      data: {
        title,
        description: description || null,
        startDate,
        endDate: endDate || null,
        location: location || null,
        s3Key: null, // Will be updated after banner upload
      },
    });

    // Upload banner image if provided
    if (bannerFile) {
      try {
        const buffer = Buffer.from(await bannerFile.arrayBuffer());

        // Generate S3 key for event banner
        const s3Key = generateS3Key({
          eventId: event.id,
          filename: bannerFile.name,
          isEventBanner: true,
        });

        // Upload to S3
        await s3.send(
          new PutObjectCommand({
            Bucket: process.env.AWS_S3_BUCKET_NAME,
            Key: s3Key,
            Body: buffer,
            ContentType: bannerFile.type,
          })
        );

        // Update event with S3 key
        await prisma.events.update({
          where: { id: event.id },
          data: {
            s3Key: s3Key,
          },
        });
      } catch (uploadError) {
        console.error("Error uploading banner image:", uploadError);
        // Delete the event if banner upload fails
        await prisma.events.delete({ where: { id: event.id } });
        return {
          ok: false,
          message: `Failed to upload banner image: ${uploadError instanceof Error ? uploadError.message : "Upload failed"}`,
        };
      }
    }

    // Revalidate relevant paths
    revalidatePath("/admin/events");
    revalidatePath("/admin");

    try {
      const auth = await getAuthOrRedirect();
      await logSuccess("CREATE", "Event", {
        userId: auth.user.id,
        userEmail: auth.user.email,
        details: `Created event "${title}"${location ? ` at ${location}` : ""} - Start: ${startDate.toLocaleDateString()}${endDate ? `, End: ${endDate.toLocaleDateString()}` : ""}${description ? ` (${description.substring(0, 50)}${description.length > 50 ? "..." : ""})` : ""}`,
        metadata: {
          eventId: event.id,
          title,
          description,
          startDate: startDate.toISOString(),
          endDate: endDate?.toISOString(),
          location,
          hasBanner: !!bannerFile,
        },
      });
    } catch (logError) {
      console.error("Failed to log event creation:", logError);
    }

    return { ok: true, eventId: event.id };
  } catch (error) {
    console.error("Error creating event:", error);
    
    try {
      const auth = await getAuthOrRedirect();
      await logFailure("CREATE", "Event", {
        userId: auth.user.id,
        userEmail: auth.user.email,
        details: `Failed to create event: ${error instanceof Error ? error.message : "Unknown error"}`,
      });
    } catch (logError) {
      console.error("Failed to log event creation failure:", logError);
    }
    
    return {
      ok: false,
      message: error instanceof Error ? error.message : "Failed to create event",
    };
  }
}

