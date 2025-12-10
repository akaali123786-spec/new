"use server";

import { db } from "@/lib/db";
import { isAdmin } from "@/features/auth/queries/is-admin";
import { logSuccess, logFailure } from "@/lib/audit/log-audit-event";
import { getAuthOrRedirect } from "@/features/auth/queries/get-auth-or-redirect";

interface CreateAcademicYearParams {
  year: string; // e.g., "2024-2025"
  startDate: Date;
  endDate: Date;
  isActive?: boolean;
}

export async function createAcademicYear({
  year,
  startDate,
  endDate,
  isActive = false,
}: CreateAcademicYearParams) {
  await isAdmin();

  // If setting as active, deactivate all others first
  if (isActive) {
    await db.academicYear.updateMany({
      where: { isActive: true },
      data: { isActive: false },
    });
  }

  try {
    const auth = await getAuthOrRedirect();
    const academicYear = await db.academicYear.create({
      data: {
        year,
        startDate,
        endDate,
        isActive,
      },
    });

    await logSuccess("CREATE", "AcademicYear", {
      userId: auth.user.id,
      userEmail: auth.user.email,
      details: `Created academic year "${year}"${isActive ? " and set as active" : ""} - Period: ${startDate.toLocaleDateString()} to ${endDate.toLocaleDateString()}`,
      metadata: {
        academicYearId: academicYear.id,
        year,
        startDate: startDate.toISOString(),
        endDate: endDate.toISOString(),
        isActive,
      },
    });

    return academicYear;
  } catch (error) {
    const auth = await getAuthOrRedirect();
    await logFailure("CREATE", "AcademicYear", {
      userId: auth.user.id,
      userEmail: auth.user.email,
      details: `Failed to create academic year: ${error instanceof Error ? error.message : "Unknown error"}`,
    });
    throw error;
  }
}


