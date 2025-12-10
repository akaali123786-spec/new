"use server";

import { db } from "@/lib/db";
import { getAuthOrRedirect } from "@/features/auth/queries/get-auth-or-redirect";
import { StaffStatus, StaffDesignation } from "@prisma/client";

export interface StaffDistributionReportItem {
  designation: string;
  designationName: string;
  staffCount: number;
  staff: Array<{
    id: string;
    name: string;
    email: string;
    phone: string;
    status: string;
  }>;
}

export async function getStaffDistributionReport(
  designation?: StaffDesignation,
  status?: StaffStatus
): Promise<StaffDistributionReportItem[]> {
  await getAuthOrRedirect();

  const staff = await db.staff.findMany({
    where: {
      ...(designation && { designation }),
      ...(status && { status }),
    },
    select: {
      id: true,
      name: true,
      email: true,
      phone: true,
      designation: true,
      status: true,
    },
    orderBy: {
      name: "asc",
    },
  });

  // Group by designation
  const designationMap = new Map<string, {
    designation: string;
    designationName: string;
    staffCount: number;
    staff: Array<{
      id: string;
      name: string;
      email: string;
      phone: string;
      status: string;
    }>;
  }>();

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

  for (const member of staff) {
    const designation = member.designation;
    if (!designationMap.has(designation)) {
      designationMap.set(designation, {
        designation,
        designationName: designationNames[designation] || designation.replace(/_/g, " "),
        staffCount: 0,
        staff: [],
      });
    }
    const data = designationMap.get(designation)!;
    data.staffCount += 1;
    data.staff.push({
      id: member.id,
      name: member.name,
      email: member.email,
      phone: member.phone || "N/A",
      status: member.status === StaffStatus.ACTIVE ? "Active" :
              member.status === StaffStatus.ON_LEAVE ? "On Leave" :
              member.status === StaffStatus.RESIGNED ? "Resigned" :
              member.status === StaffStatus.SUSPENDED ? "Suspended" : "Active",
    });
  }

  return Array.from(designationMap.values())
    .sort((a, b) => a.designationName.localeCompare(b.designationName));
}





