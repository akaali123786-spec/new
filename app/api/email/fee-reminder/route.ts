import { NextRequest, NextResponse } from 'next/server';
import { sendFeeReminder } from '@/lib/email/templates';
import { isAdmin } from '@/features/auth/queries/is-admin';

/**
 * POST /api/email/fee-reminder
 * Send a fee reminder email via Amazon SES
 */
export async function POST(request: NextRequest) {
  try {
    // Check admin access
    await isAdmin();

    const body = await request.json();
    const { to, studentName, amount, dueDate, invoiceId } = body;

    // Validate request
    if (!to) {
      return NextResponse.json(
        { success: false, error: 'Recipient email (to) is required' },
        { status: 400 }
      );
    }

    if (!studentName || !amount || !dueDate) {
      return NextResponse.json(
        { success: false, error: 'studentName, amount, and dueDate are required' },
        { status: 400 }
      );
    }

    const result = await sendFeeReminder(to, {
      studentName,
      amount: typeof amount === 'string' ? parseFloat(amount) : amount,
      dueDate,
      invoiceId,
    });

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
  } catch (error) {
    console.error('Error in fee reminder API route:', error);
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : 'Internal server error',
      },
      { status: 500 }
    );
  }
}

