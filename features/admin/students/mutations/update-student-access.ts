"use server";

import { db } from "@/lib/db";
import { UserStatus, StudentStatus } from "@prisma/client";
import { getAuthOrRedirect } from "@/features/auth/queries/get-auth-or-redirect";
import { isAdmin } from "@/features/auth/queries/is-admin";
import { logSuccess, logFailure } from "@/lib/audit/log-audit-event";

interface UpdateStudentAccessParams {
  studentId: string;
  action: "disable_login" | "enable_login" | "suspend_account" | "unsuspend_account";
  reason?: string;
}

export async function updateStudentAccess({
  studentId,
  action,
  reason,
}: UpdateStudentAccessParams): Promise<{ ok: true } | { ok: false; message: string }> {
  try {
    // Check admin access
    await isAdmin();
    const { user: currentUser } = await getAuthOrRedirect(true);

    // Get student and associated user
    const student = await db.student.findUnique({
      where: { id: studentId },
      include: {
        user: {
          select: {
            id: true,
            status: true,
            email: true,
          },
        },
      },
    });

    if (!student) {
      return { ok: false, message: "Student not found" };
    }

    if (!student.user) {
      return { ok: false, message: "No user account associated with this student" };
    }

    const updates: any = {};

    switch (action) {
      case "disable_login":
        updates.status = UserStatus.INACTIVE;
        await db.user.update({
          where: { id: student.user.id },
          data: { status: UserStatus.INACTIVE },
        });
        await logSuccess("UPDATE_USER_ACCESS", "User", {
          userId: student.user.id,
          userEmail: student.user.email,
          details: "Login access disabled",
          metadata: { studentId, action: "disable_login" },
        });
        break;

      case "enable_login":
        updates.status = UserStatus.ACTIVE;
        await db.user.update({
          where: { id: student.user.id },
          data: { status: UserStatus.ACTIVE },
        });
        await logSuccess("UPDATE_USER_ACCESS", "User", {
          userId: student.user.id,
          userEmail: student.user.email,
          details: "Login access enabled",
          metadata: { studentId, action: "enable_login" },
        });
        break;

      case "suspend_account":
        // Update both student status and user status
        const suspendReason = reason || "Account suspended by administrator";
        await db.student.update({
          where: { id: studentId },
          data: {
            status: StudentStatus.SUSPENDED,
            suspendedAt: new Date(),
            suspendedReason: suspendReason,
            suspendedBy: currentUser?.id || null,
          },
        });
        await db.user.update({
          where: { id: student.user.id },
          data: {
            status: UserStatus.SUSPENDED,
            suspendedAt: new Date(),
            suspendedReason: suspendReason,
            suspendedBy: currentUser?.id || null,
          },
        });
        await logSuccess("SUSPEND_STUDENT", "Student", {
          studentId,
          details: `Account suspended: ${suspendReason}`,
          metadata: { action: "suspend_account", reason: suspendReason },
        });
        break;

      case "unsuspend_account":
        // Update both student status and user status
        await db.student.update({
          where: { id: studentId },
          data: {
            status: StudentStatus.ACTIVE,
            unsuspendedAt: new Date(),
            unsuspendedBy: currentUser?.id || null,
          },
        });
        await db.user.update({
          where: { id: student.user.id },
          data: {
            status: UserStatus.ACTIVE,
            // Clear suspension fields on User model (User model doesn't have unsuspendedAt/unsuspendedBy)
            suspendedAt: null,
            suspendedReason: null,
            suspendedBy: null,
          },
        });
        await logSuccess("UNSUSPEND_STUDENT", "Student", {
          studentId,
          details: "Account unsuspended",
          metadata: { action: "unsuspend_account" },
        });
        break;
    }

    return { ok: true };
  } catch (error) {
    console.error("Error updating student access:", error);
    await logFailure("UPDATE_STUDENT_ACCESS", "Student", {
      studentId,
      details: `Failed to ${action}: ${error instanceof Error ? error.message : "Unknown error"}`,
    });
    return {
      ok: false,
      message: error instanceof Error ? error.message : "Failed to update student access",
    };
  }
}

