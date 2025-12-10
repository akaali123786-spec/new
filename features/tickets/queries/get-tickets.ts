"use server";

import { prisma } from "@/lib/db";
import { TicketStatus, TicketPriority, TicketType } from "@prisma/client";

export async function getTickets() {
  const tickets = await prisma.ticket.findMany({
    where: {
      archived: false, // Exclude archived tickets by default
    },
    include: {
      createdBy: {
        select: {
          id: true,
          firstName: true,
          lastName: true,
          primaryEmail: true,
          enrollments: {
            where: {
              academicYear: {
                isActive: true,
              },
            },
            select: {
              rollNumber: true,
            },
            take: 1,
          },
        },
      },
      assignedTo: {
        select: {
          id: true,
          name: true,
          email: true,
        },
      },
      resolvedBy: {
        select: {
          id: true,
          name: true,
          email: true,
        },
      },
      comments: {
        orderBy: {
          createdAt: "asc",
        },
        include: {
          createdByStaff: {
            select: {
              name: true,
            },
          },
          createdByStudent: {
            select: {
              firstName: true,
              lastName: true,
            },
          },
        },
      },
      history: {
        orderBy: {
          createdAt: "asc", // Order by ascending for chronological timeline
        },
      },
    },
    orderBy: {
      createdAt: "desc",
    },
  });

  return tickets;
}

