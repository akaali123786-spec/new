"use server";

import { db } from "@/lib/db";
import { TransportRouteStatus, RouteDirection } from "@prisma/client";
import { isAdmin } from "@/features/auth/queries/is-admin";
import { logSuccess } from "@/lib/audit/log-audit-event";
import { getAuthOrRedirect } from "@/features/auth/queries/get-auth-or-redirect";
import { getActiveAcademicYear } from "@/features/admin/academic-year/queries/get-active-academic-year";

interface StopInput {
  id?: string; // Existing stop ID (if updating)
  stopNumber: number;
  stopName: string;
  pickupTime?: string; // HH:MM format
  dropoffTime?: string; // HH:MM format
  fee: number;
  latitude?: number;
  longitude?: number;
  address?: string;
  placeName?: string;
  placeId?: string;
  isSchoolStop: boolean;
}

interface UpdateTransportRouteParams {
  id: string;
  name: string;
  routeNumber: string;
  driverId: string;
  attendantId: string;
  vehicleNumber: string;
  vehicleType: string;
  vehicleModel: string;
  vehicleCapacity: number;
  status: "ACTIVE" | "INACTIVE" | "SUSPENDED" | "OTHER";
  isStopBased: boolean;
  baseFee: number;
  routeDirection: "TO_SCHOOL" | "FROM_SCHOOL" | "BOTH";
  stops: StopInput[];
}

