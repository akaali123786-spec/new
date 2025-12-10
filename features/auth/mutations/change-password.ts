"use server";

import { db } from "@/lib/db";
import { getAuthOrRedirect } from "@/features/auth/queries/get-auth-or-redirect";
import { logSuccess, logFailure } from "@/lib/audit/log-audit-event";

export async function changePassword(
  currentPassword: string,
  newPassword: string,
  confirmPassword: string
): Promise<{ ok: true } | { ok: false; message: string }> {
  try {
    // Get current user
    const { user } = await getAuthOrRedirect();

    // Validate inputs
    if (!currentPassword || !newPassword || !confirmPassword) {
      return {
        ok: false,
        message: "All password fields are required",
      };
    }

    // Check if new password and confirm password match
    if (newPassword !== confirmPassword) {
      return {
        ok: false,
        message: "New password and confirm password do not match",
      };
    }

    // Check if new password is different from current password
    if (currentPassword === newPassword) {
      return {
        ok: false,
        message: "New password must be different from current password",
      };
    }

    // Get user from database to verify current password
    const dbUser = await db.user.findUnique({
      where: { id: user.id },
      select: { password: true },
    });

    if (!dbUser) {
      return {
        ok: false,
        message: "User not found",
      };
    }

    // Verify current password
    // NOTE: Currently passwords are stored as plain text in the database
    // For production, you should migrate to hashed passwords using @node-rs/argon2 or bcrypt
    if (dbUser.password !== currentPassword) {
      await logFailure("PASSWORD_CHANGE", "User", {
        userId: user.id,
        userEmail: user.email,
        details: "Password change failed: Incorrect current password",
      });
      return {
        ok: false,
        message: "Current password is incorrect",
      };
    }

    // Update password
    await db.user.update({
      where: { id: user.id },
      data: { password: newPassword },
    });

    // Log successful password change
    await logSuccess("PASSWORD_CHANGE", "User", {
      userId: user.id,
      userEmail: user.email,
      details: "Password changed successfully",
    });

    return { ok: true };
  } catch (error: any) {
    console.error("Error changing password:", error);
    return {
      ok: false,
      message: error.message || "Failed to change password",
    };
  }
}
