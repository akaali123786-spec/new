"use server";

import { db } from "@/lib/db";
import { FeeCategory, FeeStatus, LogType } from "@prisma/client";
import { ADMIN_USER_ID } from "@/lib/school_constants";
import { isAdmin } from "@/features/auth/queries/is-admin";
import { logSuccess, logFailure } from "@/lib/audit/log-audit-event";
import { getAuthOrRedirect } from "@/features/auth/queries/get-auth-or-redirect";
import { getActiveAcademicYear } from "@/features/admin/academic-year/queries/get-active-academic-year";

interface AssignStudentToRouteParams {
  studentId: string;
  routeId: string;
  stopId: string;
}

export async function assignStudentToRoute({
  studentId,
  routeId,
  stopId,
}: AssignStudentToRouteParams) {
  // Check admin access
  await isAdmin();

  // Validate inputs
  if (!studentId || !routeId || !stopId) {
    throw new Error("Student ID, Route ID, and Stop ID are required");
  }

  // Get active academic year
  const academicYear = await getActiveAcademicYear();

  const result = await db.$transaction(async (tx) => {
    // 1. Get route with stop details (ensure it belongs to current academic year)
    const route = await tx.transportRoute.findUnique({
      where: { id: routeId },
      include: {
        stops: {
          orderBy: {
            stopNumber: "asc",
          },
        },
      },
    });

    if (!route) {
      throw new Error("Route not found");
    }

    // Verify route belongs to current academic year
    if (route.academicYearId !== academicYear.id) {
      throw new Error("Route does not belong to the current academic year");
    }

    // 2. Get the specific stop
    const stop = route.stops.find((s) => s.id === stopId);
    if (!stop) {
      throw new Error("Stop not found in this route");
    }

    // 3. Get student
    const student = await tx.student.findUnique({
      where: { id: studentId },
      select: {
        id: true,
        firstName: true,
        lastName: true,
        totalBalanceAmount: true,
      },
    });

    if (!student) {
      throw new Error("Student not found");
    }

    // 4. Check if student already has a transport assignment for this academic year
    const existingAssignment = await tx.studentTransportAssignment.findUnique({
      where: {
        studentId_academicYearId: {
          studentId: studentId,
          academicYearId: academicYear.id,
        },
      },
    });

    if (existingAssignment) {
      throw new Error("Student is already assigned to a transport route for this academic year");
    }

    // 5. Check route capacity
    const currentOccupied = route.occupiedSeats ?? 0;
    const capacity = route.vehicleCapacity;
    if (currentOccupied >= capacity) {
      throw new Error("Route is at full capacity");
    }

    // 6. Calculate fee amount
    const isStopBased = route.isStopBased ?? false;
    const feeAmount = isStopBased ? Number(stop.fee) : Number(route.baseFee ?? 0);

    if (feeAmount <= 0) {
      throw new Error("Transport fee amount must be greater than 0");
    }

    // 7. Create transport assignment for this academic year
    const assignment = await tx.studentTransportAssignment.create({
      data: {
        studentId: studentId,
        routeId: routeId,
        stopId: stopId,
        academicYearId: academicYear.id,
      },
    });

    // 8. Also update student's direct transport references (for backward compatibility)
    await tx.student.update({
      where: { id: studentId },
      data: {
        transportRouteStopId: stopId,
        transportRouteId: routeId,
      },
    });

    // 9. Update route seat counts
    await tx.transportRoute.update({
      where: { id: routeId },
      data: {
        occupiedSeats: currentOccupied + 1,
        availableSeats: capacity - (currentOccupied + 1),
      },
    });

    // 10. Create transport fee for student
    const dueDate = new Date();
    dueDate.setDate(dueDate.getDate() + 30); // Due in 30 days

    const fee = await tx.fee.create({
      data: {
        studentId: studentId,
        academicYearId: academicYear.id,
        category: FeeCategory.Transport_Fees,
        amount: feeAmount,
        paidAmount: 0,
        status: FeeStatus.PENDING,
        dueDate,
      },
    });

    // 11. Update student's totalBalanceAmount
    const currentBalance = Number(student.totalBalanceAmount);
    const newBalance = currentBalance + feeAmount;

    await tx.student.update({
      where: { id: studentId },
      data: {
        totalBalanceAmount: newBalance,
      },
    });

    // 12. Create activity log
    const studentName = `${student.firstName} ${student.lastName}`;
    await tx.activityLog.create({
      data: {
        type: LogType.FEES,
        action: "Transport Fee Created",
        description: `Student ${studentName} assigned to ${route.name} - ${stop.stopName}\nTransport Fee: ₹${feeAmount.toLocaleString('en-IN')} (Academic Year: ${academicYear.year})`,
        affectedId: studentId,
        creatorUserId: ADMIN_USER_ID,
        metadata: JSON.stringify({
          routeId: routeId,
          stopId: stopId,
          stopName: stop.stopName,
          feeId: fee.id,
          amount: feeAmount,
          isStopBased: isStopBased,
          academicYearId: academicYear.id,
          academicYear: academicYear.year,
          assignmentId: assignment.id,
        }),
      },
    });

    return {
      success: true,
      feeId: fee.id,
      amount: feeAmount,
      stopName: stop.stopName,
      studentName: `${student.firstName} ${student.lastName}`,
      assignmentId: assignment.id,
    };
  });

  try {
    const auth = await getAuthOrRedirect();
    // Get route and student details for logging
    const [route, student] = await Promise.all([
      db.transportRoute.findUnique({
        where: { id: routeId },
        select: { name: true, routeNumber: true },
      }),
      db.student.findUnique({
        where: { id: studentId },
        select: { firstName: true, lastName: true, primaryEmail: true },
      }),
    ]);

    await logSuccess("UPDATE", "TransportRoute", {
      userId: auth.user.id,
      userEmail: auth.user.email,
      details: `Assigned student "${result.studentName}" (${student?.primaryEmail || "N/A"}) to transport route "${route?.name || routeId}" (Route #${route?.routeNumber || "N/A"}) at stop "${result.stopName}" - Transport fee: ₹${result.amount.toLocaleString('en-IN')} (Academic Year: ${academicYear.year})`,
      metadata: {
        routeId,
        routeName: route?.name,
        routeNumber: route?.routeNumber,
        studentId,
        studentName: result.studentName,
        studentEmail: student?.primaryEmail,
        stopId,
        stopName: result.stopName,
        feeId: result.feeId,
        feeAmount: result.amount,
        academicYearId: academicYear.id,
        academicYear: academicYear.year,
        assignmentId: result.assignmentId,
      },
    });
  } catch (logError) {
    console.error("Failed to log transport assignment:", logError);
  }

  return result;
}
