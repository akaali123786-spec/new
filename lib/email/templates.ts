/**
 * Email templates for common school management emails
 */

export interface EmailTemplate {
  subject: (data: Record<string, any>) => string;
  html: (data: Record<string, any>) => string;
  text?: (data: Record<string, any>) => string;
}

/**
 * Notice/Announcement Email Template
 */
export const noticeEmailTemplate: EmailTemplate = {
  subject: (data: { title: string }) => `School Notice: ${data.title}`,
  html: (data: {
    title: string;
    content: string;
    category: string;
    author: string;
    date: string;
    schoolName?: string;
  }) => {
    const schoolName = data.schoolName || 'School Management System';
    return `
      <!DOCTYPE html>
      <html>
        <head>
          <meta charset="utf-8">
          <meta name="viewport" content="width=device-width, initial-scale=1.0">
          <title>${data.title}</title>
        </head>
        <body style="font-family: Arial, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; padding: 20px;">
          <div style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); padding: 30px; text-align: center; border-radius: 8px 8px 0 0;">
            <h1 style="color: white; margin: 0;">${schoolName}</h1>
          </div>
          <div style="background: #f9f9f9; padding: 30px; border-radius: 0 0 8px 8px; border: 1px solid #e0e0e0;">
            <div style="background: white; padding: 20px; border-radius: 8px; margin-bottom: 20px;">
              <span style="background: #667eea; color: white; padding: 4px 12px; border-radius: 4px; font-size: 12px; font-weight: bold; text-transform: uppercase;">
                ${data.category}
              </span>
              <h2 style="color: #333; margin-top: 15px; margin-bottom: 10px;">${data.title}</h2>
              <p style="color: #666; font-size: 14px; margin: 5px 0;">
                <strong>From:</strong> ${data.author}<br>
                <strong>Date:</strong> ${data.date}
              </p>
            </div>
            <div style="background: white; padding: 20px; border-radius: 8px; white-space: pre-wrap;">
              ${data.content.replace(/\n/g, '<br>')}
            </div>
            <div style="margin-top: 30px; padding-top: 20px; border-top: 1px solid #e0e0e0; text-align: center; color: #999; font-size: 12px;">
              <p>This is an automated message from ${schoolName}. Please do not reply to this email.</p>
            </div>
          </div>
        </body>
      </html>
    `;
  },
  text: (data: {
    title: string;
    content: string;
    category: string;
    author: string;
    date: string;
  }) => {
    return `
${data.title}

Category: ${data.category}
From: ${data.author}
Date: ${data.date}

${data.content}

---
This is an automated message. Please do not reply to this email.
    `.trim();
  },
};

/**
 * Fee Payment Reminder Email Template
 */
export const feeReminderTemplate: EmailTemplate = {
  subject: (data: { studentName: string; amount?: number }) => 
    `Fee Payment Reminder${data.amount ? ` - $${data.amount}` : ''}`,
  html: (data: {
    studentName: string;
    amount: number;
    dueDate: string;
    invoiceId?: string;
    schoolName?: string;
  }) => {
    const schoolName = data.schoolName || 'School Management System';
    return `
      <!DOCTYPE html>
      <html>
        <head>
          <meta charset="utf-8">
          <meta name="viewport" content="width=device-width, initial-scale=1.0">
        </head>
        <body style="font-family: Arial, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; padding: 20px;">
          <div style="background: linear-gradient(135deg, #f093fb 0%, #f5576c 100%); padding: 30px; text-align: center; border-radius: 8px 8px 0 0;">
            <h1 style="color: white; margin: 0;">Payment Reminder</h1>
          </div>
          <div style="background: #f9f9f9; padding: 30px; border-radius: 0 0 8px 8px; border: 1px solid #e0e0e0;">
            <div style="background: white; padding: 25px; border-radius: 8px;">
              <p style="color: #333; font-size: 16px;">Dear ${data.studentName},</p>
              <p style="color: #666;">This is a reminder that you have an outstanding fee payment.</p>
              <div style="background: #f8f9fa; padding: 20px; border-radius: 8px; margin: 20px 0; border-left: 4px solid #f5576c;">
                <p style="margin: 5px 0;"><strong>Amount Due:</strong> <span style="font-size: 24px; color: #f5576c;">$${data.amount.toFixed(2)}</span></p>
                <p style="margin: 5px 0;"><strong>Due Date:</strong> ${data.dueDate}</p>
                ${data.invoiceId ? `<p style="margin: 5px 0;"><strong>Invoice ID:</strong> ${data.invoiceId}</p>` : ''}
              </div>
              <p style="color: #666;">Please make the payment at your earliest convenience to avoid any late fees.</p>
              <p style="color: #666; margin-top: 20px;">Thank you,<br><strong>${schoolName}</strong></p>
            </div>
          </div>
        </body>
      </html>
    `;
  },
};

