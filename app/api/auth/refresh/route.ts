import { NextRequest, NextResponse } from "next/server";
import { generateToken, getTokenFromRequest } from "@/lib/auth/jwt";
import { prisma } from "@/lib/db";
import jwt from "jsonwebtoken";

/**
 * Refresh token endpoint
 * Allows refreshing expired tokens within a time window (30 days)
 * If token expired longer ago, requires re-login for security
 */
// Maximum time (in milliseconds) since token expiration to allow refresh
// 30 days = 30 * 24 * 60 * 60 * 1000
const MAX_REFRESH_WINDOW = 30 * 24 * 60 * 60 * 1000; // 30 days

export async function POST(request: NextRequest) {
  try {
    const token = getTokenFromRequest(request);

    if (!token) {
      return NextResponse.json(
        { message: "No token provided" },
        { status: 401 }
      );
    }

    // Try to verify token (works if not expired)
    let payload: any;
    let isExpired = false;
    let expirationTime: number | null = null;

    try {
      const JWT_SECRET =
        process.env.JWT_SECRET || "your-secret-key-change-in-production";
      payload = jwt.verify(token, JWT_SECRET) as any;
    } catch (error: any) {
      // Token is expired or invalid
      isExpired = true;

      // Decode without verification to get expiration time
      const decoded = jwt.decode(token) as any;

      if (!decoded || !decoded.userId) {
        return NextResponse.json({ message: "Invalid token" }, { status: 401 });
      }

      payload = decoded;
      expirationTime = decoded.exp ? decoded.exp * 1000 : null; // Convert to milliseconds
    }

    // If token is expired, check if it's within the refresh window
    if (isExpired && expirationTime) {
      const timeSinceExpiration = Date.now() - expirationTime;

      if (timeSinceExpiration > MAX_REFRESH_WINDOW) {
        // Token expired too long ago, require re-login
        return NextResponse.json(
          {
            message: "Token expired too long ago. Please login again.",
            code: "TOKEN_EXPIRED_TOO_LONG",
          },
          { status: 401 }
        );
      }
    }

    // Verify user still exists
    const user = await prisma.user.findUnique({
      where: { id: payload.userId },
      include: {
        student: true,
        staff: true,
        family: true,
      },
    });

    if (!user) {
      return NextResponse.json({ message: "User not found" }, { status: 401 });
    }

    // Generate new token
    const newToken = generateToken({
      userId: user.id,
      email: user.email!,
      role: user.role || undefined,
    });

    return NextResponse.json({
      token: newToken,
      user: {
        id: user.id,
        email: user.email,
        name: user.firstName && user.lastName 
          ? `${user.firstName} ${user.lastName}`.trim()
          : user.email,
        firstName: user.firstName,
        lastName: user.lastName,
        studentId: user.student?.id,
        role: user.role,
      },
    });
  } catch (error) {
    console.error("Refresh token error:", error);
    return NextResponse.json(
      { message: "Internal server error" },
      { status: 500 }
    );
  }
}


