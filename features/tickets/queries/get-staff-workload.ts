"use server";

import { db } from "@/lib/db";
import { StaffStatus, TicketStatus, TicketType } from "@prisma/client";
import { getAuthOrRedirect } from "@/features/auth/queries/get-auth-or-redirect";

export interface StaffWorkload {
  staffId: string;
  openTickets: number;
  inProgressTickets: number;
  totalActiveTickets: number;
  resolvedTickets: number; // For context
}

/**
 * Gets workload (ticket counts) for all active staff members
 */
export async function getStaffWorkload(): Promise<Map<string, StaffWorkload>> {
  await getAuthOrRedirect();

  // Get all active staff
  const staff = await db.staff.findMany({
    where: {
      status: StaffStatus.ACTIVE,
    },
    select: {
      id: true,
    },
  });

  const staffIds = staff.map((s) => s.id);
  const workloadMap = new Map<string, StaffWorkload>();

  // Initialize all staff with zero workload
  staffIds.forEach((id) => {
    workloadMap.set(id, {
      staffId: id,
      openTickets: 0,
      inProgressTickets: 0,
      totalActiveTickets: 0,
      resolvedTickets: 0,
    });
  });

  // Get ticket counts grouped by assigned staff (excluding archived tickets)
  const ticketCounts = await db.ticket.groupBy({
    by: ["assignedToId", "status"],
    where: {
      assignedToId: {
        in: staffIds,
      },
      archived: false, // Exclude archived tickets from workload
    },
    _count: {
      id: true,
    },
  });

  // Aggregate counts
  ticketCounts.forEach((count) => {
    if (!count.assignedToId) return;

    const workload = workloadMap.get(count.assignedToId);
    if (!workload) return;

    if (count.status === TicketStatus.OPEN) {
      workload.openTickets += count._count.id;
    } else if (count.status === TicketStatus.IN_PROGRESS) {
      workload.inProgressTickets += count._count.id;
    } else if (count.status === TicketStatus.RESOLVED) {
      workload.resolvedTickets += count._count.id;
    }

    workload.totalActiveTickets =
      workload.openTickets + workload.inProgressTickets;
  });

  return workloadMap;
}

/**
 * Gets workload for a specific staff member
 */
export async function getStaffMemberWorkload(
  staffId: string
): Promise<StaffWorkload> {
  await getAuthOrRedirect();

  const [openCount, inProgressCount, resolvedCount] = await Promise.all([
    db.ticket.count({
      where: {
        assignedToId: staffId,
        status: TicketStatus.OPEN,
        archived: false, // Exclude archived tickets
      },
    }),
    db.ticket.count({
      where: {
        assignedToId: staffId,
        status: TicketStatus.IN_PROGRESS,
        archived: false, // Exclude archived tickets
      },
    }),
    db.ticket.count({
      where: {
        assignedToId: staffId,
        status: TicketStatus.RESOLVED,
        archived: false, // Exclude archived tickets
      },
    }),
  ]);

  return {
    staffId,
    openTickets: openCount,
    inProgressTickets: inProgressCount,
    totalActiveTickets: openCount + inProgressCount,
    resolvedTickets: resolvedCount,
  };
}

