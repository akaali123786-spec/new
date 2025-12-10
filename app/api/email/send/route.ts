import { NextRequest, NextResponse } from 'next/server';
import { sendEmail, sendBulkEmail } from '@/lib/email/ses';
import type { EmailOptions, BulkEmailOptions } from '@/lib/email/types';
import { isAdmin } from '@/features/auth/queries/is-admin';

/**
 * POST /api/email/send
 * Send a single email or bulk emails via Amazon SES
 */
export async function POST(request: NextRequest) {
  try {
    // Check admin access
    await isAdmin();

    const body = await request.json();
    const { type = 'single', ...options } = body;

    // Validate request
    if (!options.subject) {
      return NextResponse.json(
        { success: false, error: 'Subject is required' },
        { status: 400 }
      );
    }

    if (type === 'bulk') {
      const bulkOptions = options as BulkEmailOptions;
      
      if (!bulkOptions.recipients || !Array.isArray(bulkOptions.recipients) || bulkOptions.recipients.length === 0) {
        return NextResponse.json(
          { success: false, error: 'Recipients array is required for bulk emails' },
          { status: 400 }
        );
      }

      const result = await sendBulkEmail(bulkOptions);
      
      return NextResponse.json({
        success: result.success > 0,
        ...result,
      });
    } else {
      const emailOptions = options as EmailOptions;
      
      if (!emailOptions.to) {
        return NextResponse.json(
          { success: false, error: 'Recipient email (to) is required' },
          { status: 400 }
        );
      }

      const result = await sendEmail(emailOptions);
      
      if (!result.success) {
        return NextResponse.json(
          { success: false, error: result.error },
          { status: 500 }
        );
      }

      return NextResponse.json({
        success: true,
        messageId: result.messageId,
      });
    }
  } catch (error) {
    console.error('Error in email API route:', error);
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : 'Internal server error',
      },
      { status: 500 }
    );
  }
}

