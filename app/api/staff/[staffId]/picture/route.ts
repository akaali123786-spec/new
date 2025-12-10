import { NextRequest, NextResponse } from "next/server";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { GetObjectCommand } from "@aws-sdk/client-s3";
import { s3 } from "@/lib/aws/s3";
import { db } from "@/lib/db";
import { getAuthOrRedirect } from "@/features/auth/queries/get-auth-or-redirect";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ staffId: string }> }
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

    const { staffId } = await params;

    // Verify staff exists
    const staff = await db.staff.findUnique({
      where: { id: staffId },
      select: { id: true, pictures3Key: true },
    });

    if (!staff) {
      return NextResponse.json(
        { error: "Staff not found" },
        { status: 404 }
      );
    }

    if (!staff.pictures3Key) {
      return NextResponse.json(
        { error: "Staff picture not found" },
        { status: 404 }
      );
    }

    // Generate signed URL for the staff picture
    const signedUrl = await getSignedUrl(
      s3,
      new GetObjectCommand({
        Bucket: process.env.AWS_S3_BUCKET_NAME,
        Key: staff.pictures3Key,
      }),
      {
        expiresIn: 3600, // 1 hour
      }
    );

    return NextResponse.json({ url: signedUrl });
  } catch (error) {
    console.error("Error generating signed URL for staff picture:", error);
    return NextResponse.json(
      { error: "Failed to generate picture URL" },
      { status: 500 }
    );
  }
}

