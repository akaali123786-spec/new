"use server";

import { db } from "@/lib/db";
import { getAuthOrRedirect } from "@/features/auth/queries/get-auth-or-redirect";

/**
 * Get all grades with their sections across all academic years
 * Used for management in settings
 */
export async function getAllGradesWithSections() {
  await getAuthOrRedirect();

  const grades = await db.grade.findMany({
    orderBy: {
      name: "asc",
    },
    include: {
      gradeSections: {
        include: {
          academicYear: {
            select: {
              id: true,
              year: true,
            },
          },
        },
        orderBy: [
          { academicYear: { startDate: "desc" } },
          { section: "asc" },
        ],
      },
    },
  });

  return grades.map((grade) => ({
    id: grade.id,
    name: grade.name,
    sections: grade.gradeSections.map((section) => ({
      id: section.id,
      section: section.section,
      academicYear: {
        id: section.academicYear.id,
        year: section.academicYear.year,
      },
    })),
  }));
}

