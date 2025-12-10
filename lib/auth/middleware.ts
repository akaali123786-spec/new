import { NextRequest } from "next/server";
import { verifyToken, getTokenFromRequest } from "./jwt";
import { prisma } from "@/lib/db";

export interface AuthResult {
  userId: string;
  email: string;
  role?: string;
  user: any; // Full user object from database
}

/**
 * Verify authentication from request
 * Returns AuthResult if valid, null if invalid
 */
export async function verifyAuth(
  request: NextRequest
): Promise<AuthResult | null> {
  const token = getTokenFromRequest(request);

  if (!token) {
    return null;
  }

  const payload = verifyToken(token);
  if (!payload) {
    return null;
  }

  // Verify user still exists in database
  const user = await prisma.user.findUnique({
    where: { id: payload.userId },
    include: {
      student: true,
      staff: true,
      family: true,
    },
  });

  if (!user) {
    return null;
  }

  return {
    userId: payload.userId,
    email: payload.email,
    role: payload.role,
    user, // Full user object
  };
}

/**
 * Require authentication - throws error if not authenticated
 * Use this in API routes that require authentication
 */
export async function requireAuth(request: NextRequest): Promise<AuthResult> {
  const auth = await verifyAuth(request);
  if (!auth) {
    throw new Error("Unauthorized");
  }
  return auth;
}


