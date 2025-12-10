import { NextRequest, NextResponse } from 'next/server';
import { sendFeeReminder } from '@/lib/email/templates';
import { isAdmin } from '@/features/auth/queries/is-admin';

/**
 * POST /api/email/fee-reminder/bulk
 * Send bulk fee reminder emails via Amazon SES
 */
export async function POST(request: NextRequest) {
  try {
    // Check admin access
    await isAdmin();

    const body = await request.json();
    const { reminders } = body;

    // Validate request
    if (!reminders || !Array.isArray(reminders) || reminders.length === 0) {
      return NextResponse.json(
        { success: false, error: 'reminders array is required and must not be empty' },
        { status: 400 }
      );
    }

    // Validate each reminder
    for (const reminder of reminders) {
      if (!reminder.to || !reminder.studentName || !reminder.amount || !reminder.dueDate) {
        return NextResponse.json(
          { success: false, error: 'Each reminder must have to, studentName, amount, and dueDate' },
          { status: 400 }
        );
      }
    }

    // Send reminders in parallel
    const results = await Promise.allSettled(
      reminders.map((reminder: any) =>
        sendFeeReminder(reminder.to, {
          studentName: reminder.studentName,
          amount: typeof reminder.amount === 'string' ? parseFloat(reminder.amount) : reminder.amount,
          dueDate: reminder.dueDate,
          invoiceId: reminder.invoiceId,
        })
      )
    );

    // Process results
    const successCount = results.filter((r) => r.status === 'fulfilled' && r.value.success).length;
    const failedCount = results.length - successCount;
    const errors: string[] = [];

    results.forEach((result, index) => {
      if (result.status === 'rejected') {
        errors.push(`Reminder ${index + 1}: ${result.reason?.message || 'Unknown error'}`);
      } else if (!result.value.success) {
        errors.push(`Reminder ${index + 1}: ${result.value.error || 'Unknown error'}`);
      }
    });

    return NextResponse.json({
      success: true,
      sent: successCount,
      failed: failedCount,
      total: reminders.length,
      errors: errors.length > 0 ? errors : undefined,
    });
  } catch (error) {
    console.error('Error in bulk fee reminder API route:', error);
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : 'Internal server error',
      },
      { status: 500 }
    );
  }
}

