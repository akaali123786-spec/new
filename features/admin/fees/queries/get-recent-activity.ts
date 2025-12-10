"use server";

import { db } from "@/lib/db";
import { LogType } from "@prisma/client";
import { getAuthOrRedirect } from "@/features/auth/queries/get-auth-or-redirect";

export async function getRecentActivity(limit: number = 4, type?: LogType) {
  await getAuthOrRedirect();
  const logs = await db.activityLog.findMany({
    where: type ? { type } : undefined,
    orderBy: {
      createdAt: "desc",
    },
    take: limit,
  });

  // Fetch user information for each log
  const logsWithUsers = await Promise.all(
    logs.map(async (log) => {
      let user = null;
      try {
        user = await db.user.findUnique({
          where: { id: log.creatorUserId },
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
      } catch (error) {
        // User might not exist, continue without user info
        console.error(`Failed to fetch user ${log.creatorUserId}:`, error);
      }

      // Determine user display name
      let userName = "System";
      if (user) {
        if (user.staff) {
          userName = user.staff.name;
        } else if (user.student) {
          userName = `${user.student.firstName} ${user.student.lastName}`;
        } else if (user.firstName || user.lastName) {
          userName = `${user.firstName || ""} ${user.lastName || ""}`.trim();
        } else {
          userName = user.email;
        }
      }

      // Get user initials
      const initials = userName === "System" 
        ? "SYS" 
        : userName
            .split(" ")
            .map((n) => n[0])
            .join("")
            .toUpperCase()
            .slice(0, 2);

      return {
        id: log.id,
        type: log.type,
        action: log.action,
        description: log.description,
        affectedId: log.affectedId,
        creatorUserId: log.creatorUserId,
        metadata: log.metadata ? JSON.parse(log.metadata) : null,
        createdAt: log.createdAt,
        user: {
          name: userName,
          initials,
          image: null, // Can be enhanced later if user avatars are added
        },
      };
    })
  );

  return logsWithUsers;
}

