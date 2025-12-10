"use server";

import { db } from "@/lib/db";
import { isAdmin } from "@/features/auth/queries/is-admin";
import { logSuccess, logFailure } from "@/lib/audit/log-audit-event";
import { getAuthOrRedirect } from "@/features/auth/queries/get-auth-or-redirect";

interface CreateGradeSectionParams {
  gradeId: string;
  academicYearId: string;
  section: string;
  classTeacherId?: string;
}

export async function createGradeSection({
  gradeId,
  academicYearId,
  section,
  classTeacherId,
}: CreateGradeSectionParams) {
  await isAdmin();

  // Validate inputs
  if (!gradeId || !academicYearId || !section) {
    throw new Error("Grade, academic year, and section are required");
  }

  // Check if section already exists for this grade and academic year
  const normalizedSection = section.trim().toUpperCase();
  const existing = await db.gradeSection.findFirst({
    where: {
      gradeId,
      academicYearId,
      section: normalizedSection,
    },
  });

  if (existing) {
    const grade = await db.grade.findUnique({ where: { id: gradeId } });
    const academicYear = await db.academicYear.findUnique({ where: { id: academicYearId } });
    throw new Error(
      `Section ${section} already exists for ${grade?.name} in ${academicYear?.year}`
    );
  }

  // Verify grade and academic year exist
  const [grade, academicYear] = await Promise.all([
    db.grade.findUnique({ where: { id: gradeId } }),
    db.academicYear.findUnique({ where: { id: academicYearId } }),
  ]);

  if (!grade) {
    throw new Error("Grade not found");
  }

  if (!academicYear) {
    throw new Error("Academic year not found");
  }

  try {
    const auth = await getAuthOrRedirect();
    // Create the grade section
    const gradeSection = await db.gradeSection.create({
      data: {
        gradeId,
        academicYearId,
        section: normalizedSection,
        classTeacherId: classTeacherId || null,
      },
      include: {
        grade: {
          select: {
            id: true,
            name: true,
          },
        },
        academicYear: {
          select: {
            id: true,
            year: true,
          },
        },
      },
    });

    await logSuccess("CREATE", "GradeSection", {
      userId: auth.user.id,
      userEmail: auth.user.email,
      details: `Created section "${gradeSection.section}" for grade "${gradeSection.grade.name}" in academic year "${gradeSection.academicYear.year}"`,
      metadata: { gradeSectionId: gradeSection.id, gradeId, section: gradeSection.section, academicYearId, gradeName: gradeSection.grade.name, academicYear: gradeSection.academicYear.year },
    });

    return {
      id: gradeSection.id,
      section: gradeSection.section,
      grade: {
        id: gradeSection.grade.id,
        name: gradeSection.grade.name,
      },
      academicYear: {
        id: gradeSection.academicYear.id,
        year: gradeSection.academicYear.year,
      },
    };
  } catch (error) {
    const auth = await getAuthOrRedirect();
    await logFailure("CREATE", "GradeSection", {
      userId: auth.user.id,
      userEmail: auth.user.email,
      details: `Failed to create grade section: ${error instanceof Error ? error.message : "Unknown error"}`,
    });
    throw error;
  }
}

/**
 * Create multiple grade sections at once
 */
export async function createMultipleGradeSections(
  gradeId: string,
  academicYearId: string,
  sections: string[],
  classTeacherId?: string
) {
  await isAdmin();

  if (!gradeId || !academicYearId || sections.length === 0) {
    throw new Error("Grade, academic year, and at least one section are required");
  }

  // Normalize sections (trim and uppercase)
  const normalizedSections = sections.map((s) => s.trim().toUpperCase()).filter((s) => s.length > 0);

  if (normalizedSections.length === 0) {
    throw new Error("At least one valid section is required");
  }

  // Check for duplicates in input
  const uniqueSections = Array.from(new Set(normalizedSections));
  if (uniqueSections.length !== normalizedSections.length) {
    throw new Error("Duplicate sections in input");
  }

  // Check which sections already exist
  const existingSections = await db.gradeSection.findMany({
    where: {
      gradeId,
      academicYearId,
      section: {
        in: uniqueSections,
      },
    },
    select: {
      section: true,
    },
  });

  const existingSectionNames = new Set(existingSections.map((s) => s.section));
  const newSections = uniqueSections.filter((s) => !existingSectionNames.has(s));

  if (newSections.length === 0) {
    const grade = await db.grade.findUnique({ where: { id: gradeId } });
    const academicYear = await db.academicYear.findUnique({ where: { id: academicYearId } });
    throw new Error(
      `All sections already exist for ${grade?.name} in ${academicYear?.year}`
    );
  }

  // Create all new sections
  const created = await db.$transaction(
    newSections.map((section) =>
      db.gradeSection.create({
        data: {
          gradeId,
          academicYearId,
          section,
          classTeacherId: classTeacherId || null,
        },
        include: {
          grade: {
            select: {
              id: true,
              name: true,
            },
          },
        },
      })
    )
  );

  return {
    created: created.map((s) => ({
      id: s.id,
      section: s.section,
      grade: s.grade.name,
    })),
    skipped: Array.from(existingSectionNames),
  };
}

