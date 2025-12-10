/**
 * Email service exports
 * Central entry point for all email functionality
 */

export { sendEmail, sendBulkEmail, verifySESConfiguration } from './ses';
export type { EmailOptions, SendEmailResult, BulkEmailOptions, BulkEmailResult } from './types';
export {
  noticeEmailTemplate,
  feeReminderTemplate,
  invoiceEmailTemplate,
  sendNoticeEmail,
  sendFeeReminder,
} from './templates';

