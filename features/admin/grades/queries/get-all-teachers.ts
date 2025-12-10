"use server";

import { db } from "@/lib/db";
import { StaffDesignation, StaffStatus } from "@prisma/client";
import { getAuthOrRedirect } from "@/features/auth/queries/get-auth-or-redirect";

export async function getAllTeachers() {
  await getAuthOrRedirect();
  const teachers = await db.staff.findMany({
    where: {
      designation: StaffDesignation.TEACHER,
      status: StaffStatus.ACTIVE,
    },
    orderBy: {
      name: "asc",
    },
    select: {
      id: true,
      name: true,
      email: true,
      phone: true,
      pictures3Key: true,
    },
  });

  return teachers;
}

