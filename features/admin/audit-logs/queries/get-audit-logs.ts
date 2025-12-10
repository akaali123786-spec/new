"use server";

import { db } from "@/lib/db";
import { getAuthOrRedirect } from "@/features/auth/queries/get-auth-or-redirect";
import { isAdmin } from "@/features/auth/queries/is-admin";
import { AuditLogStatus } from "@prisma/client";

export interface GetAuditLogsParams {
  page?: number;
  limit?: number;
  action?: string;
  resource?: string;
  status?: AuditLogStatus;
  userId?: string;
  userEmail?: string;
  startDate?: Date;
  endDate?: Date;
  search?: string;
}

export interface AuditLogResult {
  id: string;
  timestamp: string;
  user: string;
  userEmail: string | null;
  action: string;
  resource: string;
  ipAddress: string | null;
  userAgent: string | null;
  status: "SUCCESS" | "FAILED" | "PENDING";
  details: string | null;
  metadata: string | null;
}

export async function getAuditLogs(params: GetAuditLogsParams = {}): Promise<{
  logs: AuditLogResult[];
  total: number;
  page: number;
  limit: number;
}> {
  await getAuthOrRedirect();
  await isAdmin();

  const {
    page = 1,
    limit = 50,
    action,
    resource,
    status,
    userId,
    userEmail,
    startDate,
    endDate,
    search,
  } = params;

  const skip = (page - 1) * limit;

  // Build where clause
  const where: any = {};

  if (action) {
    where.action = action;
  }

  if (resource) {
    where.resource = resource;
  }

  if (status) {
    where.status = status;
  }

  if (userId) {
    where.userId = userId;
  }

  if (userEmail) {
    where.userEmail = { contains: userEmail, mode: "insensitive" };
  }

  if (startDate || endDate) {
    where.createdAt = {};
    if (startDate) {
      where.createdAt.gte = startDate;
    }
    if (endDate) {
      where.createdAt.lte = endDate;
    }
  }

  if (search) {
    where.OR = [
      { userEmail: { contains: search, mode: "insensitive" } },
      { action: { contains: search, mode: "insensitive" } },
      { resource: { contains: search, mode: "insensitive" } },
      { details: { contains: search, mode: "insensitive" } },
      { ipAddress: { contains: search, mode: "insensitive" } },
    ];
  }

  // Get logs and total count
  const [logs, total] = await Promise.all([
    db.auditLog.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip,
      take: limit,
    }),
    db.auditLog.count({ where }),
  ]);

  return {
    logs: logs.map((log) => ({
      id: log.id,
      timestamp: log.createdAt.toISOString(),
      user: log.userEmail || log.userId || "Unknown",
      userEmail: log.userEmail,
      action: log.action,
      resource: log.resource,
      ipAddress: log.ipAddress,
      userAgent: log.userAgent,
      status: log.status as "SUCCESS" | "FAILED" | "PENDING",
      details: log.details,
      metadata: log.metadata,
    })),
    total,
    page,
    limit,
  };
}
