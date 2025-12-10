"use server";

import { db } from "@/lib/db";
import { getAuthOrRedirect } from "@/features/auth/queries/get-auth-or-redirect";
import { StaffStatus, StaffDesignation } from "@prisma/client";

export interface StaffDistribution {
  designation: string;
  designationName: string;
  staffCount: number;
}

export async function getStaffDistribution(): Promise<StaffDistribution[]> {
  await getAuthOrRedirect();

  const staff = await db.staff.findMany({
    where: {
      status: StaffStatus.ACTIVE,
    },
    select: {
      designation: true,
    },
  });

  // Group by designation
  const designationMap = new Map<string, number>();

  for (const member of staff) {
    const designation = member.designation;
    designationMap.set(designation, (designationMap.get(designation) || 0) + 1);
  }

  // Map designation to readable name
  const designationNames: Record<StaffDesignation, string> = {
    [StaffDesignation.TEACHER]: "Teacher",
    [StaffDesignation.DRIVER]: "Driver",
    [StaffDesignation.ATTENDANT]: "Attendant",
    [StaffDesignation.ADMIN]: "Administrator",
    [StaffDesignation.IT_MANAGER]: "IT Manager",
    [StaffDesignation.ACADEMIC_COORDINATOR]: "Academic Coordinator",
    [StaffDesignation.ADMINISTRATIVE_COORDINATOR]: "Administrative Coordinator",
    [StaffDesignation.FINANCE_COORDINATOR]: "Finance Coordinator",
    [StaffDesignation.TRANSPORT_COORDINATOR]: "Transport Coordinator",
    [StaffDesignation.SAFETY_COORDINATOR]: "Safety Coordinator",
    [StaffDesignation.GENERAL_ISSUE_COORDINATOR]: "General Issue Coordinator",
  };

  return Array.from(designationMap.entries())
    .map(([designation, count]) => ({
      designation,
      designationName: designationNames[designation as StaffDesignation] || designation.replace(/_/g, " "),
      staffCount: count,
    }))
    .sort((a, b) => a.designationName.localeCompare(b.designationName));
}
