"use server";

import { db } from "@/lib/db";
import { TransportRouteStatus, RouteDirection } from "@prisma/client";
import { isAdmin } from "@/features/auth/queries/is-admin";
import { logSuccess, logFailure } from "@/lib/audit/log-audit-event";
import { getAuthOrRedirect } from "@/features/auth/queries/get-auth-or-redirect";
import { getActiveAcademicYear } from "@/features/admin/academic-year/queries/get-active-academic-year";

interface StopInput {
  stopNumber: number;
  stopName: string;
  pickupTime?: string; // HH:MM format
  dropoffTime?: string; // HH:MM format
  fee: number;
  latitude?: number;
  longitude?: number;
  address?: string;
  placeName?: string; // Place name (e.g., "BMR towers")
  placeId?: string;
  isSchoolStop: boolean;
}

interface CreateTransportRouteParams {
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

export async function createTransportRoute({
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
}: CreateTransportRouteParams) {
  // Check admin access
  await isAdmin();

  // Validate inputs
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

  // Check for duplicate route number within the same academic year
  const existingRoute = await db.transportRoute.findFirst({
    where: {
      routeNumber: routeNumber.trim(),
      academicYearId: academicYear.id,
    },
  });

  if (existingRoute) {
    throw new Error(`Route number ${routeNumber} already exists for this academic year`);
  }

  // Parse times and create stops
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

  // Create route with stops in a transaction
  const result = await db.$transaction(async (tx) => {
    const route = await tx.transportRoute.create({
      data: {
        name: name.trim(),
        routeNumber: routeNumber.trim(),
        driverId,
        attendantId,
        academicYearId: academicYear.id,
        vehicleNumber: vehicleNumber.trim(),
        vehicleType: vehicleType.trim(),
        vehicleModel: vehicleModel.trim(),
        vehicleCapacity,
        status: status as TransportRouteStatus,
        routeDirection: routeDirection as RouteDirection,
        isStopBased,
        baseFee,
        availableSeats: vehicleCapacity,
        occupiedSeats: 0,
        stops: {
          create: parsedStops,
        },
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

    return route;
  });

  try {
    const auth = await getAuthOrRedirect();
    const schoolStop = result.stops.find((s: any) => s.isSchoolStop);
    await logSuccess("CREATE", "TransportRoute", {
      userId: auth.user.id,
      userEmail: auth.user.email,
      details: `Created transport route "${result.name}" (Route #${result.routeNumber}) - Vehicle: ${result.vehicleNumber} (${result.vehicleType}, ${result.vehicleModel}, Capacity: ${result.vehicleCapacity}) with ${result.stops.length} stop(s)${result.isStopBased ? " (stop-based pricing)" : ` (base fee: ₹${result.baseFee})`} - Direction: ${result.routeDirection} - School Stop: ${schoolStop?.stopName || "Not set"} - Status: ${result.status}`,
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
    console.error("Failed to log transport route creation:", logError);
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
    enrolled: 0,
    status: result.status === "ACTIVE" ? "Active" : "Inactive",
    stops: result.stops.map((s) => s.stopName),
    stopFees: result.stops.map((s) => ({ name: s.stopName, fee: s.fee })),
    chargeByStop: result.isStopBased,
    isStopBased: result.isStopBased,
    students: [],
    timings: result.stops.length > 0
      ? `${result.stops[0].pickupTime?.toISOString().split("T")[1]?.slice(0, 5) || ""} - ${result.stops[result.stops.length - 1].dropoffTime?.toISOString().split("T")[1]?.slice(0, 5) || ""}`
      : "",
  };
}

