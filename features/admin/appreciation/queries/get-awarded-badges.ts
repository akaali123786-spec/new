"use server";

import { db } from "@/lib/db";
import { getAuthOrRedirect } from "@/features/auth/queries/get-auth-or-redirect";
import { getActiveAcademicYear } from "@/features/admin/academic-year/queries/get-active-academic-year";

interface GetAwardedBadgesParams {
  academicYearId?: string; // Optional - defaults to active academic year
  gradeId?: string; // Optional - filter by grade
  gradeSectionId?: string; // Optional - filter by section
}

export async function getAwardedBadges({
  academicYearId,
  gradeId,
  gradeSectionId,
}: GetAwardedBadgesParams = {}) {
  const { user } = await getAuthOrRedirect(true);

  // Get staffId from user if they're a teacher
  let staffId: string | null = null;
  if (user.role === "TEACHER") {
    const userWithStaff = await db.user.findUnique({
      where: { id: user.id },
      select: { staffId: true },
    });
    staffId = userWithStaff?.staffId || null;
  }

  // Get academic year
  let targetAcademicYearId = academicYearId;
  if (!targetAcademicYearId) {
    const activeYear = await getActiveAcademicYear();
    targetAcademicYearId = activeYear.id;
  }

  // Build student filter
  const studentFilter: {
    gradeId?: string;
    gradeSectionId?: string;
  } = {};

  if (gradeId) {
    studentFilter.gradeId = gradeId;
  }
  if (gradeSectionId) {
    studentFilter.gradeSectionId = gradeSectionId;
  }

  const awardedBadges = await db.studentBadge.findMany({
    where: {
      academicYearId: targetAcademicYearId,
      // If teacher, only show badges they awarded
      ...(staffId && { awardedById: staffId }),
      // Apply student filters
      ...(Object.keys(studentFilter).length > 0 && {
        student: studentFilter,
      }),
    },
    include: {
      student: {
        select: {
          id: true,
          firstName: true,
          lastName: true,
          pictures3Key: true,
          grade: {
            select: {
              id: true,
              name: true,
            },
          },
          gradeSection: {
            select: {
              id: true,
              section: true,
            },
          },
        },
      },
      badge: {
        select: {
          id: true,
          name: true,
          description: true,
          imageUrl: true,
        },
      },
      awardedBy: {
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
    orderBy: {
      createdAt: "desc",
    },
  });

  return awardedBadges.map((ab) => ({
    id: ab.id,
    student: {
      id: ab.student.id,
      name: `${ab.student.firstName} ${ab.student.lastName}`,
      picture: ab.student.pictures3Key,
      grade: ab.student.grade?.name,
      section: ab.student.gradeSection?.section,
    },
    badge: ab.badge,
    awardedBy: ab.awardedBy,
    note: ab.note,
    academicYear: ab.academicYear.year,
    createdAt: ab.createdAt,
  }));
}
