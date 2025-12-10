/**
 * Example usage of the email service
 * These are examples showing how to integrate email sending into your application
 */

import { sendEmail, sendBulkEmail, sendNoticeEmail, sendFeeReminder } from './index';

/**
 * Example: Send a notice email when publishing a notice
 * This can be integrated into app/(protected)/admin/notice/page.tsx
 */
export async function sendNoticeEmailExample(noticeData: {
  title: string;
  content: string;
  category: string;
  author: string;
  recipients: string[];
}) {
  // Option 1: Use the template helper
  const results = await Promise.all(
    noticeData.recipients.map(recipient =>
      sendNoticeEmail(recipient, {
        title: noticeData.title,
        content: noticeData.content,
        category: noticeData.category,
        author: noticeData.author,
        date: new Date().toISOString().split('T')[0],
      })
    )
  );

  // Option 2: Send bulk email (more efficient for large lists)
  // const result = await sendBulkEmail({
  //   recipients: noticeData.recipients,
  //   subject: `School Notice: ${noticeData.title}`,
  //   html: noticeEmailTemplate.html({
  //     title: noticeData.title,
  //     content: noticeData.content,
  //     category: noticeData.category,
  //     author: noticeData.author,
  //     date: new Date().toISOString().split('T')[0],
  //   }),
  // });

  return results;
}

/**
 * Example: Send fee reminder emails
 * This can be integrated into app/(protected)/admin/fees/page.tsx
 */
export async function sendFeeReminderExample(studentData: {
  email: string;
  studentName: string;
  amount: number;
  dueDate: string;
  invoiceId?: string;
}) {
  return await sendFeeReminder(studentData.email, {
    studentName: studentData.studentName,
    amount: studentData.amount,
    dueDate: studentData.dueDate,
    invoiceId: studentData.invoiceId,
  });
}

/**
 * Example: Send bulk fee reminders
 */
export async function sendBulkFeeReminders(students: Array<{
  email: string;
  studentName: string;
  amount: number;
  dueDate: string;
  invoiceId?: string;
}>) {
  // Send individual emails with personalized content
  const results = await Promise.all(
    students.map(student =>
      sendFeeReminder(student.email, {
        studentName: student.studentName,
        amount: student.amount,
        dueDate: student.dueDate,
        invoiceId: student.invoiceId,
      })
    )
  );

  return {
    success: results.filter(r => r.success).length,
    failed: results.filter(r => !r.success).length,
    results,
  };
}

/**
 * Example: Send a custom email
 */
export async function sendCustomEmailExample() {
  return await sendEmail({
    to: 'student@example.com',
    subject: 'Welcome to School',
    html: `
      <h1>Welcome!</h1>
      <p>Your account has been created successfully.</p>
      <p>You can now log in and access your dashboard.</p>
    `,
    text: 'Welcome! Your account has been created successfully.',
  });
}

/**
 * Example: Using the API route from client-side
 */
export async function sendEmailViaAPI(emailData: {
  to: string;
  subject: string;
  html: string;
}) {
  const response = await fetch('/api/email/send', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      type: 'single',
      ...emailData,
    }),
  });

  return response.json();
}

/**
 * Example: Send bulk emails via API
 */
export async function sendBulkEmailsViaAPI(emailData: {
  recipients: string[];
  subject: string;
  html: string;
}) {
  const response = await fetch('/api/email/send', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      type: 'bulk',
      ...emailData,
    }),
  });

  return response.json();
}

