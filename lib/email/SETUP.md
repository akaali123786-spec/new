# Amazon SES Setup Guide

## Environment Variables

Create a `.env.local` file in the root of your project with the following variables:

```env
# Amazon SES Configuration
SES_AWS_ACCESS_KEY_ID=your_aws_access_key_id
SES_AWS_SECRET_ACCESS_KEY=your_aws_secret_access_key
AWS_SES_REGION=us-east-1
AWS_SES_FROM_EMAIL=noreply@yourdomain.com

# Optional: School Information
SCHOOL_NAME=Your School Name
```

## AWS SES Setup Steps

1. **Create an AWS Account** (if you don't have one)

   - Go to https://aws.amazon.com/
   - Sign up for an account

2. **Access AWS SES Console**

   - Navigate to AWS SES in the AWS Console
   - Select your preferred region (e.g., us-east-1)

3. **Verify Your Email Address or Domain**

   - **For testing**: Go to "Verified identities" → "Create identity"
   - Choose "Email address" and enter your email
   - Check your email and click the verification link
   - **For production**: Verify your entire domain for better deliverability

4. **Request Production Access** (if needed)

   - By default, SES starts in "Sandbox" mode
   - Sandbox limits: 1 email/second, 200 emails/day, only to verified emails
   - To send to any email: Request production access in SES Console
   - Go to "Account dashboard" → "Request production access"

5. **Create IAM User with SES Permissions**

   - Go to IAM Console → Users → Create user
   - Attach policy: `AmazonSESFullAccess` (or create custom policy with minimal permissions)
   - Create access keys: Security credentials → Create access key
   - Copy the Access Key ID and Secret Access Key to your `.env.local`

6. **Configure Environment Variables**
   - Add the credentials to your `.env.local` file
   - Set `AWS_SES_FROM_EMAIL` to your verified email address
   - Set `AWS_SES_REGION` to the region where you verified your email

## Testing

You can test the email service using the API route:

```bash
curl -X POST http://localhost:3000/api/email/send \
  -H "Content-Type: application/json" \
  -d '{
    "type": "single",
    "to": "your-verified-email@example.com",
    "subject": "Test Email",
    "html": "<h1>Test</h1><p>This is a test email.</p>"
  }'
```

## Production Considerations

1. **Use IAM Roles** instead of access keys when deploying to AWS (EC2, Lambda, etc.)
2. **Monitor SES Metrics** in CloudWatch
3. **Set up Bounce and Complaint Handling** via SNS
4. **Use SES Configuration Sets** for better tracking
5. **Implement Rate Limiting** in your application
6. **Store credentials securely** using AWS Secrets Manager or similar

## Troubleshooting

- **"Email address not verified"**: Make sure you've verified the sender email in SES
- **"Rate limit exceeded"**: You're in sandbox mode or hitting production limits
- **"Invalid credentials"**: Check your SES_AWS_ACCESS_KEY_ID and SES_AWS_SECRET_ACCESS_KEY
- **"Region mismatch"**: Ensure AWS_SES_REGION matches where you verified your email
