"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";
import { isAdmin } from "@/features/auth/queries/is-admin";
import { TicketStatus } from "@prisma/client";

interface UpdateTicketParams {
  ticketId: string;
  status?: TicketStatus;
  assignedToId?: string | null;
  comment?: string;
}

export async function updateTicket({
  ticketId,
  status,
  assignedToId,
  comment,
}: UpdateTicketParams): Promise<{ ok: true } | { ok: false; message: string }> {
  try {
    // Check admin access
    await isAdmin();

    // Verify ticket exists
    const ticket = await prisma.ticket.findUnique({
      where: { id: ticketId },
      select: { id: true, status: true, assignedToId: true },
    });

    if (!ticket) {
      return { ok: false, message: "Ticket not found" };
    }

    // Verify assigned staff exists if provided
    if (assignedToId && assignedToId !== "Unassigned") {
      const staff = await prisma.staff.findUnique({
        where: { id: assignedToId },
        select: { id: true },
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

    // Update ticket
    const updatedTicket = await prisma.ticket.update({
      where: { id: ticketId },
      data: updateData,
    });

    // Create history entry if status changed
    if (status && status !== ticket.status) {
      await prisma.ticketHistory.create({
        data: {
          ticketId: ticketId,
          status: status,
          description: comment && comment.trim() 
            ? `${comment.trim()} (Status changed from ${ticket.status} to ${status})`
            : `Status changed from ${ticket.status} to ${status}`,
        },
      });
    } else if (comment && comment.trim()) {
      // If status didn't change but there's a comment, add it as a separate history entry
      await prisma.ticketHistory.create({
        data: {
          ticketId: ticketId,
          status: updatedTicket.status,
          description: comment.trim(),
        },
      });
    }

    // Create history entry if assignment changed (only if status didn't change, to avoid duplicate entries)
    if (assignedToId !== undefined && assignedToId !== ticket.assignedToId && !status) {
      const staffName = assignedToId && assignedToId !== "Unassigned"
        ? (await prisma.staff.findUnique({ where: { id: assignedToId }, select: { name: true } }))?.name || "staff member"
        : "Unassigned";
      
      await prisma.ticketHistory.create({
        data: {
          ticketId: ticketId,
          status: updatedTicket.status,
          description: assignedToId && assignedToId !== "Unassigned"
            ? `Ticket assigned to ${staffName}`
            : "Ticket unassigned",
        },
      });
    } else if (assignedToId !== undefined && assignedToId !== ticket.assignedToId && status) {
      // If both status and assignment changed, include assignment in the status change entry
      const staffName = assignedToId && assignedToId !== "Unassigned"
        ? (await prisma.staff.findUnique({ where: { id: assignedToId }, select: { name: true } }))?.name || "staff member"
        : "Unassigned";
      
      // Update the last history entry to include assignment info
      const lastHistory = await prisma.ticketHistory.findFirst({
        where: { ticketId: ticketId },
        orderBy: { createdAt: 'desc' },
      });
      
      if (lastHistory) {
        await prisma.ticketHistory.update({
          where: { id: lastHistory.id },
          data: {
            description: `${lastHistory.description}. ${assignedToId && assignedToId !== "Unassigned" ? `Assigned to ${staffName}` : "Unassigned"}`,
          },
        });
      }
    }

    // Revalidate paths
    revalidatePath("/admin/tickets");
    revalidatePath(`/tickets/${ticketId}`);

    return { ok: true };
  } catch (error) {
    console.error("Error updating ticket:", error);
    return {
      ok: false,
      message: error instanceof Error ? error.message : "Failed to update ticket",
    };
  }
}










