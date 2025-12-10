"use server";

import { db } from "@/lib/db";
import { isAdmin } from "@/features/auth/queries/is-admin";
import { logSuccess, logFailure } from "@/lib/audit/log-audit-event";
import { getAuthOrRedirect } from "@/features/auth/queries/get-auth-or-redirect";

export async function deleteStaff(id: string) {
  // Check admin access
  await isAdmin();

  if (!id) {
    throw new Error("Staff ID is required");
  }

  // Check if staff is assigned to any routes
  const driverRoutes = await db.transportRoute.count({
    where: { driverId: id },
  });

  const attendantRoutes = await db.transportRoute.count({
    where: { attendantId: id },
  });

  if (driverRoutes > 0 || attendantRoutes > 0) {
    throw new Error("Cannot delete staff member assigned to transport routes. Please reassign routes first.");
  }

  try {
    const auth = await getAuthOrRedirect();
    // Get staff details before deletion for logging
    const staff = await db.staff.findUnique({
      where: { id },
      select: { id: true, name: true, email: true },
    });

    await db.staff.delete({
      where: { id },
    });

    await logSuccess("DELETE", "Staff", {
      userId: auth.user.id,
      userEmail: auth.user.email,
      details: `Deleted staff member "${staff?.name || id}" (${staff?.email || "N/A"})`,
      metadata: { staffId: id, name: staff?.name, email: staff?.email },
    });

    return { success: true };
  } catch (error) {
    const auth = await getAuthOrRedirect();
    await logFailure("DELETE", "Staff", {
      userId: auth.user.id,
      userEmail: auth.user.email,
      details: `Failed to delete staff (ID: ${id}): ${error instanceof Error ? error.message : "Unknown error"}`,
    });
    throw error;
  }
}

