"use server";

import { db } from "@/lib/db";

export async function getActiveAcademicYear() {
  const academicYear = await db.academicYear.findFirst({
    where: { isActive: true },
  });

  if (!academicYear) {
    throw new Error("No active academic year found. Please create one in settings.");
  }

  return academicYear;
}


