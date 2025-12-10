"use server";

import { db } from "@/lib/db";
import { StaffDesignation, StaffStatus } from "@prisma/client";
import { getAuthOrRedirect } from "@/features/auth/queries/get-auth-or-redirect";

export async function getDrivers() {
  await getAuthOrRedirect();
  const drivers = await db.staff.findMany({
    where: {
      designation: StaffDesignation.DRIVER,
      status: StaffStatus.ACTIVE,
    },
    select: {
      id: true,
      name: true,
      phone: true,
      email: true,
    },
    orderBy: {
      name: "asc",
    },
  });

  return drivers;
}

export async function getAttendants() {
  await getAuthOrRedirect();
  const attendants = await db.staff.findMany({
    where: {
      designation: StaffDesignation.ATTENDANT,
      status: StaffStatus.ACTIVE,
    },
    select: {
      id: true,
      name: true,
      phone: true,
      email: true,
    },
    orderBy: {
      name: "asc",
    },
  });

  return attendants;
}

