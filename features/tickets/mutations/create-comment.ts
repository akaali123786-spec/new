"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";
import { isAdmin } from "@/features/auth/queries/is-admin";
import { getAuthOrRedirect } from "@/features/auth/queries/get-auth-or-redirect";

interface CreateCommentParams {
  ticketId: string;
  content: string;
  isInternal?: boolean;
}

export async function createComment({
  ticketId,
  content,
  isInternal = false,
}: CreateCommentParams): Promise<{ ok: true; commentId: string } | { ok: false; message: string }> {
  try {
    // Check admin access
    await isAdmin();

    // Get current user (admin)
    const { user } = await getAuthOrRedirect(true);
    if (!user) {
      return { ok: false, message: "User not authenticated" };
    }

    // Get admin user to find staff ID
    const adminUser = await prisma.user.findUnique({
      where: { id: user.id },
      select: { id: true },
    });

    if (!adminUser) {
      return { ok: false, message: "Admin user not found" };
    }

    // Find staff member associated with this admin user
    // For now, we'll need to find staff by email or create a way to link them
    // Let's get the ticket first to see if we can get staff info
    const ticket = await prisma.ticket.findUnique({
      where: { id: ticketId },
      select: { id: true },
    });

    if (!ticket) {
      return { ok: false, message: "Ticket not found" };
    }

    // For admin comments, we'll try to find a staff member
    // If not found, we'll create the comment without staff association
    // This is a limitation - ideally we'd have a User -> Staff relationship
    const staffMember = await prisma.staff.findFirst({
      where: {
        email: user.email || "",
      },
      select: { id: true },
    });

    // Create comment
    const comment = await prisma.ticketComment.create({
      data: {
        ticketId: ticketId,
        content: content.trim(),
        isInternal: isInternal,
        createdByStaffId: staffMember?.id || null,
      },
    });

    // Revalidate paths
    revalidatePath("/admin/tickets");
    revalidatePath(`/tickets/${ticketId}`);

    return { ok: true, commentId: comment.id };
  } catch (error) {
    console.error("Error creating comment:", error);
    return {
      ok: false,
      message: error instanceof Error ? error.message : "Failed to create comment",
    };
  }
}










