"use server";

import { db } from "@/lib/db";
import { getAuthOrRedirect } from "@/features/auth/queries/get-auth-or-redirect";

// ============================================================================
// Types
// ============================================================================

export interface DailyAttendanceRecord {
  staffId: string;
  staffName: string;
  designation: string;
  checkInTime: string | null;
  checkOutTime: string | null;
  status: string;
  isLate: boolean;
  lateMinutes: number | null;
  workHours: number | null;
}

export interface DailyAttendanceReport {
  date: string;
  totalStaff: number;
  present: number;
  absent: number;
  late: number;
  onTime: number;
  averageWorkHours: number;
  records: DailyAttendanceRecord[];
}

export interface MonthlyAttendanceSummary {
  staffId: string;
  staffName: string;
  designation: string;
  totalDays: number;
  presentDays: number;
  absentDays: number;
  lateDays: number;
  onTimeDays: number;
  totalWorkHours: number;
  averageWorkHours: number;
  punctualityRate: number; // percentage
  attendanceRate: number; // percentage
}

export interface MonthlyAttendanceReport {
  month: string; // YYYY-MM
  monthName: string;
  year: number;
  workingDays: number;
  summary: MonthlyAttendanceSummary[];
  overallStats: {
    averageAttendanceRate: number;
    averagePunctualityRate: number;
    totalLateMinutes: number;
    averageWorkHours: number;
  };
}

export interface IndividualStaffReport {
  staffId: string;
  staffName: string;
  designation: string;
  biometricId: string | null;
  dateRange: { from: string; to: string };
  totalDays: number;
  presentDays: number;
  absentDays: number;
  lateDays: number;
  onTimeDays: number;
  totalWorkHours: number;
  averageWorkHours: number;
  punctualityRate: number;
  attendanceRate: number;
  records: Array<{
    date: string;
    checkInTime: string | null;
    checkOutTime: string | null;
    status: string;
    isLate: boolean;
    lateMinutes: number | null;
    workHours: number | null;
  }>;
}

export interface LateArrivalsReport {
  dateRange: { from: string; to: string };
  records: Array<{
    date: string;
    staffId: string;
    staffName: string;
    designation: string;
    checkInTime: string;
    lateMinutes: number;
  }>;
  summary: {
    totalLateArrivals: number;
    uniqueStaffLate: number;
    totalLateMinutes: number;
    averageLateMinutes: number;
    mostFrequentLateStaff: Array<{
      staffId: string;
      staffName: string;
      lateDays: number;
      totalLateMinutes: number;
    }>;
  };
}

export interface WorkHoursSummary {
  dateRange: { from: string; to: string };
  records: Array<{
    staffId: string;
    staffName: string;
    designation: string;
    totalWorkHours: number;
    averageWorkHours: number;
    daysWorked: number;
    shortestDay: number | null;
    longestDay: number | null;
  }>;
  overallStats: {
    totalWorkHours: number;
    averageWorkHours: number;
    staffBelowAverage: number;
    staffAboveAverage: number;
  };
}

export interface PunctualityReport {
  dateRange: { from: string; to: string };
  records: Array<{
    staffId: string;
    staffName: string;
    designation: string;
    totalDays: number;
    onTimeDays: number;
    lateDays: number;
    punctualityRate: number;
    totalLateMinutes: number;
  }>;
  overallStats: {
    averagePunctualityRate: number;
    staffAlwaysOnTime: number;
    staffFrequentlyLate: number; // late > 20% of days
  };
}

// ============================================================================
// Helper Functions
// ============================================================================

function formatTime(date: Date | null): string | null {
  if (!date) return null;
  return date.toLocaleTimeString("en-US", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  });
}

function formatDate(date: Date): string {
  return date.toISOString().split("T")[0];
}

function getMonthName(month: number): string {
  const months = [
    "January", "February", "March", "April", "May", "June",
    "July", "August", "September", "October", "November", "December"
  ];
  return months[month];
}

// ============================================================================
// Report Queries
// ============================================================================

/**
 * Get daily attendance report for all staff
 */
