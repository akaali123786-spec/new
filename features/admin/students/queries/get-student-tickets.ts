"use server";

import { db } from "@/lib/db";
import { getAuthOrRedirect } from "@/features/auth/queries/get-auth-or-redirect";

export async function getStudentTickets(studentId: string) {
  await getAuthOrRedirect();
  
  const tickets = await db.ticket.findMany({
    where: {
      createdById: studentId,
    },
    include: {
      assignedTo: {
        select: {
          id: true,
          name: true,
        },
      },
      resolvedBy: {
        select: {
          id: true,
          name: true,
        },
      },
      history: {
        orderBy: {
          createdAt: "asc",
        },
        include: {
          changedBy: {
            select: {
              id: true,
              name: true,
            },
          },
        },
      },
      comments: {
        orderBy: {
          createdAt: "asc",
        },
        include: {
          createdByStaff: {
            select: {
              id: true,
              name: true,
            },
          },
          createdByStudent: {
            select: {
              id: true,
              firstName: true,
              lastName: true,
            },
          },
        },
      },
    },
    orderBy: {
      createdAt: "desc",
    },
  });

  return tickets.map((ticket) => ({
    id: ticket.id,
    title: ticket.title,
    description: ticket.description,
    status: ticket.status,
    type: ticket.type,
    subOption: ticket.subOption,
    priority: ticket.priority,
    assignedTo: ticket.assignedTo ? {
      id: ticket.assignedTo.id,
      name: ticket.assignedTo.name,
    } : null,
    resolvedBy: ticket.resolvedBy ? {
      id: ticket.resolvedBy.id,
      name: ticket.resolvedBy.name,
    } : null,
    resolvedAt: ticket.resolvedAt?.toISOString() || null,
    createdAt: ticket.createdAt.toISOString(),
    updatedAt: ticket.updatedAt.toISOString(),
    history: ticket.history.map((h) => ({
      id: h.id,
      status: h.status,
      description: h.description,
      changedBy: h.changedBy ? {
        id: h.changedBy.id,
        name: h.changedBy.name,
      } : null,
      createdAt: h.createdAt.toISOString(),
    })),
    comments: ticket.comments.map((c) => ({
      id: c.id,
      content: c.content,
      isInternal: c.isInternal,
      createdByStaff: c.createdByStaff ? {
        id: c.createdByStaff.id,
        name: c.createdByStaff.name,
      } : null,
      createdByStudent: c.createdByStudent ? {
        id: c.createdByStudent.id,
        name: `${c.createdByStudent.firstName} ${c.createdByStudent.lastName}`,
      } : null,
      createdAt: c.createdAt.toISOString(),
    })),
  }));
}

