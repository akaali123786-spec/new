"use server";

import { db } from "@/lib/db";
import { StaffStatus, StaffDesignation } from "@prisma/client";
import { getAuthOrRedirect } from "@/features/auth/queries/get-auth-or-redirect";
import { getStaffWorkload } from "./get-staff-workload";

export interface StaffForAssignment {
  id: string;
  name: string;
  email: string;
  department: string;
  role: string;
  currentWorkload: number; // Number of active (open + in-progress) tickets
  openTickets: number;
  inProgressTickets: number;
}

/**
 * Gets all active staff members formatted for ticket assignment with workload information
 */
export async function getStaffForAssignment(): Promise<StaffForAssignment[]> {
  await getAuthOrRedirect();
  
  const staff = await db.staff.findMany({
    where: {
      status: StaffStatus.ACTIVE,
    },
    orderBy: {
      name: "asc",
    },
    select: {
      id: true,
      name: true,
      email: true,
      designation: true,
    },
  });

  // Get workload for all staff
  const workloadMap = await getStaffWorkload();

  // Map designation to readable role and department
  const designationToRole: Record<StaffDesignation, string> = {
    [StaffDesignation.DRIVER]: "Driver",
    [StaffDesignation.ATTENDANT]: "Attendant",
    [StaffDesignation.TEACHER]: "Teacher",
    [StaffDesignation.ADMIN]: "Administrator",
    [StaffDesignation.IT_MANAGER]: "IT Manager",
    [StaffDesignation.ACADEMIC_COORDINATOR]: "Academic Coordinator",
    [StaffDesignation.ADMINISTRATIVE_COORDINATOR]: "Administrative Coordinator",
    [StaffDesignation.FINANCE_COORDINATOR]: "Finance Coordinator",
    [StaffDesignation.TRANSPORT_COORDINATOR]: "Transport Coordinator",
    [StaffDesignation.SAFETY_COORDINATOR]: "Safety Coordinator",
    [StaffDesignation.GENERAL_ISSUE_COORDINATOR]: "General Issue Coordinator",
  };

  const designationToDepartment: Record<StaffDesignation, string> = {
    [StaffDesignation.DRIVER]: "transport",
    [StaffDesignation.ATTENDANT]: "transport",
    [StaffDesignation.TEACHER]: "academic",
    [StaffDesignation.ADMIN]: "administrative",
    [StaffDesignation.IT_MANAGER]: "it",
    [StaffDesignation.ACADEMIC_COORDINATOR]: "academic",
    [StaffDesignation.ADMINISTRATIVE_COORDINATOR]: "administrative",
    [StaffDesignation.FINANCE_COORDINATOR]: "finance",
    [StaffDesignation.TRANSPORT_COORDINATOR]: "transport",
    [StaffDesignation.SAFETY_COORDINATOR]: "security",
    [StaffDesignation.GENERAL_ISSUE_COORDINATOR]: "administrative",
  };

  return staff.map((member) => {
    // Special handling for Admissions Coordinator
    let role = designationToRole[member.designation] || member.designation.replace(/_/g, " ");
    if (member.designation === StaffDesignation.ADMINISTRATIVE_COORDINATOR && 
        member.name.toLowerCase().includes("admissions")) {
      role = "Admissions Coordinator";
    }
    
    const workload = workloadMap.get(member.id) || {
      staffId: member.id,
      openTickets: 0,
      inProgressTickets: 0,
      totalActiveTickets: 0,
      resolvedTickets: 0,
    };
    
    return {
      id: member.id,
      name: member.name,
      email: member.email,
      department: designationToDepartment[member.designation] || "administrative",
      role,
      currentWorkload: workload.totalActiveTickets,
      openTickets: workload.openTickets,
      inProgressTickets: workload.inProgressTickets,
    };
  });
}