export async function getDailyAttendanceReport(date: Date): Promise<DailyAttendanceReport> {
  await getAuthOrRedirect();

  const attendanceDate = new Date(date);
  attendanceDate.setHours(0, 0, 0, 0);

  // Get all active staff
  const allStaff = await db.staff.findMany({
    where: {
      status: "ACTIVE",
    },
    select: {
      id: true,
      name: true,
      designation: true,
    },
    orderBy: { name: "asc" },
  });

  // Get attendance records for the date
  const attendanceRecords = await db.staffAttendance.findMany({
    where: {
      attendanceDate: attendanceDate,
    },
    include: {
      staff: {
        select: {
          id: true,
          name: true,
          designation: true,
        },
      },
    },
  });

  // Create a map for quick lookup
  const attendanceMap = new Map(
    attendanceRecords.map((r) => [r.staffId, r])
  );

  // Build records for all staff
  const records: DailyAttendanceRecord[] = allStaff.map((staff) => {
    const attendance = attendanceMap.get(staff.id);
    
    if (attendance) {
      return {
        staffId: staff.id,
        staffName: staff.name,
        designation: staff.designation.replace(/_/g, " "),
        checkInTime: formatTime(attendance.checkInTime),
        checkOutTime: formatTime(attendance.checkOutTime),
        status: attendance.status,
        isLate: attendance.isLate,
        lateMinutes: attendance.lateMinutes,
        workHours: attendance.workHours ? Number(attendance.workHours) : null,
      };
    } else {
      return {
        staffId: staff.id,
        staffName: staff.name,
        designation: staff.designation.replace(/_/g, " "),
        checkInTime: null,
        checkOutTime: null,
        status: "Absent",
        isLate: false,
        lateMinutes: null,
        workHours: null,
      };
    }
  });

  // Calculate stats
  const present = records.filter((r) => r.status !== "Absent").length;
  const absent = records.filter((r) => r.status === "Absent").length;
  const late = records.filter((r) => r.isLate).length;
  const onTime = records.filter((r) => r.status !== "Absent" && !r.isLate).length;
  
  const workHours = records
    .filter((r) => r.workHours !== null)
    .map((r) => r.workHours as number);
  const averageWorkHours = workHours.length > 0
    ? Number((workHours.reduce((a, b) => a + b, 0) / workHours.length).toFixed(2))
    : 0;

  return {
    date: formatDate(attendanceDate),
    totalStaff: allStaff.length,
    present,
    absent,
    late,
    onTime,
    averageWorkHours,
    records,
  };
}

/**
 * Get monthly attendance summary for all staff
 */
