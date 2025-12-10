"use server";

import { db } from "@/lib/db";
import { getAuthOrRedirect } from "@/features/auth/queries/get-auth-or-redirect";
import { getActiveAcademicYear } from "@/features/admin/academic-year/queries/get-active-academic-year";

export async function getTransportRoutes() {
  await getAuthOrRedirect();
  const academicYear = await getActiveAcademicYear();
  
  // Get routes for the current academic year with transport assignments
  const routes = await db.transportRoute.findMany({
    where: {
      academicYearId: academicYear.id,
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
        include: {
          // Use transport assignments filtered by academic year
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
                  primaryEmail: true,
                  mobileNumber: true,
                  status: true,
                  enrollments: {
                    where: {
                      academicYearId: academicYear.id,
                    },
                    include: {
                      grade: {
                        select: {
                          id: true,
                          name: true,
                        },
                      },
                    },
                    take: 1,
                  },
                },
              },
            },
          },
        },
      },
    },
    orderBy: {
      routeNumber: "asc",
    },
  });

  return routes.map((route) => {
    // Count enrolled students (active only) across all stops using transport assignments
    const enrolledCount = route.stops.reduce(
      (sum: number, stop) => sum + stop.transportAssignments.filter(
        (ta) => ta.student.status === "ACTIVE"
      ).length,
      0
    );

    // Get all students enrolled in this route from transport assignments
    const allStudents = route.stops.flatMap((stop) =>
      stop.transportAssignments
        .filter((ta) => ta.student.status === "ACTIVE")
        .map((ta) => {
          const student = ta.student;
          const enrollment = student.enrollments?.[0];
          // Get grade from enrollment
          const gradeName = enrollment?.grade?.name || "";
          const section = enrollment?.section || "";
          // Only show section if both grade and section exist
          const gradeDisplay = gradeName 
            ? (section ? `${gradeName}-${section}` : gradeName)
            : (section ? section : "N/A");
          
          return {
            id: student.id,
            name: `${student.firstName} ${student.lastName}`,
            grade: gradeDisplay,
            rollNumber: enrollment?.rollNumber || "",
            email: student.primaryEmail,
            phone: student.mobileNumber,
            avatar: `https://i.pravatar.cc/150?u=${student.id}`,
            stopName: stop.stopName,
            assignmentId: ta.id, // Include assignment ID for potential operations
          };
        })
    );

    // Map stops to include fee, location, and student count
    const stops = route.stops.map((stop) => ({
      id: stop.id,
      name: stop.stopName,
      fee: stop.fee,
      stopNumber: stop.stopNumber,
      // For single direction routes, use pickupTime as "time"
      time: stop.pickupTime?.toISOString().split("T")[1]?.slice(0, 5) || "",
      // For BOTH routes: pickupTime = morningTime, dropoffTime = afternoonTime
      morningTime: stop.pickupTime?.toISOString().split("T")[1]?.slice(0, 5) || "",
      afternoonTime: stop.dropoffTime?.toISOString().split("T")[1]?.slice(0, 5) || "",
      studentCount: stop.transportAssignments.filter(
        (ta) => ta.student.status === "ACTIVE"
      ).length,
      latitude: stop.latitude ? Number(stop.latitude) : undefined,
      longitude: stop.longitude ? Number(stop.longitude) : undefined,
      address: stop.address || undefined,
      placeName: stop.placeName || undefined,
      placeId: stop.placeId || undefined,
      isSchoolStop: stop.isSchoolStop || false,
    }));

    // Use isStopBased from database, or determine from stops if not set
    const isStopBased = route.isStopBased ?? (() => {
      const uniqueFees = new Set(route.stops.map((stop) => stop.fee));
      return uniqueFees.size > 1;
    })();

    // Get base fee - use database value if available, otherwise calculate from stops
    const baseFee = route.baseFee > 0 
      ? route.baseFee 
      : (isStopBased && route.stops.length > 0
          ? Math.min(...route.stops.map((stop) => stop.fee))
          : route.stops[0]?.fee || 0);

    // Find the school stop
    const schoolStop = stops.find((s) => s.isSchoolStop);

    return {
      id: route.id,
      name: route.name,
      routeNumber: route.routeNumber,
      academicYearId: route.academicYearId,
      driver: route.driver.name,
      driverPhone: route.driver.phone,
      driverId: route.driver.id,
      attendant: route.attendant.name,
      attendantPhone: route.attendant.phone,
      attendantId: route.attendant.id,
      phone: route.driver.phone, // For backward compatibility
      plate: route.vehicleNumber,
      vehicleType: route.vehicleType,
      vehicleModel: route.vehicleModel,
      capacity: route.vehicleCapacity,
      availableSeats: route.availableSeats ?? 0,
      occupiedSeats: route.occupiedSeats ?? 0,
      fee: baseFee,
      baseFee: route.baseFee ?? 0,
      enrolled: enrolledCount,
      status: route.status === "ACTIVE" ? "Active" : "Inactive",
      routeDirection: route.routeDirection || "BOTH",
      schoolStop: schoolStop ? {
        id: schoolStop.id,
        name: schoolStop.name,
        latitude: schoolStop.latitude,
        longitude: schoolStop.longitude,
        address: schoolStop.address,
      } : undefined,
      stops: stops.map((s) => s.name),
      stopDetails: stops.map((s) => ({
        id: s.id,
        name: s.name,
        stopNumber: s.stopNumber,
        time: s.time || undefined,
        morningTime: s.morningTime || undefined,
        afternoonTime: s.afternoonTime || undefined,
        fee: s.fee,
        latitude: s.latitude,
        longitude: s.longitude,
        address: s.address,
        placeName: s.placeName,
        placeId: s.placeId,
        isSchoolStop: s.isSchoolStop,
      })),
      stopFees: isStopBased
        ? stops.filter((s) => !s.isSchoolStop).map((s) => ({ name: s.name, fee: s.fee }))
        : undefined,
      chargeByStop: isStopBased,
      isStopBased: route.isStopBased ?? false,
      students: allStudents,
    };
  });
}
