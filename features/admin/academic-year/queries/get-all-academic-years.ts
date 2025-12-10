"use server";

import { db } from "@/lib/db";
import { getAuthOrRedirect } from "@/features/auth/queries/get-auth-or-redirect";

export async function getAllAcademicYears() {
  await getAuthOrRedirect();
  
  const academicYears = await db.academicYear.findMany({
    orderBy: {
      startDate: "desc",
    },
  });

  return academicYears;
}