export async function getMonthlyAttendanceReport(
  year: number,
  month: number // 0-11
): Promise<MonthlyAttendanceReport> {
  await getAuthOrRedirect();

  const startDate = new Date(year, month, 1);
  const endDate = new Date(year, month + 1, 0); // Last day of month

  // Get all active staff
  const allStaff = await db.staff.findMany({
    where: {
      status: "ACTIVE",
    },
    select: {
      id: true,
      name: true,
      designation: true,
    },
    orderBy: { name: "asc" },
  });

  // Get all attendance records for the month
  const attendanceRecords = await db.staffAttendance.findMany({
    where: {
      attendanceDate: {
        gte: startDate,
        lte: endDate,
      },
    },
  });

  // Calculate working days (excluding weekends)
  let workingDays = 0;
  const currentDate = new Date(startDate);
  while (currentDate <= endDate) {
    const dayOfWeek = currentDate.getDay();
    if (dayOfWeek !== 0 && dayOfWeek !== 6) { // Not Sunday (0) or Saturday (6)
      workingDays++;
    }
    currentDate.setDate(currentDate.getDate() + 1);
  }

  // Build summary for each staff
  const summary: MonthlyAttendanceSummary[] = allStaff.map((staff) => {
    const staffRecords = attendanceRecords.filter((r) => r.staffId === staff.id);
    
    const presentDays = staffRecords.filter((r) => r.status !== "Absent").length;
    const lateDays = staffRecords.filter((r) => r.isLate).length;
    const onTimeDays = staffRecords.filter((r) => !r.isLate && r.status !== "Absent").length;
    const absentDays = workingDays - presentDays;
    
    const workHours = staffRecords
      .filter((r) => r.workHours !== null)
      .map((r) => Number(r.workHours));
    const totalWorkHours = Number(workHours.reduce((a, b) => a + b, 0).toFixed(2));
    const averageWorkHours = workHours.length > 0
      ? Number((totalWorkHours / workHours.length).toFixed(2))
      : 0;

    const punctualityRate = presentDays > 0
      ? Number(((onTimeDays / presentDays) * 100).toFixed(1))
      : 0;
    const attendanceRate = workingDays > 0
      ? Number(((presentDays / workingDays) * 100).toFixed(1))
      : 0;

    return {
      staffId: staff.id,
      staffName: staff.name,
      designation: staff.designation.replace(/_/g, " "),
      totalDays: workingDays,
      presentDays,
      absentDays,
      lateDays,
      onTimeDays,
      totalWorkHours,
      averageWorkHours,
      punctualityRate,
      attendanceRate,
    };
  });

  // Calculate overall stats
  const avgAttendance = summary.length > 0
    ? Number((summary.reduce((a, b) => a + b.attendanceRate, 0) / summary.length).toFixed(1))
    : 0;
  const avgPunctuality = summary.length > 0
    ? Number((summary.reduce((a, b) => a + b.punctualityRate, 0) / summary.length).toFixed(1))
    : 0;
  const totalLateMinutes = attendanceRecords
    .filter((r) => r.lateMinutes)
    .reduce((a, b) => a + (b.lateMinutes || 0), 0);
  const avgWorkHours = summary.length > 0
    ? Number((summary.reduce((a, b) => a + b.averageWorkHours, 0) / summary.length).toFixed(2))
    : 0;

  return {
    month: `${year}-${String(month + 1).padStart(2, "0")}`,
    monthName: getMonthName(month),
    year,
    workingDays,
    summary,
    overallStats: {
      averageAttendanceRate: avgAttendance,
      averagePunctualityRate: avgPunctuality,
      totalLateMinutes,
      averageWorkHours: avgWorkHours,
    },
  };
}

/**
 * Get individual staff attendance report
 */
export async function getIndividualStaffReport(
  staffId: string,
  startDate: Date,
  endDate: Date
): Promise<IndividualStaffReport | null> {
  await getAuthOrRedirect();

  const staff = await db.staff.findUnique({
    where: { id: staffId },
    select: {
      id: true,
      name: true,
      designation: true,
      biometricId: true,
    },
  });

  if (!staff) return null;

  const start = new Date(startDate);
  start.setHours(0, 0, 0, 0);
  const end = new Date(endDate);
  end.setHours(23, 59, 59, 999);

  const attendanceRecords = await db.staffAttendance.findMany({
    where: {
      staffId,
      attendanceDate: {
        gte: start,
        lte: end,
      },
    },
    orderBy: { attendanceDate: "desc" },
  });

  // Calculate working days
  let workingDays = 0;
  const currentDate = new Date(start);
  while (currentDate <= end) {
    const dayOfWeek = currentDate.getDay();
    if (dayOfWeek !== 0 && dayOfWeek !== 6) {
      workingDays++;
    }
    currentDate.setDate(currentDate.getDate() + 1);
  }

  const presentDays = attendanceRecords.filter((r) => r.status !== "Absent").length;
  const lateDays = attendanceRecords.filter((r) => r.isLate).length;
  const onTimeDays = attendanceRecords.filter((r) => !r.isLate && r.status !== "Absent").length;
  const absentDays = workingDays - presentDays;

  const workHours = attendanceRecords
    .filter((r) => r.workHours !== null)
    .map((r) => Number(r.workHours));
  const totalWorkHours = Number(workHours.reduce((a, b) => a + b, 0).toFixed(2));
  const averageWorkHours = workHours.length > 0
    ? Number((totalWorkHours / workHours.length).toFixed(2))
    : 0;

  const punctualityRate = presentDays > 0
    ? Number(((onTimeDays / presentDays) * 100).toFixed(1))
    : 0;
  const attendanceRate = workingDays > 0
    ? Number(((presentDays / workingDays) * 100).toFixed(1))
    : 0;

  return {
    staffId: staff.id,
    staffName: staff.name,
    designation: staff.designation.replace(/_/g, " "),
    biometricId: staff.biometricId,
    dateRange: {
      from: formatDate(start),
      to: formatDate(end),
    },
    totalDays: workingDays,
    presentDays,
    absentDays,
    lateDays,
    onTimeDays,
    totalWorkHours,
    averageWorkHours,
    punctualityRate,
    attendanceRate,
    records: attendanceRecords.map((r) => ({
      date: formatDate(r.attendanceDate),
      checkInTime: formatTime(r.checkInTime),
      checkOutTime: formatTime(r.checkOutTime),
      status: r.status,
      isLate: r.isLate,
      lateMinutes: r.lateMinutes,
      workHours: r.workHours ? Number(r.workHours) : null,
    })),
  };
}

