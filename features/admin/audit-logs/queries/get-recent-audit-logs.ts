"use server";

import { db } from "@/lib/db";
import { getAuthOrRedirect } from "@/features/auth/queries/get-auth-or-redirect";
import { isAdmin } from "@/features/auth/queries/is-admin";

export interface RecentAuditLog {
  id: string;
  timestamp: Date;
  user: {
    name: string;
    initials: string;
    image: string | null;
  };
  action: string;
  resource: string;
  details: string | null;
  status: "SUCCESS" | "FAILED" | "PENDING";
}

export async function getRecentAuditLogs(limit: number = 5): Promise<RecentAuditLog[]> {
  await getAuthOrRedirect();
  await isAdmin();

  const logs = await db.auditLog.findMany({
    orderBy: {
      createdAt: "desc",
    },
    take: limit,
  });

  // Fetch user information for each log
  const logsWithUsers = await Promise.all(
    logs.map(async (log) => {
      let userName = "System";
      let userImage: string | null = null;

      if (log.userId) {
        try {
          const user = await db.user.findUnique({
            where: { id: log.userId },
            select: {
              id: true,
              firstName: true,
              lastName: true,
              email: true,
              role: true,
              student: {
                select: {
                  firstName: true,
                  lastName: true,
                },
              },
              staff: {
                select: {
                  name: true,
                },
              },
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
              userName = user.email || log.userEmail || "Unknown";
            }
          } else {
            // Fall back to email if user not found
            userName = log.userEmail || "Unknown";
          }
        } catch (error) {
          // User might not exist, continue with email or fallback
          console.error(`Failed to fetch user ${log.userId}:`, error);
          userName = log.userEmail || "Unknown";
        }
      } else if (log.userEmail) {
        userName = log.userEmail;
      }

      // Get user initials
      const initials = userName === "System" 
        ? "SYS" 
        : userName === "Unknown"
        ? "UN"
        : userName
            .split(" ")
            .map((n) => n[0])
            .join("")
            .toUpperCase()
            .slice(0, 2);

      // Format action and resource for display
      const actionDisplay = log.action;
      const resourceDisplay = log.resource;

      return {
        id: log.id,
        timestamp: log.createdAt,
        user: {
          name: userName,
          initials,
          image: userImage,
        },
        action: actionDisplay,
        resource: resourceDisplay,
        details: log.details,
        status: log.status as "SUCCESS" | "FAILED" | "PENDING",
      };
    })
  );

  return logsWithUsers;
}
