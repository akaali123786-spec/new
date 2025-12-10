import { NextRequest, NextResponse } from "next/server";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { GetObjectCommand } from "@aws-sdk/client-s3";
import { s3 } from "@/lib/aws/s3";
import { db } from "@/lib/db";
import { getAuthOrRedirect } from "@/features/auth/queries/get-auth-or-redirect";
import { logSuccess, logFailure } from "@/lib/audit/log-audit-event";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ studentId: string; fileId: string }> }
) {
  try {
    const { studentId, fileId } = await params;
    const auth = await getAuthOrRedirect();

    if (!process.env.AWS_S3_BUCKET_NAME) {
      return NextResponse.json(
        { error: "AWS S3 bucket is not configured" },
        { status: 500 }
      );
    }

    // Verify admission file exists and belongs to the student
    const admissionFile = await db.admissionFile.findFirst({
      where: {
        id: fileId,
        studentId: studentId,
      },
      select: { id: true, s3Key: true, name: true, mimeType: true },
    });

    if (!admissionFile) {
      await logFailure("DOWNLOAD", "StudentDocument", {
        details: `Document not found (ID: ${fileId}) for student ${studentId}`,
        request,
      });
      return NextResponse.json(
        { error: "Document not found" },
        { status: 404 }
      );
    }

    if (!admissionFile.s3Key) {
      await logFailure("DOWNLOAD", "StudentDocument", {
        details: `Document file not found (ID: ${fileId}) for student ${studentId}`,
        request,
      });
      return NextResponse.json(
        { error: "Document file not found" },
        { status: 404 }
      );
    }

    // Generate signed URL for the document
    const url = await getSignedUrl(
      s3,
      new GetObjectCommand({
        Bucket: process.env.AWS_S3_BUCKET_NAME,
        Key: admissionFile.s3Key,
      }),
      {
        expiresIn: 5 * 60, // 5 minutes
      }
    );

    // Fetch the file from S3
    const response = await fetch(url);

    if (!response.ok) {
      throw new Error("Failed to fetch file from S3");
    }

    // Set headers for download
    const headers = new Headers();
    headers.append(
      "content-disposition",
      `attachment; filename="${admissionFile.name}"`
    );
    
    // Set content type if available
    if (admissionFile.mimeType) {
      headers.append("content-type", admissionFile.mimeType);
    }

    // Log successful download
    await logSuccess("DOWNLOAD", "StudentDocument", {
      userId: auth.user.id,
      userEmail: auth.user.email,
      details: `Downloaded document: ${admissionFile.name} (ID: ${fileId}) for student ${studentId}`,
      metadata: {
        fileId: fileId,
        fileName: admissionFile.name,
        studentId: studentId,
        mimeType: admissionFile.mimeType,
      },
      request,
    });

    return new Response(response.body, { headers });
  } catch (error) {
    console.error("Error downloading admission file:", error);
    await logFailure("DOWNLOAD", "StudentDocument", {
      details: `Download failed (ID: ${fileId}): ${error instanceof Error ? error.message : "Unknown error"}`,
      request,
    });
    return NextResponse.json(
      { error: "Failed to download document" },
      { status: 500 }
    );
  }
}




