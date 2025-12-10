"use server";

import { db } from "@/lib/db";
import { isAdmin } from "@/features/auth/queries/is-admin";
import { logSuccess, logFailure } from "@/lib/audit/log-audit-event";
import { getAuthOrRedirect } from "@/features/auth/queries/get-auth-or-redirect";

interface UpdateAcademicYearParams {
  academicYearId: string;
  startDate?: Date;
  endDate?: Date;
}

export async function updateAcademicYear({
  academicYearId,
  startDate,
  endDate,
}: UpdateAcademicYearParams) {
  await isAdmin();

  const academicYear = await db.academicYear.findUnique({
    where: { id: academicYearId },
  });

  if (!academicYear) {
    throw new Error("Academic year not found");
  }

  // Validate dates if both are provided
  if (startDate && endDate && startDate >= endDate) {
    throw new Error("Start date must be before end date");
  }

  try {
    const auth = await getAuthOrRedirect();
    const updated = await db.academicYear.update({
      where: { id: academicYearId },
      data: {
        ...(startDate && { startDate }),
        ...(endDate && { endDate }),
      },
    });

    await logSuccess("UPDATE", "AcademicYear", {
      userId: auth.user.id,
      userEmail: auth.user.email,
      details: `Updated academic year "${updated.year}" dates${startDate ? ` - Start: ${startDate.toLocaleDateString()}` : ""}${endDate ? ` - End: ${endDate.toLocaleDateString()}` : ""}`,
      metadata: {
        academicYearId: updated.id,
        year: updated.year,
        startDate: startDate?.toISOString(),
        endDate: endDate?.toISOString(),
      },
    });

    return updated;
  } catch (error) {
    const auth = await getAuthOrRedirect();
    await logFailure("UPDATE", "AcademicYear", {
      userId: auth.user.id,
      userEmail: auth.user.email,
      details: `Failed to update academic year: ${error instanceof Error ? error.message : "Unknown error"}`,
    });
    throw error;
  }
}
