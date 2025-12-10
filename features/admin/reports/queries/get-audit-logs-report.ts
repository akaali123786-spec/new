"use server";

import { db } from "@/lib/db";
import { getAuthOrRedirect } from "@/features/auth/queries/get-auth-or-redirect";
import { isAdmin } from "@/features/auth/queries/is-admin";
import { AuditLogStatus } from "@prisma/client";

export interface AuditLogsReportItem {
  id: string;
  timestamp: Date;
  user: string;
  userEmail: string | null;
  action: string;
  resource: string;
  status: "SUCCESS" | "FAILED" | "PENDING";
  details: string | null;
  ipAddress: string | null;
}

export async function getAuditLogsReport(
  startDate?: Date,
  endDate?: Date,
  action?: string,
  resource?: string,
  status?: AuditLogStatus
): Promise<AuditLogsReportItem[]> {
  await getAuthOrRedirect();
  await isAdmin();

  const where: any = {};

  if (startDate || endDate) {
    where.createdAt = {};
    if (startDate) {
      where.createdAt.gte = startDate;
    }
    if (endDate) {
      where.createdAt.lte = endDate;
    }
  }

  if (action) {
    where.action = action;
  }

  if (resource) {
    where.resource = resource;
  }

  if (status) {
    where.status = status;
  }

  const logs = await db.auditLog.findMany({
    where,
    orderBy: {
      createdAt: "desc",
    },
    take: 1000, // Limit for report
  });

  // Fetch user information for each log
  const logsWithUsers = await Promise.all(
    logs.map(async (log) => {
      let userName = "System";

      if (log.userId) {
        try {
          const user = await db.user.findUnique({
            where: { id: log.userId },
            select: {
              firstName: true,
              lastName: true,
              staff: { select: { name: true } },
              student: { select: { firstName: true, lastName: true } },
            },
          });

          if (user) {
            if (user.staff) {
              userName = user.staff.name;
            } else if (user.student) {
              userName = `${user.student.firstName} ${user.student.lastName}`;
            } else if (user.firstName || user.lastName) {
              userName = `${user.firstName || ""} ${user.lastName || ""}`.trim();
            } else {
              userName = log.userEmail || "Unknown";
            }
          } else {
            userName = log.userEmail || "Unknown";
          }
        } catch (error) {
          userName = log.userEmail || "Unknown";
        }
      } else if (log.userEmail) {
        userName = log.userEmail;
      }

      return {
        id: log.id,
        timestamp: log.createdAt,
        user: userName,
        userEmail: log.userEmail,
        action: log.action,
        resource: log.resource,
        status: log.status as "SUCCESS" | "FAILED" | "PENDING",
        details: log.details,
        ipAddress: log.ipAddress,
      };
    })
  );

  return logsWithUsers;
}





