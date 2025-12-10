"use server";

import { db } from "@/lib/db";
import { getAuthOrRedirect } from "@/features/auth/queries/get-auth-or-redirect";

export async function getAllSubjects() {
  await getAuthOrRedirect();
  const subjects = await db.subject.findMany({
    orderBy: {
      name: "asc",
    },
  });

  return subjects;
}