/**
 * Get late arrivals report
 */
export async function getLateArrivalsReport(
  startDate: Date,
  endDate: Date
): Promise<LateArrivalsReport> {
  await getAuthOrRedirect();

  const start = new Date(startDate);
  start.setHours(0, 0, 0, 0);
  const end = new Date(endDate);
  end.setHours(23, 59, 59, 999);

  const lateRecords = await db.staffAttendance.findMany({
    where: {
      attendanceDate: {
        gte: start,
        lte: end,
      },
      isLate: true,
    },
    include: {
      staff: {
        select: {
          id: true,
          name: true,
          designation: true,
        },
      },
    },
    orderBy: [{ attendanceDate: "desc" }, { lateMinutes: "desc" }],
  });

  const records = lateRecords.map((r) => ({
    date: formatDate(r.attendanceDate),
    staffId: r.staff.id,
    staffName: r.staff.name,
    designation: r.staff.designation.replace(/_/g, " "),
    checkInTime: formatTime(r.checkInTime) || "N/A",
    lateMinutes: r.lateMinutes || 0,
  }));

  // Calculate summary
  const uniqueStaff = new Set(lateRecords.map((r) => r.staffId));
  const totalLateMinutes = lateRecords.reduce((a, b) => a + (b.lateMinutes || 0), 0);
  const averageLateMinutes = lateRecords.length > 0
    ? Number((totalLateMinutes / lateRecords.length).toFixed(1))
    : 0;

  // Most frequently late staff
  const staffLateCount = new Map<string, { name: string; count: number; minutes: number }>();
  for (const record of lateRecords) {
    const existing = staffLateCount.get(record.staffId);
    if (existing) {
      existing.count++;
      existing.minutes += record.lateMinutes || 0;
    } else {
      staffLateCount.set(record.staffId, {
        name: record.staff.name,
        count: 1,
        minutes: record.lateMinutes || 0,
      });
    }
  }

  const mostFrequentLateStaff = Array.from(staffLateCount.entries())
    .map(([id, data]) => ({
      staffId: id,
      staffName: data.name,
      lateDays: data.count,
      totalLateMinutes: data.minutes,
    }))
    .sort((a, b) => b.lateDays - a.lateDays)
    .slice(0, 10);

  return {
    dateRange: {
      from: formatDate(start),
      to: formatDate(end),
    },
    records,
    summary: {
      totalLateArrivals: lateRecords.length,
      uniqueStaffLate: uniqueStaff.size,
      totalLateMinutes,
      averageLateMinutes,
      mostFrequentLateStaff,
    },
  };
}

/**
 * Get work hours summary report
 */
