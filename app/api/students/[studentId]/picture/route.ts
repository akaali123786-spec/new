import { NextRequest, NextResponse } from "next/server";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { GetObjectCommand } from "@aws-sdk/client-s3";
import { s3 } from "@/lib/aws/s3";
import { db } from "@/lib/db";
import { getAuthOrRedirect } from "@/features/auth/queries/get-auth-or-redirect";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ studentId: string }> }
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

    const { studentId } = await params;

    // Verify student exists
    const student = await db.student.findUnique({
      where: { id: studentId },
      select: { id: true, pictures3Key: true },
    });

    if (!student) {
      return NextResponse.json(
        { error: "Student not found" },
        { status: 404 }
      );
    }

    if (!student.pictures3Key) {
      return NextResponse.json(
        { error: "Student picture not found" },
        { status: 404 }
      );
    }

    // Generate signed URL for the student picture
    const signedUrl = await getSignedUrl(
      s3,
      new GetObjectCommand({
        Bucket: process.env.AWS_S3_BUCKET_NAME,
        Key: student.pictures3Key,
      }),
      {
        expiresIn: 3600, // 1 hour
      }
    );

    return NextResponse.json({ url: signedUrl });
  } catch (error) {
    console.error("Error generating signed URL for student picture:", error);
    return NextResponse.json(
      { error: "Failed to generate picture URL" },
      { status: 500 }
    );
  }
}










