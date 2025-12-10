"use server";

import { db } from "@/lib/db";
import { getAuthOrRedirect } from "@/features/auth/queries/get-auth-or-redirect";

/**
 * Gets all grades with their sections for a specific academic year.
 * Returns all grades even if they don't have sections in the target year yet.
 */
export async function getAllGradesWithSectionsForYear(academicYearId: string) {
  await getAuthOrRedirect();
  
  // Get all grades
  const allGrades = await db.grade.findMany({
    orderBy: {
      name: "asc",
    },
    select: {
      id: true,
      name: true,
    },
  });

  // Get all grade sections for the target academic year
  const gradeSections = await db.gradeSection.findMany({
    where: {
      academicYearId,
    },
    select: {
      id: true,
      gradeId: true,
      section: true,
    },
    orderBy: {
      section: "asc",
    },
  });

  // Group sections by grade
  const sectionsByGrade = new Map<string, Array<{ id: string; section: string }>>();
  for (const section of gradeSections) {
    if (!sectionsByGrade.has(section.gradeId)) {
      sectionsByGrade.set(section.gradeId, []);
    }
    sectionsByGrade.get(section.gradeId)!.push({
      id: section.id,
      section: section.section,
    });
  }

  // Map all grades with their sections (empty array if no sections exist for this year)
  return allGrades.map((grade) => ({
    id: grade.id,
    name: grade.name,
    sections: sectionsByGrade.get(grade.id) || [],
  }));
}

