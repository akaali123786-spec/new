import { NextRequest, NextResponse } from "next/server";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { GetObjectCommand } from "@aws-sdk/client-s3";
import { s3 } from "@/lib/aws/s3";
import { prisma } from "@/lib/db";
import { getAuthOrRedirect } from "@/features/auth/queries/get-auth-or-redirect";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ eventId: string }> }
) {
  try {
    // Check authentication
    await getAuthOrRedirect();
    
    if (!process.env.AWS_S3_BUCKET_NAME) {
      return NextResponse.json(
        { error: "AWS S3 bucket is not configured" },
        { status: 500 }
      );
    }

    const { eventId } = await params;

    // Verify event exists
    const event = await prisma.events.findUnique({
      where: { id: eventId },
      select: { id: true, s3Key: true },
    });

    if (!event) {
      return NextResponse.json(
        { error: "Event not found" },
        { status: 404 }
      );
    }

    if (!event.s3Key) {
      return NextResponse.json(
        { error: "Event banner not found" },
        { status: 404 }
      );
    }

    // Generate signed URL for the event banner
    const signedUrl = await getSignedUrl(
      s3,
      new GetObjectCommand({
        Bucket: process.env.AWS_S3_BUCKET_NAME,
        Key: event.s3Key,
      }),
      {
        expiresIn: 3600, // 1 hour
      }
    );

    return NextResponse.json({ url: signedUrl });
  } catch (error) {
    console.error("Error generating signed URL for event banner:", error);
    return NextResponse.json(
      { error: "Failed to generate banner URL" },
      { status: 500 }
    );
  }
}