/**
 * Invoice/Receipt Email Template
 */
export const invoiceEmailTemplate: EmailTemplate = {
  subject: (data: { invoiceId: string }) => `Invoice ${data.invoiceId} - Payment Confirmation`,
  html: (data: {
    studentName: string;
    invoiceId: string;
    amount: number;
    paymentDate: string;
    items: Array<{ description: string; amount: number }>;
    schoolName?: string;
  }) => {
    const schoolName = data.schoolName || 'School Management System';
    return `
      <!DOCTYPE html>
      <html>
        <head>
          <meta charset="utf-8">
          <meta name="viewport" content="width=device-width, initial-scale=1.0">
        </head>
        <body style="font-family: Arial, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; padding: 20px;">
          <div style="background: linear-gradient(135deg, #4facfe 0%, #00f2fe 100%); padding: 30px; text-align: center; border-radius: 8px 8px 0 0;">
            <h1 style="color: white; margin: 0;">Payment Confirmation</h1>
          </div>
          <div style="background: #f9f9f9; padding: 30px; border-radius: 0 0 8px 8px; border: 1px solid #e0e0e0;">
            <div style="background: white; padding: 25px; border-radius: 8px;">
              <p style="color: #333; font-size: 16px;">Dear ${data.studentName},</p>
              <p style="color: #666;">Thank you for your payment. Please find your invoice details below:</p>
              <div style="background: #f8f9fa; padding: 20px; border-radius: 8px; margin: 20px 0;">
                <p style="margin: 5px 0;"><strong>Invoice ID:</strong> ${data.invoiceId}</p>
                <p style="margin: 5px 0;"><strong>Payment Date:</strong> ${data.paymentDate}</p>
                <p style="margin: 5px 0;"><strong>Total Amount:</strong> <span style="font-size: 20px; color: #4facfe;">$${data.amount.toFixed(2)}</span></p>
              </div>
              <table style="width: 100%; border-collapse: collapse; margin: 20px 0;">
                <thead>
                  <tr style="background: #f8f9fa;">
                    <th style="padding: 10px; text-align: left; border-bottom: 2px solid #e0e0e0;">Description</th>
                    <th style="padding: 10px; text-align: right; border-bottom: 2px solid #e0e0e0;">Amount</th>
                  </tr>
                </thead>
                <tbody>
                  ${data.items.map(item => `
                    <tr>
                      <td style="padding: 10px; border-bottom: 1px solid #e0e0e0;">${item.description}</td>
                      <td style="padding: 10px; text-align: right; border-bottom: 1px solid #e0e0e0;">$${item.amount.toFixed(2)}</td>
                    </tr>
                  `).join('')}
                </tbody>
              </table>
              <p style="color: #666; margin-top: 20px;">Thank you,<br><strong>${schoolName}</strong></p>
            </div>
          </div>
        </body>
      </html>
    `;
  },
};

/**
 * Helper function to send a notice email
 */
export async function sendNoticeEmail(
  recipient: string | string[],
  data: {
    title: string;
    content: string;
    category: string;
    author: string;
    date: string;
    schoolName?: string;
  }
) {
  const { sendEmail } = await import('./ses');
  const template = noticeEmailTemplate;
  
  return sendEmail({
    to: recipient,
    subject: template.subject(data),
    html: template.html(data),
    text: template.text?.(data),
  });
}

/**
 * Helper function to send a fee reminder
 */
export async function sendFeeReminder(
  recipient: string | string[],
  data: {
    studentName: string;
    amount: number;
    dueDate: string;
    invoiceId?: string;
    schoolName?: string;
  }
) {
  const { sendEmail } = await import('./ses');
  const template = feeReminderTemplate;
  
  return sendEmail({
    to: recipient,
    subject: template.subject(data),
    html: template.html(data),
  });
}

