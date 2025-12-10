"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";
import { isAdmin } from "@/features/auth/queries/is-admin";
import { TicketType, TicketSubOption, TicketPriority, TicketStatus } from "@prisma/client";

interface CreateTicketParams {
  title: string;
  description: string;
  type: string;
  subOption?: string;
  priority: "low" | "medium" | "high";
  studentId: string;
  assignedToId?: string;
}

/**
 * Maps UI type string to database TicketType enum
 */
function mapTypeToEnum(type: string): TicketType {
  const typeMap: Record<string, TicketType> = {
    "Technical Issue": TicketType.GENERAL_ISSUE,
    "Academic Inquiry": TicketType.ACADEMIC_ISSUE,
    "Administrative": TicketType.ADMINISTRATIVE_ISSUE,
    "Facilities": TicketType.GENERAL_ISSUE,
  };
  return typeMap[type] || TicketType.GENERAL_ISSUE;
}

/**
 * Maps UI priority to database TicketPriority enum
 */
function mapPriorityToEnum(priority: "low" | "medium" | "high"): TicketPriority {
  const priorityMap: Record<string, TicketPriority> = {
    low: TicketPriority.LOW,
    medium: TicketPriority.MEDIUM,
    high: TicketPriority.HIGH,
  };
  return priorityMap[priority] || TicketPriority.MEDIUM;
}

/**
 * Maps UI type to default subOption
 */
function getDefaultSubOption(type: string): TicketSubOption {
  const subOptionMap: Record<string, TicketSubOption> = {
    "Technical Issue": TicketSubOption.OTHER,
    "Academic Inquiry": TicketSubOption.OTHER_ACADEMIC_ISSUE,
    "Administrative": TicketSubOption.OTHER_ADMINISTRATIVE_ISSUE,
    "Facilities": TicketSubOption.OTHER,
  };
  return subOptionMap[type] || TicketSubOption.OTHER;
}

export async function createTicket({
  title,
  description,
  type,
  subOption,
  priority,
  studentId,
  assignedToId,
}: CreateTicketParams): Promise<{ ok: true; ticketId: string } | { ok: false; message: string }> {
  try {
    // Check admin access
    await isAdmin();

    // Validate inputs
    if (!title.trim()) {
      return { ok: false, message: "Title is required" };
    }
    if (!description.trim()) {
      return { ok: false, message: "Description is required" };
    }
    if (!studentId) {
      return { ok: false, message: "Student is required" };
    }

    // Verify student exists and get enrollment info
    const student = await prisma.student.findUnique({
      where: { id: studentId },
      select: {
        id: true,
        firstName: true,
        lastName: true,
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
    });

    if (!student) {
      return { ok: false, message: "Student not found" };
    }

    const studentName = `${student.firstName} ${student.lastName}`.trim();
    const rollNumber = student.enrollments?.[0]?.rollNumber || '';
    const studentDisplay = rollNumber ? `${studentName} (${rollNumber})` : studentName;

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

    // Create ticket
    const ticket = await prisma.ticket.create({
      data: {
        title: title.trim(),
        description: description.trim(),
        type: mapTypeToEnum(type),
        subOption: subOption ? (subOption as TicketSubOption) : getDefaultSubOption(type),
        priority: mapPriorityToEnum(priority),
        status: TicketStatus.OPEN,
        createdById: studentId,
        assignedToId: assignedToId && assignedToId !== "Unassigned" ? assignedToId : null,
      },
    });

    // Get assigned staff name if assigned
    let assignedStaffName = '';
    if (assignedToId && assignedToId !== "Unassigned") {
      const assignedStaff = await prisma.staff.findUnique({
        where: { id: assignedToId },
        select: { name: true },
      });
      assignedStaffName = assignedStaff?.name || 'staff member';
    }

    // Create initial history entry
    await prisma.ticketHistory.create({
      data: {
        ticketId: ticket.id,
        status: TicketStatus.OPEN,
        description: `Created by Admin for ${studentDisplay}${assignedToId && assignedToId !== "Unassigned" ? `. Assigned to ${assignedStaffName}.` : "."}`,
      },
    });

    // Create assignment history entry if assigned
    if (assignedToId && assignedToId !== "Unassigned") {
      await prisma.ticketHistory.create({
        data: {
          ticketId: ticket.id,
          status: TicketStatus.OPEN,
          description: `Ticket assigned to ${assignedStaffName}`,
        },
      });
    }

    // Revalidate paths
    revalidatePath("/admin/tickets");
    revalidatePath(`/tickets/${ticket.id}`);

    return { ok: true, ticketId: ticket.id };
  } catch (error) {
    console.error("Error creating ticket:", error);
    return {
      ok: false,
      message: error instanceof Error ? error.message : "Failed to create ticket",
    };
  }
}

