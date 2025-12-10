"use server";

import { db } from "@/lib/db";
import { StaffDesignation, StaffStatus } from "@prisma/client";
import { getAuthOrRedirect } from "@/features/auth/queries/get-auth-or-redirect";

export async function getAllTeachers() {
  await getAuthOrRedirect();
  const teachers = await db.staff.findMany({
    where: {
      designation: StaffDesignation.TEACHER,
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
      status: true,
      joinDate: true,
      address: true,
    },
  });

  return teachers.map((teacher) => ({
    id: teacher.id,
    name: teacher.name,
    email: teacher.email,
    phone: teacher.phone,
    picture: teacher.pictures3Key || "",
    status: teacher.status,
    joinDate: teacher.joinDate.toISOString().split("T")[0],
    address: teacher.address,
  }));
}

