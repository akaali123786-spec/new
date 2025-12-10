"use server";

import { db } from "@/lib/db";
import { isAdmin } from "@/features/auth/queries/is-admin";
import { logSuccess } from "@/lib/audit/log-audit-event";
import { getAuthOrRedirect } from "@/features/auth/queries/get-auth-or-redirect";
import { getActiveAcademicYear } from "@/features/admin/academic-year/queries/get-active-academic-year";

interface DeleteTransportRouteParams {
  routeId: string;
  force?: boolean; // Force delete even if students are assigned (will unassign them first)
}

export async function deleteTransportRoute({
  routeId,
  force = false,
}: DeleteTransportRouteParams) {
  // Check admin access
  await isAdmin();

  // Validate inputs
  if (!routeId) {
    throw new Error("Route ID is required");
  }

  // Get active academic year
  const academicYear = await getActiveAcademicYear();

  // Get route with all relationships including transport assignments
  const route = await db.transportRoute.findUnique({
    where: { id: routeId },
    include: {
      driver: {
        select: { name: true },
      },
      attendant: {
        select: { name: true },
      },
      stops: true,
      // Get transport assignments for current academic year
      transportAssignments: {
        where: {
          academicYearId: academicYear.id,
        },
        include: {
          student: {
            select: {
              id: true,
              firstName: true,
              lastName: true,
            },
          },
        },
      },
    },
  });

  if (!route) {
    throw new Error("Route not found");
  }

  // Count assigned students using transport assignments
  const assignedStudents = route.transportAssignments.map((ta) => ta.student);

  // Check if there are assigned students
  if (assignedStudents.length > 0 && !force) {
    throw new Error(
      `Cannot delete route with ${assignedStudents.length} assigned student(s). Please remove students first or use force delete.`
    );
  }

  const result = await db.$transaction(async (tx) => {
    // If force delete and students are assigned, unassign them first
    if (assignedStudents.length > 0 && force) {
      const studentIds = assignedStudents.map((s) => s.id);
      
      // Delete transport assignments for these students
      await tx.studentTransportAssignment.deleteMany({
        where: {
          routeId: routeId,
          academicYearId: academicYear.id,
        },
      });

      // Also clear direct student references (for backward compatibility)
      await tx.student.updateMany({
        where: {
          id: { in: studentIds },
        },
        data: {
          transportRouteId: null,
          transportRouteStopId: null,
        },
      });
    }

    // Delete the route (stops and remaining assignments will cascade delete due to schema)
    await tx.transportRoute.delete({
      where: { id: routeId },
    });

    return {
      success: true,
      routeId,
      routeName: route.name,
      routeNumber: route.routeNumber,
      unassignedStudents: assignedStudents.length,
    };
  });

  try {
    const auth = await getAuthOrRedirect();
    await logSuccess("DELETE", "TransportRoute", {
      userId: auth.user.id,
      userEmail: auth.user.email,
      details: `Deleted transport route "${result.routeName}" (Route #${result.routeNumber})${result.unassignedStudents > 0 ? ` - ${result.unassignedStudents} student(s) were unassigned` : ''} (Academic Year: ${academicYear.year})`,
      metadata: {
        routeId,
        routeName: result.routeName,
        routeNumber: result.routeNumber,
        driverName: route.driver.name,
        attendantName: route.attendant.name,
        stopsCount: route.stops.length,
        unassignedStudents: result.unassignedStudents,
        academicYearId: academicYear.id,
        academicYear: academicYear.year,
      },
    });
  } catch (logError) {
    console.error("Failed to log transport route deletion:", logError);
  }

  return result;
}

// Toggle route status (Active/Inactive)
export async function toggleTransportRouteStatus(routeId: string) {
  // Check admin access
  await isAdmin();

  if (!routeId) {
    throw new Error("Route ID is required");
  }

  const route = await db.transportRoute.findUnique({
    where: { id: routeId },
    select: {
      id: true,
      name: true,
      routeNumber: true,
      status: true,
      academicYearId: true,
    },
  });

  if (!route) {
    throw new Error("Route not found");
  }

  const newStatus = route.status === "ACTIVE" ? "INACTIVE" : "ACTIVE";

  const updatedRoute = await db.transportRoute.update({
    where: { id: routeId },
    data: {
      status: newStatus,
    },
    select: {
      id: true,
      name: true,
      routeNumber: true,
      status: true,
    },
  });

  try {
    const auth = await getAuthOrRedirect();
    const academicYear = await getActiveAcademicYear();
    await logSuccess("UPDATE", "TransportRoute", {
      userId: auth.user.id,
      userEmail: auth.user.email,
      details: `Changed transport route "${route.name}" (Route #${route.routeNumber}) status from ${route.status} to ${newStatus} (Academic Year: ${academicYear.year})`,
      metadata: {
        routeId,
        routeName: route.name,
        routeNumber: route.routeNumber,
        previousStatus: route.status,
        newStatus: newStatus,
        academicYearId: route.academicYearId,
      },
    });
  } catch (logError) {
    console.error("Failed to log transport route status change:", logError);
  }

  return {
    success: true,
    routeId: updatedRoute.id,
    routeName: updatedRoute.name,
    status: updatedRoute.status === "ACTIVE" ? "Active" : "Inactive",
  };
}