export async function updateTransportRoute({
  id,
  name,
  routeNumber,
  driverId,
  attendantId,
  vehicleNumber,
  vehicleType,
  vehicleModel,
  vehicleCapacity,
  status,
  isStopBased,
  baseFee,
  routeDirection,
  stops,
}: UpdateTransportRouteParams) {
  // Check admin access
  await isAdmin();

  // Validate inputs
  if (!id) {
    throw new Error("Route ID is required");
  }

  if (!name.trim() || !routeNumber.trim() || !driverId || !attendantId) {
    throw new Error("Name, route number, driver, and attendant are required");
  }

  if (!vehicleNumber.trim() || !vehicleType.trim() || !vehicleModel.trim()) {
    throw new Error("Vehicle details are required");
  }

  if (vehicleCapacity <= 0) {
    throw new Error("Vehicle capacity must be greater than 0");
  }

  if (stops.length === 0) {
    throw new Error("At least one stop is required");
  }

  // Validate school stop - exactly one must be marked
  const schoolStops = stops.filter((s) => s.isSchoolStop);
  if (schoolStops.length === 0) {
    throw new Error("At least one stop must be marked as the School Stop");
  }
  if (schoolStops.length > 1) {
    throw new Error("Only one stop can be marked as the School Stop");
  }

  // Get active academic year
  const academicYear = await getActiveAcademicYear();

  // Check route exists
  const existingRoute = await db.transportRoute.findUnique({
    where: { id },
    include: {
      stops: {
        include: {
          // Use transport assignments for student count
          transportAssignments: {
            where: {
              academicYearId: academicYear.id,
            },
            select: {
              id: true,
              studentId: true,
            },
          },
        },
      },
    },
  });

  if (!existingRoute) {
    throw new Error("Route not found");
  }

  // Verify route belongs to current academic year
  if (existingRoute.academicYearId !== academicYear.id) {
    throw new Error("Route does not belong to the current academic year");
  }

  // Check for duplicate route number within the same academic year (if changed)
  if (routeNumber !== existingRoute.routeNumber) {
    const duplicateRoute = await db.transportRoute.findFirst({
      where: {
        routeNumber: routeNumber.trim(),
        academicYearId: academicYear.id,
        id: { not: id },
      },
    });

    if (duplicateRoute) {
      throw new Error(`Route number ${routeNumber} already exists for this academic year`);
    }
  }

  // Get all students currently assigned to this route using transport assignments
  const assignedStudentIds = existingRoute.stops.flatMap((stop) =>
    stop.transportAssignments.map((ta) => ta.studentId)
  );

  // Check if capacity change would affect assigned students
  if (vehicleCapacity < assignedStudentIds.length) {
    throw new Error(
      `Cannot reduce capacity to ${vehicleCapacity}. ${assignedStudentIds.length} students are currently assigned to this route.`
    );
  }

  // Parse times and prepare stops
  const parsedStops = stops.map((stop) => {
    let pickupTime: Date | null = null;
    let dropoffTime: Date | null = null;

    if (stop.pickupTime) {
      const [hours, minutes] = stop.pickupTime.split(":").map(Number);
      pickupTime = new Date();
      pickupTime.setHours(hours, minutes, 0, 0);
    }

    if (stop.dropoffTime) {
      const [hours, minutes] = stop.dropoffTime.split(":").map(Number);
      dropoffTime = new Date();
      dropoffTime.setHours(hours, minutes, 0, 0);
    }

    return {
      id: stop.id,
      stopNumber: stop.stopNumber,
      stopName: stop.stopName.trim(),
      pickupTime,
      dropoffTime,
      fee: stop.fee,
      latitude: stop.latitude,
      longitude: stop.longitude,
      address: stop.address,
      placeName: stop.placeName,
      placeId: stop.placeId,
      isSchoolStop: stop.isSchoolStop,
    };
  });

  // Update route with stops in a transaction
  const result = await db.$transaction(async (tx) => {
    // Get existing stop IDs
    const existingStopIds = existingRoute.stops.map((s) => s.id);
    const newStopIds = parsedStops.filter((s) => s.id).map((s) => s.id);

    // Find stops to delete (those not in the new list)
    const stopsToDelete = existingStopIds.filter((id) => !newStopIds.includes(id));

    // Check if any stops to delete have students assigned (using transport assignments)
    const stopsWithStudents = existingRoute.stops.filter(
      (s) => stopsToDelete.includes(s.id) && s.transportAssignments.length > 0
    );

    if (stopsWithStudents.length > 0) {
      const stopNames = stopsWithStudents.map((s) => s.stopName).join(", ");
      throw new Error(
        `Cannot delete stops with assigned students: ${stopNames}. Please reassign students first.`
      );
    }

    // Delete removed stops
    if (stopsToDelete.length > 0) {
      await tx.transportRouteStop.deleteMany({
        where: {
          id: { in: stopsToDelete },
        },
      });
    }

    // Update or create stops
    for (const stop of parsedStops) {
      if (stop.id) {
        // Update existing stop
        await tx.transportRouteStop.update({
          where: { id: stop.id },
          data: {
            stopNumber: stop.stopNumber,
            stopName: stop.stopName,
            pickupTime: stop.pickupTime,
            dropoffTime: stop.dropoffTime,
            fee: stop.fee,
            latitude: stop.latitude,
            longitude: stop.longitude,
            address: stop.address,
            placeName: stop.placeName,
            placeId: stop.placeId,
            isSchoolStop: stop.isSchoolStop,
          },
        });
      } else {
        // Create new stop
        await tx.transportRouteStop.create({
          data: {
            routeId: id,
            stopNumber: stop.stopNumber,
            stopName: stop.stopName,
            pickupTime: stop.pickupTime,
            dropoffTime: stop.dropoffTime,
            fee: stop.fee,
            latitude: stop.latitude,
            longitude: stop.longitude,
            address: stop.address,
            placeName: stop.placeName,
            placeId: stop.placeId,
            isSchoolStop: stop.isSchoolStop,
          },
        });
      }
    }

    // Update the route
    const updatedRoute = await tx.transportRoute.update({
      where: { id },
      data: {
        name: name.trim(),
        routeNumber: routeNumber.trim(),
        driverId,
        attendantId,
        vehicleNumber: vehicleNumber.trim(),
        vehicleType: vehicleType.trim(),
        vehicleModel: vehicleModel.trim(),
        vehicleCapacity,
        status: status as TransportRouteStatus,
        routeDirection: routeDirection as RouteDirection,
        isStopBased,
        baseFee,
        availableSeats: vehicleCapacity - assignedStudentIds.length,
        occupiedSeats: assignedStudentIds.length,
      },
      include: {
        driver: {
          select: {
            id: true,
            name: true,
            phone: true,
          },
        },
        attendant: {
          select: {
            id: true,
            name: true,
            phone: true,
          },
        },
        stops: {
          orderBy: {
            stopNumber: "asc",
          },
        },
      },
    });

    return updatedRoute;
  });

  try {
    const auth = await getAuthOrRedirect();
    const schoolStop = result.stops.find((s) => s.isSchoolStop);
    await logSuccess("UPDATE", "TransportRoute", {
      userId: auth.user.id,
      userEmail: auth.user.email,
      details: `Updated transport route "${result.name}" (Route #${result.routeNumber}) - Vehicle: ${result.vehicleNumber} (${result.vehicleType}, ${result.vehicleModel}, Capacity: ${result.vehicleCapacity}) with ${result.stops.length} stop(s)${result.isStopBased ? " (stop-based pricing)" : ` (base fee: ₹${result.baseFee})`} - Direction: ${result.routeDirection} - School Stop: ${schoolStop?.stopName || "Not set"} - Status: ${result.status}`,
      metadata: {
        routeId: result.id,
        name: result.name,
        routeNumber: result.routeNumber,
        vehicleNumber: result.vehicleNumber,
        vehicleType: result.vehicleType,
        vehicleModel: result.vehicleModel,
        capacity: result.vehicleCapacity,
        driverId: result.driver.id,
        driverName: result.driver.name,
        attendantId: result.attendant.id,
        attendantName: result.attendant.name,
        stopsCount: result.stops.length,
        isStopBased: result.isStopBased,
        baseFee: result.baseFee,
        routeDirection: result.routeDirection,
        schoolStopName: schoolStop?.stopName,
        status: result.status,
      },
    });
  } catch (logError) {
    console.error("Failed to log transport route update:", logError);
  }

  return {
    id: result.id,
    name: result.name,
    routeNumber: result.routeNumber,
    driver: result.driver.name,
    driverId: result.driver.id,
    driverPhone: result.driver.phone,
    attendant: result.attendant.name,
    attendantId: result.attendant.id,
    attendantPhone: result.attendant.phone,
    plate: result.vehicleNumber,
    vehicleType: result.vehicleType,
    vehicleModel: result.vehicleModel,
    capacity: result.vehicleCapacity,
    availableSeats: result.availableSeats,
    occupiedSeats: result.occupiedSeats,
    fee: result.baseFee,
    baseFee: result.baseFee,
    enrolled: assignedStudentIds.length,
    status: result.status === "ACTIVE" ? "Active" : "Inactive",
    stops: result.stops.map((s) => s.stopName),
    stopFees: result.stops.map((s) => ({ name: s.stopName, fee: s.fee })),
    chargeByStop: result.isStopBased,
    isStopBased: result.isStopBased,
  };
}
