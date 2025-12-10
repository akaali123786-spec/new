import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';

/**
 * POST /api/users/{userId}/push-tokens
 * Store or update an Expo push token for a user's device
 * 
 * Body: { token: string, deviceId: string, platform: 'ios' | 'android' }
 * 
 * Note: This endpoint does not require authentication as it's called from mobile apps.
 * The userId in the URL should match the authenticated user on the mobile side.
 */
export async function POST(
  request: NextRequest,
  { params }: { params: { userId: string } }
) {
  try {
    const { userId } = await params;

    // Verify the target user exists
    const targetUser = await prisma.user.findUnique({
      where: { id: userId },
    });

    if (!targetUser) {
      return NextResponse.json(
        { success: false, error: 'User not found' },
        { status: 404 }
      );
    }

    // Parse and validate request body
    const body = await request.json();
    const { token, deviceId, platform } = body;

    // Validate required fields and their formats
    if (!token || typeof token !== 'string' || token.trim().length === 0) {
      return NextResponse.json(
        { success: false, error: 'Token is required and must be a non-empty string' },
        { status: 400 }
      );
    }

    if (!deviceId || typeof deviceId !== 'string' || deviceId.trim().length === 0) {
      return NextResponse.json(
        { success: false, error: 'Device ID is required and must be a non-empty string' },
        { status: 400 }
      );
    }

    if (!platform || (platform !== 'ios' && platform !== 'android')) {
      return NextResponse.json(
        { success: false, error: 'Platform is required and must be either "ios" or "android"' },
        { status: 400 }
      );
    }

    // Sanity check: Validate token format (Expo tokens typically start with "ExponentPushToken[" or "ExpoPushToken[")
    const trimmedToken = token.trim();
    if (trimmedToken.length < 10 || trimmedToken.length > 200) {
      return NextResponse.json(
        { success: false, error: 'Token appears to be invalid (length check failed)' },
        { status: 400 }
      );
    }

    // Sanity check: Validate deviceId format (should be reasonable length)
    const trimmedDeviceId = deviceId.trim();
    if (trimmedDeviceId.length < 1 || trimmedDeviceId.length > 255) {
      return NextResponse.json(
        { success: false, error: 'Device ID appears to be invalid (length check failed)' },
        { status: 400 }
      );
    }

    // Check if user has any existing tokens (for reinstall scenario where deviceId might change)
    const existingTokenForUser = await prisma.pushToken.findFirst({
      where: {
        userId,
      },
    });

    let pushToken;

    if (existingTokenForUser) {
      // User has an existing token - update it (handles reinstall/signup cases)
      // This ensures we don't create duplicates when user reinstalls or signs up again
      pushToken = await prisma.pushToken.update({
        where: {
          id: existingTokenForUser.id,
        },
        data: {
          token: trimmedToken,
          deviceId: trimmedDeviceId,
          platform,
          updatedAt: new Date(),
        },
      });
    } else {
      // No existing token found, use upsert to create or update based on userId+deviceId
      pushToken = await prisma.pushToken.upsert({
        where: {
          userId_deviceId: {
            userId,
            deviceId: trimmedDeviceId,
          },
        },
        update: {
          token: trimmedToken,
          platform,
          updatedAt: new Date(),
        },
        create: {
          userId,
          token: trimmedToken,
          deviceId: trimmedDeviceId,
          platform,
        },
      });
    }

    return NextResponse.json({
      success: true,
      data: {
        id: pushToken.id,
        userId: pushToken.userId,
        deviceId: pushToken.deviceId,
        platform: pushToken.platform,
        createdAt: pushToken.createdAt,
        updatedAt: pushToken.updatedAt,
      },
    });
  } catch (error) {
    console.error('Error in push token API route:', error);
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : 'Internal server error',
      },
      { status: 500 }
    );
  }
}

