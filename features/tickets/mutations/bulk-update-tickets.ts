"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";
import { isAdmin } from "@/features/auth/queries/is-admin";
import { TicketStatus } from "@prisma/client";

interface BulkUpdateTicketsParams {
  ticketIds: string[];
  status?: TicketStatus;
  assignedToId?: string | null;
}

export async function bulkUpdateTickets({
  ticketIds,
  status,
  assignedToId,
}: BulkUpdateTicketsParams): Promise<{ ok: true; count: number } | { ok: false; message: string }> {
  try {
    // Check admin access
    await isAdmin();

    if (!ticketIds.length) {
      return { ok: false, message: "No tickets selected" };
    }

    // Verify tickets exist
    const tickets = await prisma.ticket.findMany({
      where: { id: { in: ticketIds } },
      select: { id: true, status: true },
    });

    if (tickets.length === 0) {
      return { ok: false, message: "No valid tickets found" };
    }

    // Verify assigned staff exists if provided
    if (assignedToId && assignedToId !== "Unassigned") {
      const staff = await prisma.staff.findUnique({
        where: { id: assignedToId },
        select: { id: true, name: true },
      });

      if (!staff) {
        return { ok: false, message: "Assigned staff member not found" };
      }
    }

    // Prepare update data
    const updateData: any = {};
    if (status !== undefined) {
      updateData.status = status;
    }
    if (assignedToId !== undefined) {
      updateData.assignedToId = assignedToId && assignedToId !== "Unassigned" ? assignedToId : null;
    }

    // Bulk update tickets
    const result = await prisma.ticket.updateMany({
      where: { id: { in: ticketIds } },
      data: updateData,
    });

    // Create history entries for each ticket
    if (status) {
      const historyEntries = ticketIds.map((ticketId) => ({
        ticketId,
        status,
        description: `Bulk status change to ${status}`,
      }));

      await prisma.ticketHistory.createMany({
        data: historyEntries,
      });
    }

    // Revalidate paths
    revalidatePath("/admin/tickets");

    return { ok: true, count: result.count };
  } catch (error) {
    console.error("Error bulk updating tickets:", error);
    return {
      ok: false,
      message: error instanceof Error ? error.message : "Failed to update tickets",
    };
  }
}

/**
 * Archive resolved tickets (soft archive by just hiding from default view)
 * This clears resolved tickets from the main view
 */
export async function archiveResolvedTickets(): Promise<{ ok: true; count: number } | { ok: false; message: string }> {
  try {
    // Check admin access
    await isAdmin();

    // Count resolved tickets that are not already archived
    const resolvedCount = await prisma.ticket.count({
      where: { 
        status: TicketStatus.RESOLVED,
        archived: false,
      },
    });

    if (resolvedCount === 0) {
      return { ok: false, message: "No resolved tickets to archive" };
    }

    // Get resolved tickets that are not archived
    const resolvedTickets = await prisma.ticket.findMany({
      where: { 
        status: TicketStatus.RESOLVED,
        archived: false,
      },
      select: { id: true },
    });

    // Mark tickets as archived
    const result = await prisma.ticket.updateMany({
      where: { 
        id: { in: resolvedTickets.map(t => t.id) },
      },
      data: {
        archived: true,
        archivedAt: new Date(),
      },
    });

    // Create history entries marking them as archived
    const historyEntries = resolvedTickets.map((ticket) => ({
      ticketId: ticket.id,
      status: TicketStatus.RESOLVED,
      description: "Ticket archived by administrator",
    }));

    await prisma.ticketHistory.createMany({
      data: historyEntries,
    });

    // Revalidate paths
    revalidatePath("/admin/tickets");

    return { ok: true, count: result.count };
  } catch (error) {
    console.error("Error archiving tickets:", error);
    return {
      ok: false,
      message: error instanceof Error ? error.message : "Failed to archive tickets",
    };
  }
}

