import { SESClient, SendEmailCommand, SendBulkTemplatedEmailCommand } from '@aws-sdk/client-ses';
import type { EmailOptions, SendEmailResult, BulkEmailOptions, BulkEmailResult } from './types';

// Load and validate environment variables
const loadEnvVariables = () => {
  const accessKeyId = process.env.SES_AWS_ACCESS_KEY_ID;
  const secretAccessKey = process.env.SES_AWS_SECRET_ACCESS_KEY;
  const region = process.env.AWS_SES_REGION || 'us-east-1';
  const fromEmail = process.env.AWS_SES_FROM_EMAIL;

  return {
    accessKeyId,
    secretAccessKey,
    region,
    fromEmail,
  };
};

// Validate required environment variables
const validateEnvVariables = () => {
  const env = loadEnvVariables();
  const missing: string[] = [];

  if (!env.accessKeyId) {
    missing.push('SES_AWS_ACCESS_KEY_ID');
  }
  if (!env.secretAccessKey) {
    missing.push('SES_AWS_SECRET_ACCESS_KEY');
  }
  if (!env.fromEmail) {
    missing.push('AWS_SES_FROM_EMAIL');
  }

  if (missing.length > 0) {
    throw new Error(
      `Missing required environment variables: ${missing.join(', ')}\n` +
      'Please set these in your .env.local file. See lib/email/SETUP.md for details.'
    );
  }

  return env;
};

// Initialize SES Client
const getSESClient = () => {
  const env = loadEnvVariables();
  const region = env.region;
  
  // Debug logging in development
  if (process.env.NODE_ENV === 'development') {
    console.log('[SES Debug] Checking environment variables...');
    console.log('[SES Debug] SES_AWS_ACCESS_KEY_ID:', env.accessKeyId ? '✓ Set' : '✗ Missing');
    console.log('[SES Debug] SES_AWS_SECRET_ACCESS_KEY:', env.secretAccessKey ? '✓ Set' : '✗ Missing');
    console.log('[SES Debug] AWS_SES_REGION:', env.region);
    console.log('[SES Debug] AWS_SES_FROM_EMAIL:', env.fromEmail ? '✓ Set' : '✗ Missing');
  }
  
  if (!env.accessKeyId || !env.secretAccessKey) {
    const missing = [];
    if (!env.accessKeyId) missing.push('SES_AWS_ACCESS_KEY_ID');
    if (!env.secretAccessKey) missing.push('SES_AWS_SECRET_ACCESS_KEY');
    
    throw new Error(
      `AWS SES credentials are not configured. Missing: ${missing.join(', ')}\n` +
      'Please create a .env.local file in the root of your project with:\n' +
      'SES_AWS_ACCESS_KEY_ID=your_access_key_id\n' +
      'SES_AWS_SECRET_ACCESS_KEY=your_secret_access_key\n' +
      'AWS_SES_REGION=us-east-1\n' +
      'AWS_SES_FROM_EMAIL=noreply@yourdomain.com\n\n' +
      'See lib/email/SETUP.md for detailed setup instructions.'
    );
  }
  
  return new SESClient({
    region,
    credentials: {
      accessKeyId: env.accessKeyId,
      secretAccessKey: env.secretAccessKey,
    },
  });
};

// Get default from email
const getFromEmail = (): string => {
  const env = loadEnvVariables();
  if (!env.fromEmail) {
    throw new Error(
      'AWS_SES_FROM_EMAIL environment variable is not set. ' +
      'Please set it in your .env.local file. See lib/email/SETUP.md for details.'
    );
  }
  return env.fromEmail;
};

/**
 * Send a single email using Amazon SES
 */
export async function sendEmail(options: EmailOptions): Promise<SendEmailResult> {
  try {
    const client = getSESClient();
    const fromEmail = options.from || getFromEmail();

    // Normalize recipients to arrays
    const toAddresses = Array.isArray(options.to) ? options.to : [options.to];
    const ccAddresses = options.cc ? (Array.isArray(options.cc) ? options.cc : [options.cc]) : undefined;
    const bccAddresses = options.bcc ? (Array.isArray(options.bcc) ? options.bcc : [options.bcc]) : undefined;
    const replyToAddresses = options.replyTo ? (Array.isArray(options.replyTo) ? options.replyTo : [options.replyTo]) : undefined;

    // Validate email addresses
    if (toAddresses.length === 0) {
      throw new Error('At least one recipient email address is required');
    }

    // Ensure we have either HTML or text content
    if (!options.html && !options.text) {
      throw new Error('Either HTML or text content is required');
    }

    const command = new SendEmailCommand({
      Source: fromEmail,
      Destination: {
        ToAddresses: toAddresses,
        CcAddresses: ccAddresses,
        BccAddresses: bccAddresses,
      },
      Message: {
        Subject: {
          Data: options.subject,
          Charset: 'UTF-8',
        },
        Body: {
          ...(options.html && {
            Html: {
              Data: options.html,
              Charset: 'UTF-8',
            },
          }),
          ...(options.text && {
            Text: {
              Data: options.text,
              Charset: 'UTF-8',
            },
          }),
        },
      },
      ...(replyToAddresses && replyToAddresses.length > 0 && {
        ReplyToAddresses: replyToAddresses,
      }),
    });

    const response = await client.send(command);

    return {
      success: true,
      messageId: response.MessageId,
    };
  } catch (error) {
    console.error('Error sending email via SES:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error occurred',
    };
  }
}

/**
 * Send bulk emails to multiple recipients
 * Note: SES has rate limits, so this processes emails in batches
 */
export async function sendBulkEmail(
  options: BulkEmailOptions,
  batchSize: number = 50
): Promise<BulkEmailResult> {
  const results: BulkEmailResult['results'] = [];
  let successCount = 0;
  let failedCount = 0;

  // Process emails in batches to respect rate limits
  for (let i = 0; i < options.recipients.length; i += batchSize) {
    const batch = options.recipients.slice(i, i + batchSize);
    
    // Send emails in parallel within the batch
    const batchPromises = batch.map(async (email) => {
      try {
        const result = await sendEmail({
          to: email,
          subject: options.subject,
          html: options.html,
          text: options.text,
          cc: options.cc,
          bcc: options.bcc,
          replyTo: options.replyTo,
        });

        if (result.success) {
          successCount++;
          return {
            email,
            success: true,
            messageId: result.messageId,
          };
        } else {
          failedCount++;
          return {
            email,
            success: false,
            error: result.error,
          };
        }
      } catch (error) {
        failedCount++;
        return {
          email,
          success: false,
          error: error instanceof Error ? error.message : 'Unknown error',
        };
      }
    });

    const batchResults = await Promise.all(batchPromises);
    results.push(...batchResults);

    // Add a small delay between batches to respect rate limits
    if (i + batchSize < options.recipients.length) {
      await new Promise(resolve => setTimeout(resolve, 100));
    }
  }

  return {
    success: successCount,
    failed: failedCount,
    results,
  };
}

/**
 * Verify email sending configuration
 */
export async function verifySESConfiguration(): Promise<{ valid: boolean; error?: string }> {
  try {
    // Validate all required environment variables
    validateEnvVariables();
    
    // Try to create the client (this will fail if credentials are invalid format)
    const client = getSESClient();
    const fromEmail = getFromEmail();

    return {
      valid: true,
    };
  } catch (error) {
    return {
      valid: false,
      error: error instanceof Error ? error.message : 'Configuration error',
    };
  }
}

