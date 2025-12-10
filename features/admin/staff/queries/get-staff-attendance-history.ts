"use server";

import { db } from "@/lib/db";
import { getAuthOrRedirect } from "@/features/auth/queries/get-auth-or-redirect";

export async function getStaffAttendanceHistory(staffId: string, limit: number = 30) {
  await getAuthOrRedirect();
  
  const attendance = await db.staffAttendance.findMany({
    where: {
      staffId: staffId,
    },
    orderBy: {
      attendanceDate: "desc",
    },
    take: limit,
  });

  return attendance.map((record) => ({
    id: record.id,
    date: record.attendanceDate.toISOString().split("T")[0],
    checkInTime: record.checkInTime
      ? record.checkInTime.toLocaleTimeString("en-US", {
          hour: "2-digit",
          minute: "2-digit",
          hour12: true,
        })
      : null,
    checkOutTime: record.checkOutTime
      ? record.checkOutTime.toLocaleTimeString("en-US", {
          hour: "2-digit",
          minute: "2-digit",
          hour12: true,
        })
      : null,
    status: record.status,
    isLate: record.isLate,
    lateMinutes: record.lateMinutes,
    workHours: record.workHours ? Number(record.workHours) : null,
    deviceSerialNo: record.deviceSerialNo,
    verifyType: record.verifyType,
  }));
}

