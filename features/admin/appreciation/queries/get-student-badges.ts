"use server";

import { db } from "@/lib/db";
import { getAuthOrRedirect } from "@/features/auth/queries/get-auth-or-redirect";

interface GetStudentBadgesParams {
  studentId: string;
  academicYearId?: string; // Optional - filter by academic year
}

export async function getStudentBadges({
  studentId,
  academicYearId,
}: GetStudentBadgesParams) {
  await getAuthOrRedirect();

  if (!studentId) {
    throw new Error("Student ID is required");
  }

  const studentBadges = await db.studentBadge.findMany({
    where: {
      studentId,
      ...(academicYearId && { academicYearId }),
    },
    include: {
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

  // Group by academic year
  const groupedByYear = studentBadges.reduce(
    (acc, badge) => {
      const year = badge.academicYear.year;
      if (!acc[year]) {
        acc[year] = {
          academicYearId: badge.academicYear.id,
          academicYear: year,
          badges: [],
        };
      }
      acc[year].badges.push({
        id: badge.id,
        badge: badge.badge,
        awardedBy: badge.awardedBy,
        note: badge.note,
        createdAt: badge.createdAt,
      });
      return acc;
    },
    {} as Record<
      string,
      {
        academicYearId: string;
        academicYear: string;
        badges: Array<{
          id: string;
          badge: { id: string; name: string; description: string | null; imageUrl: string | null };
          awardedBy: { id: string; name: string };
          note: string;
          createdAt: Date;
        }>;
      }
    >
  );

  // Convert to array sorted by year (newest first)
  return Object.values(groupedByYear).sort((a, b) =>
    b.academicYear.localeCompare(a.academicYear)
  );
}
