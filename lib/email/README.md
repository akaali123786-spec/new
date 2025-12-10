# Amazon SES Email Service

This module provides email sending functionality using Amazon SES (Simple Email Service).

## Setup

1. **Install dependencies** (already done):

   ```bash
   pnpm add @aws-sdk/client-ses
   ```

2. **Configure environment variables**:
   Copy `.env.example` to `.env.local` and fill in your AWS credentials:

   ```env
   SES_AWS_ACCESS_KEY_ID=your_aws_access_key_id
   SES_AWS_SECRET_ACCESS_KEY=your_aws_secret_access_key
   AWS_SES_REGION=us-east-1
   AWS_SES_FROM_EMAIL=noreply@yourdomain.com
   ```

3. **Verify your email domain in AWS SES**:
   - Go to AWS SES Console
   - Verify your domain or email address
   - Move out of SES Sandbox if you want to send to any email address

## Usage

### Send a Single Email

```typescript
import { sendEmail } from "@/lib/email";

const result = await sendEmail({
  to: "student@example.com",
  subject: "Welcome to School",
  html: "<h1>Welcome!</h1><p>Your account has been created.</p>",
  text: "Welcome! Your account has been created.",
});
```

### Send Bulk Emails

```typescript
import { sendBulkEmail } from "@/lib/email";

const result = await sendBulkEmail({
  recipients: ["student1@example.com", "student2@example.com"],
  subject: "Important Notice",
  html: "<p>This is an important notice.</p>",
});
```

### Use Email Templates

```typescript
import { sendNoticeEmail, sendFeeReminder } from "@/lib/email";

// Send a notice
await sendNoticeEmail("parent@example.com", {
  title: "School Holiday Notice",
  content: "School will be closed on...",
  category: "Holiday",
  author: "Principal",
  date: "2024-01-15",
});

// Send a fee reminder
await sendFeeReminder("parent@example.com", {
  studentName: "John Doe",
  amount: 500,
  dueDate: "2024-02-01",
  invoiceId: "INV-123",
});
```

### Using the API Route

```typescript
// Single email
const response = await fetch("/api/email/send", {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({
    type: "single",
    to: "student@example.com",
    subject: "Test Email",
    html: "<p>This is a test email.</p>",
  }),
});

// Bulk emails
const response = await fetch("/api/email/send", {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({
    type: "bulk",
    recipients: ["student1@example.com", "student2@example.com"],
    subject: "Bulk Notice",
    html: "<p>This is a bulk email.</p>",
  }),
});
```

## API Reference

### `sendEmail(options: EmailOptions): Promise<SendEmailResult>`

Sends a single email.

**Options:**

- `to`: string | string[] - Recipient email(s)
- `subject`: string - Email subject
- `html`: string (optional) - HTML content
- `text`: string (optional) - Plain text content
- `cc`: string | string[] (optional) - CC recipients
- `bcc`: string | string[] (optional) - BCC recipients
- `replyTo`: string | string[] (optional) - Reply-to address(es)
- `from`: string (optional) - From address (defaults to AWS_SES_FROM_EMAIL)

### `sendBulkEmail(options: BulkEmailOptions, batchSize?: number): Promise<BulkEmailResult>`

Sends emails to multiple recipients in batches.

**Options:**

- `recipients`: string[] - Array of recipient emails
- `subject`: string - Email subject
- `html`: string (optional) - HTML content
- `text`: string (optional) - Plain text content
- `cc`: string | string[] (optional) - CC recipients
- `bcc`: string | string[] (optional) - BCC recipients
- `replyTo`: string | string[] (optional) - Reply-to address(es)
- `batchSize`: number (optional, default: 50) - Number of emails per batch

## Rate Limits

Amazon SES has rate limits based on your account type:

- **Sandbox**: 1 email per second, 200 emails per day
- **Production**: Varies by region and account reputation

The bulk email function processes emails in batches with delays to respect rate limits.

## Error Handling

All functions return a result object with a `success` boolean and optional `error` message. Always check the `success` field before assuming the email was sent.

## Security Notes

- Never commit `.env.local` to version control
- Use IAM roles with minimal permissions for production
- Consider using AWS Secrets Manager for credentials in production
- Validate email addresses before sending
