"use server";

import { db } from "@/lib/db";
import { StaffStatus, StaffDesignation } from "@prisma/client";
import { getAuthOrRedirect } from "@/features/auth/queries/get-auth-or-redirect";

export async function getAllStaff() {
  await getAuthOrRedirect();
  
  // Get today's date (start of day)
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  
  const staff = await db.staff.findMany({
    include: {
      attendance: {
        where: {
          attendanceDate: today,
        },
        take: 1, // Only today's attendance
      },
    },
    orderBy: {
      name: "asc",
    },
  });

  return staff.map((member) => {
    const todayAttendance = member.attendance[0];
    
    // Determine attendance status
    let attendanceStatus: "Present" | "Absent" | "Late" = "Absent";
    let checkInTime: string | null = null;
    let checkOutTime: string | null = null;
    
    if (todayAttendance) {
      if (todayAttendance.checkInTime) {
        checkInTime = todayAttendance.checkInTime.toLocaleTimeString("en-US", {
          hour: "2-digit",
          minute: "2-digit",
          hour12: true,
        });
        
        if (todayAttendance.status === "Late") {
          attendanceStatus = "Late";
        } else {
          // Treat Present, Half-Day, or any other status with check-in as Present
          // Work hours will show the actual time worked
          attendanceStatus = "Present";
        }
      }
      
      if (todayAttendance.checkOutTime) {
        checkOutTime = todayAttendance.checkOutTime.toLocaleTimeString("en-US", {
          hour: "2-digit",
          minute: "2-digit",
          hour12: true,
        });
      }
    }
    
    return {
      id: member.id,
      name: member.name,
      email: member.email,
      phone: member.phone,
      role: member.designation, // Use designation directly
      department: member.designation === StaffDesignation.DRIVER ? "Transport" : 
                   member.designation === StaffDesignation.TEACHER ? "Academic" :
                   member.designation === StaffDesignation.ADMIN ? "Administration" : 
                   member.designation === StaffDesignation.ATTENDANT ? "Support" : "Other",
      designation: member.designation.replace(/_/g, " "),
      joinDate: member.joinDate.toISOString().split("T")[0],
      status: (member.status === StaffStatus.ACTIVE ? "Active" : 
              member.status === StaffStatus.ON_LEAVE ? "On Leave" :
              member.status === StaffStatus.RESIGNED ? "Resigned" :
              member.status === StaffStatus.SUSPENDED ? "Suspended" : "Active") as "Active" | "On Leave" | "Resigned" | "Suspended",
      avatar: member.pictures3Key || "",
      attendanceToday: attendanceStatus,
      checkInTime: checkInTime, // Add check-in time
      checkOutTime: checkOutTime, // Add check-out time
      performance: 0, // Not tracked in DB, default
      address: member.address,
      emergencyContact: "", // Not stored in DB (used as temp storage for aadharNumber in form)
      biometricId: member.biometricId || null, // Biometric ID from ESSL device
      schedule: [] as Array<{ time: string; subject: string; location: string }>, // Not stored in DB
    };
  });
}

