import { NextRequest, NextResponse } from "next/server";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { GetObjectCommand } from "@aws-sdk/client-s3";
import { s3 } from "@/lib/aws/s3";
import { db } from "@/lib/db";
import { getAuthOrRedirect } from "@/features/auth/queries/get-auth-or-redirect";
import { logSuccess, logFailure } from "@/lib/audit/log-audit-event";
// HI

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ fileid: string }> }
) {
  try {
    const { fileid } = await params;
    const auth = await getAuthOrRedirect();

    if (!process.env.AWS_S3_BUCKET_NAME) {
      return NextResponse.json(
        { error: "AWS S3 bucket is not configured" },
        { status: 500 }
      );
    }

    // Verify attachment exists
    const attachment = await db.attachment.findUnique({
      where: { id: fileid },
      select: { id: true, s3Key: true, name: true },
    });

    if (!attachment) {
      await logFailure("DOWNLOAD", "Attachment", {
        details: `Attachment not found (ID: ${fileid})`,
        request,
      });
      return NextResponse.json(
        { error: "Attachment not found" },
        { status: 404 }
      );
    }

    if (!attachment.s3Key) {
      await logFailure("DOWNLOAD", "Attachment", {
        details: `Attachment file not found (ID: ${fileid})`,
        request,
      });
      return NextResponse.json(
        { error: "Attachment file not found" },
        { status: 404 }
      );
    }

    // Generate signed URL for the attachment
    const url = await getSignedUrl(
      s3,
      new GetObjectCommand({
        Bucket: process.env.AWS_S3_BUCKET_NAME,
        Key: attachment.s3Key,
      }),
      {
        expiresIn: 5 * 60, // 5 minutes
      }
    );

    // Fetch the file from S3
    const response = await fetch(url);

    // Set headers for automatic download
    const headers = new Headers();
    headers.append(
      "content-disposition",
      `attachment; filename="${attachment.name}"`
    );

    // Log successful download
    await logSuccess("DOWNLOAD", "Attachment", {
      details: `Downloaded attachment: ${attachment.name} (ID: ${fileid})`,
      metadata: { fileId: fileid, fileName: attachment.name },
      request,
    });

    return new Response(response.body, { headers });
  } catch (error) {
    console.error("Error downloading attachment:", error);
    await logFailure("DOWNLOAD", "Attachment", {
      details: `Download failed (ID: ${fileid}): ${error instanceof Error ? error.message : "Unknown error"}`,
      request,
    });
    return NextResponse.json(
      { error: "Failed to download attachment" },
      { status: 500 }
    );
  }
}

