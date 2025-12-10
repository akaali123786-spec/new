"use server";

import { db } from "@/lib/db";
import { FeeStatus, FeeCategory, LogType } from "@prisma/client";
import { ADMIN_USER_ID } from "@/lib/school_constants";
import { isAdmin } from "@/features/auth/queries/is-admin";
import { logSuccess } from "@/lib/audit/log-audit-event";
import { getAuthOrRedirect } from "@/features/auth/queries/get-auth-or-redirect";
import { getActiveAcademicYear } from "@/features/admin/academic-year/queries/get-active-academic-year";

interface RemoveStudentFromRouteParams {
  studentId: string;
  routeId: string;
  cancelFee?: boolean; // Whether to cancel the associated transport fee
}

export async function removeStudentFromRoute({
  studentId,
  routeId,
  cancelFee = true,
}: RemoveStudentFromRouteParams) {
  // Check admin access
  await isAdmin();

  // Validate inputs
  if (!studentId || !routeId) {
    throw new Error("Student ID and Route ID are required");
  }

  // Get active academic year
  const academicYear = await getActiveAcademicYear();

  const result = await db.$transaction(async (tx) => {
    // 1. Get route
    const route = await tx.transportRoute.findUnique({
      where: { id: routeId },
      select: {
        id: true,
        name: true,
        routeNumber: true,
        vehicleCapacity: true,
        occupiedSeats: true,
        availableSeats: true,
        academicYearId: true,
      },
    });

    if (!route) {
      throw new Error("Route not found");
    }

    // 2. Get student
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

    // 3. Find the transport assignment for this academic year
    const assignment = await tx.studentTransportAssignment.findUnique({
      where: {
        studentId_academicYearId: {
          studentId: studentId,
          academicYearId: academicYear.id,
        },
      },
      include: {
        stop: {
          select: {
            id: true,
            stopName: true,
            fee: true,
          },
        },
      },
    });

    if (!assignment) {
      throw new Error("Student is not assigned to any transport route for this academic year");
    }

    // Verify assignment is for this route
    if (assignment.routeId !== routeId) {
      throw new Error("Student is not assigned to this route");
    }

    const stopName = assignment.stop?.stopName || "Unknown stop";

    // 4. Delete the transport assignment
    await tx.studentTransportAssignment.delete({
      where: { id: assignment.id },
    });

    // 5. Also clear student's direct transport references (for backward compatibility)
    await tx.student.update({
      where: { id: studentId },
      data: {
        transportRouteId: null,
        transportRouteStopId: null,
      },
    });

    // 6. Update route seat counts
    const currentOccupied = route.occupiedSeats ?? 0;
    await tx.transportRoute.update({
      where: { id: routeId },
      data: {
        occupiedSeats: Math.max(0, currentOccupied - 1),
        availableSeats: route.vehicleCapacity - Math.max(0, currentOccupied - 1),
      },
    });

    // 7. Handle transport fee if requested
    let cancelledFee = null;
    let refundAmount = 0;

    if (cancelFee) {
      // Find pending transport fees for this student in the current academic year
      const pendingFees = await tx.fee.findMany({
        where: {
          studentId: studentId,
          academicYearId: academicYear.id,
          category: FeeCategory.Transport_Fees,
          status: FeeStatus.PENDING,
        },
        orderBy: { createdAt: "desc" },
      });

      if (pendingFees.length > 0) {
        // Delete the most recent pending transport fee (since nothing has been paid)
        const feeToCancel = pendingFees[0];
        const unpaidAmount = Number(feeToCancel.amount) - Number(feeToCancel.paidAmount);

        // If nothing has been paid, delete the fee; otherwise keep it as record
        if (Number(feeToCancel.paidAmount) === 0) {
          await tx.fee.delete({
            where: { id: feeToCancel.id },
          });
        } else {
          // If some amount was paid, mark it as PAID (settled)
          await tx.fee.update({
            where: { id: feeToCancel.id },
            data: {
              amount: feeToCancel.paidAmount, // Set amount to paid amount to settle
              status: FeeStatus.PAID,
            },
          });
        }

        // Update student balance (reduce by the unpaid portion)
        const currentBalance = Number(student.totalBalanceAmount);
        await tx.student.update({
          where: { id: studentId },
          data: {
            totalBalanceAmount: Math.max(0, currentBalance - unpaidAmount),
          },
        });

        cancelledFee = feeToCancel;
        refundAmount = unpaidAmount;
      }
    }

    // 8. Create activity log
    const studentName = `${student.firstName} ${student.lastName}`;
    await tx.activityLog.create({
      data: {
        type: LogType.FEES,
        action: "Transport Route Removed",
        description: `Student ${studentName} removed from ${route.name} - ${stopName}${cancelledFee ? `\nTransport fee cancelled: ₹${refundAmount.toLocaleString('en-IN')}` : ''} (Academic Year: ${academicYear.year})`,
        affectedId: studentId,
        creatorUserId: ADMIN_USER_ID,
        metadata: JSON.stringify({
          routeId: routeId,
          routeName: route.name,
          stopName: stopName,
          cancelledFeeId: cancelledFee?.id,
          refundAmount: refundAmount,
          academicYearId: academicYear.id,
          academicYear: academicYear.year,
          assignmentId: assignment.id,
        }),
      },
    });

    return {
      success: true,
      studentId,
      studentName,
      routeName: route.name,
      stopName,
      cancelledFee: cancelledFee ? {
        id: cancelledFee.id,
        amount: Number(cancelledFee.amount),
        refundAmount: refundAmount,
      } : null,
    };
  });

  try {
    const auth = await getAuthOrRedirect();
    await logSuccess("UPDATE", "TransportRoute", {
      userId: auth.user.id,
      userEmail: auth.user.email,
      details: `Removed student "${result.studentName}" from transport route "${result.routeName}" (stop: ${result.stopName})${result.cancelledFee ? ` - Cancelled fee: ₹${result.cancelledFee.refundAmount.toLocaleString('en-IN')}` : ''} (Academic Year: ${academicYear.year})`,
      metadata: {
        routeId,
        routeName: result.routeName,
        studentId,
        studentName: result.studentName,
        stopName: result.stopName,
        cancelledFee: result.cancelledFee,
        academicYearId: academicYear.id,
        academicYear: academicYear.year,
      },
    });
  } catch (logError) {
    console.error("Failed to log student removal from route:", logError);
  }

  return result;
}
