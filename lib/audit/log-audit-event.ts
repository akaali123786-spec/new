"use server";

import { db } from "@/lib/db";
import { AuditLogStatus } from "@prisma/client";
import { getAuth } from "@/features/auth/queries/get-auth";
import { getClientIp, getUserAgent } from "./get-client-ip";
import { NextRequest } from "next/server";

export interface AuditLogInput {
  action: string; // e.g., "LOGIN", "LOGOUT", "CREATE", "UPDATE", "DELETE", "DOWNLOAD", "UPLOAD", "VIEW"
  resource: string; // e.g., "Student", "Staff", "Fee", "Event", "Ticket"
  status?: AuditLogStatus; // Defaults to SUCCESS
  details?: string; // Additional details about the action
  metadata?: Record<string, any>; // Additional metadata as JSON
  request?: NextRequest; // Optional request object for IP/user agent extraction
  userId?: string; // Optional user ID (if not provided, will try to get from auth)
  userEmail?: string; // Optional user email (if not provided, will try to get from auth)
}

/**
 * Logs an audit event to the database
 * This function should be called for every significant action in the admin panel
 */
export async function logAuditEvent(input: AuditLogInput): Promise<void> {
  try {
    // Get user info from auth if not provided
    let userId = input.userId;
    let userEmail = input.userEmail;

    if (!userId || !userEmail) {
      try {
        const auth = await getAuth();
        if (auth.user) {
          userId = userId || auth.user.id;
          // Get user email from database
          if (!userEmail && userId) {
            const user = await db.user.findUnique({
              where: { id: userId },
              select: { email: true },
            });
            userEmail = user?.email || null;
          }
        }
      } catch (error) {
        // If auth fails, continue with provided values or null
        console.warn("Could not get user from auth for audit log:", error);
      }
    }

    // Get IP address and user agent
    // Try from request first, then fall back to headers (for server actions)
    let ipAddress = input.request ? await getClientIp(input.request) : null;
    let userAgent = input.request ? await getUserAgent(input.request) : null;
    
    // If we don't have a request object, try to get from headers (server actions)
    if (!ipAddress || !userAgent) {
      try {
        if (!ipAddress) {
          ipAddress = await getClientIp();
        }
        if (!userAgent) {
          userAgent = await getUserAgent();
        }
      } catch (error) {
        // Headers might not be available, continue without IP/user agent
      }
    }

    // Create audit log entry
    await db.auditLog.create({
      data: {
        userId: userId || null,
        userEmail: userEmail || null,
        action: input.action,
        resource: input.resource,
        ipAddress: ipAddress || null,
        userAgent: userAgent || null,
        status: input.status || AuditLogStatus.SUCCESS,
        details: input.details || null,
        metadata: input.metadata ? JSON.stringify(input.metadata) : null,
      },
    });
  } catch (error) {
    // Don't throw errors from audit logging - we don't want to break the main operation
    console.error("Failed to log audit event:", error);
  }
}

/**
 * Helper function to log successful operations
 */
export async function logSuccess(
  action: string,
  resource: string,
  options?: Omit<AuditLogInput, "action" | "resource" | "status">
): Promise<void> {
  await logAuditEvent({
    ...options,
    action,
    resource,
    status: AuditLogStatus.SUCCESS,
  });
}

/**
 * Helper function to log failed operations
 */
export async function logFailure(
  action: string,
  resource: string,
  options?: Omit<AuditLogInput, "action" | "resource" | "status">
): Promise<void> {
  await logAuditEvent({
    ...options,
    action,
    resource,
    status: AuditLogStatus.FAILED,
  });
}