export async function getWorkHoursSummaryReport(
  startDate: Date,
  endDate: Date
): Promise<WorkHoursSummary> {
  await getAuthOrRedirect();

  const start = new Date(startDate);
  start.setHours(0, 0, 0, 0);
  const end = new Date(endDate);
  end.setHours(23, 59, 59, 999);

  // Get all active staff
  const allStaff = await db.staff.findMany({
    where: { status: "ACTIVE" },
    select: { id: true, name: true, designation: true },
    orderBy: { name: "asc" },
  });

  // Get attendance records with work hours
  const attendanceRecords = await db.staffAttendance.findMany({
    where: {
      attendanceDate: { gte: start, lte: end },
      workHours: { not: null },
    },
  });

  // Build records for each staff
  const records = allStaff.map((staff) => {
    const staffRecords = attendanceRecords.filter((r) => r.staffId === staff.id);
    const workHours = staffRecords.map((r) => Number(r.workHours));
    const totalWorkHours = Number(workHours.reduce((a, b) => a + b, 0).toFixed(2));
    const averageWorkHours = workHours.length > 0
      ? Number((totalWorkHours / workHours.length).toFixed(2))
      : 0;

    return {
      staffId: staff.id,
      staffName: staff.name,
      designation: staff.designation.replace(/_/g, " "),
      totalWorkHours,
      averageWorkHours,
      daysWorked: workHours.length,
      shortestDay: workHours.length > 0 ? Math.min(...workHours) : null,
      longestDay: workHours.length > 0 ? Math.max(...workHours) : null,
    };
  });

  // Overall stats
  const allWorkHours = records.map((r) => r.averageWorkHours).filter((h) => h > 0);
  const overallAverage = allWorkHours.length > 0
    ? Number((allWorkHours.reduce((a, b) => a + b, 0) / allWorkHours.length).toFixed(2))
    : 0;

  return {
    dateRange: {
      from: formatDate(start),
      to: formatDate(end),
    },
    records: records.sort((a, b) => b.totalWorkHours - a.totalWorkHours),
    overallStats: {
      totalWorkHours: Number(records.reduce((a, b) => a + b.totalWorkHours, 0).toFixed(2)),
      averageWorkHours: overallAverage,
      staffBelowAverage: records.filter((r) => r.averageWorkHours < overallAverage && r.averageWorkHours > 0).length,
      staffAboveAverage: records.filter((r) => r.averageWorkHours >= overallAverage && r.averageWorkHours > 0).length,
    },
  };
}

/**
 * Get punctuality analysis report
 */
export async function getPunctualityReport(
  startDate: Date,
  endDate: Date
): Promise<PunctualityReport> {
  await getAuthOrRedirect();

  const start = new Date(startDate);
  start.setHours(0, 0, 0, 0);
  const end = new Date(endDate);
  end.setHours(23, 59, 59, 999);

  // Get all active staff
  const allStaff = await db.staff.findMany({
    where: { status: "ACTIVE" },
    select: { id: true, name: true, designation: true },
    orderBy: { name: "asc" },
  });

  // Get attendance records
  const attendanceRecords = await db.staffAttendance.findMany({
    where: {
      attendanceDate: { gte: start, lte: end },
      status: { not: "Absent" },
    },
  });

  // Build records for each staff
  const records = allStaff.map((staff) => {
    const staffRecords = attendanceRecords.filter((r) => r.staffId === staff.id);
    const totalDays = staffRecords.length;
    const lateDays = staffRecords.filter((r) => r.isLate).length;
    const onTimeDays = totalDays - lateDays;
    const punctualityRate = totalDays > 0
      ? Number(((onTimeDays / totalDays) * 100).toFixed(1))
      : 0;
    const totalLateMinutes = staffRecords
      .filter((r) => r.lateMinutes)
      .reduce((a, b) => a + (b.lateMinutes || 0), 0);

    return {
      staffId: staff.id,
      staffName: staff.name,
      designation: staff.designation.replace(/_/g, " "),
      totalDays,
      onTimeDays,
      lateDays,
      punctualityRate,
      totalLateMinutes,
    };
  });

  // Filter to only staff with attendance records
  const activeRecords = records.filter((r) => r.totalDays > 0);

  // Overall stats
  const avgPunctuality = activeRecords.length > 0
    ? Number((activeRecords.reduce((a, b) => a + b.punctualityRate, 0) / activeRecords.length).toFixed(1))
    : 0;
  const alwaysOnTime = activeRecords.filter((r) => r.punctualityRate === 100).length;
  const frequentlyLate = activeRecords.filter((r) => r.lateDays / r.totalDays > 0.2).length; // > 20% late

  return {
    dateRange: {
      from: formatDate(start),
      to: formatDate(end),
    },
    records: records.sort((a, b) => b.punctualityRate - a.punctualityRate),
    overallStats: {
      averagePunctualityRate: avgPunctuality,
      staffAlwaysOnTime: alwaysOnTime,
      staffFrequentlyLate: frequentlyLate,
    },
  };
}

/**
 * Get list of all staff for dropdown selection
 */
export async function getStaffListForReport() {
  await getAuthOrRedirect();

  return db.staff.findMany({
    where: { status: "ACTIVE" },
    select: {
      id: true,
      name: true,
      designation: true,
    },
    orderBy: { name: "asc" },
  });
}
