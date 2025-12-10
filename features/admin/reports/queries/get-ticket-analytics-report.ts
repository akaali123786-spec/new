"use server";

import { db } from "@/lib/db";
import { getAuthOrRedirect } from "@/features/auth/queries/get-auth-or-redirect";
import { TicketStatus, TicketType, TicketPriority } from "@prisma/client";

export interface TicketAnalyticsReportItem {
  id: string;
  title: string;
  type: string;
  status: string;
  priority: string;
  createdBy: string;
  createdDate: Date;
  assignedTo: string | null;
  resolvedDate: Date | null;
  resolutionTime: number | null; // in days
}

export async function getTicketAnalyticsReport(
  startDate?: Date,
  endDate?: Date,
  status?: TicketStatus,
  type?: TicketType,
  priority?: TicketPriority
): Promise<TicketAnalyticsReportItem[]> {
  await getAuthOrRedirect();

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

  if (status) {
    where.status = status;
  }

  if (type) {
    where.type = type;
  }

  if (priority) {
    where.priority = priority;
  }

  const tickets = await db.ticket.findMany({
    where,
    include: {
      createdBy: {
        select: {
          firstName: true,
          lastName: true,
        },
      },
      assignedTo: {
        select: {
          name: true,
        },
      },
      history: {
        where: {
          status: TicketStatus.RESOLVED,
        },
        orderBy: {
          createdAt: "desc",
        },
        take: 1,
      },
    },
    orderBy: {
      createdAt: "desc",
    },
  });

  return tickets.map((ticket) => {
    const createdDate = ticket.createdAt;
    const resolvedDate = ticket.history[0]?.createdAt || null;
    const resolutionTime = resolvedDate
      ? Math.ceil((resolvedDate.getTime() - createdDate.getTime()) / (1000 * 60 * 60 * 24))
      : null;

    return {
      id: ticket.id,
      title: ticket.title,
      type: ticket.type.replace(/_/g, " "),
      status: ticket.status.replace(/_/g, " "),
      priority: ticket.priority.replace(/_/g, " "),
      createdBy: ticket.createdBy
        ? `${ticket.createdBy.firstName} ${ticket.createdBy.lastName}`
        : "Unknown",
      createdDate: createdDate,
      assignedTo: ticket.assignedTo?.name || null,
      resolvedDate: resolvedDate,
      resolutionTime: resolutionTime,
    };
  });
}





