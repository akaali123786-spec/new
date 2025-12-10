"use server";

import { db } from "@/lib/db";
import { getAuthOrRedirect } from "@/features/auth/queries/get-auth-or-redirect";

export async function getPromotionHistory(studentId?: string, academicYearId?: string) {
  await getAuthOrRedirect();
  
  const promotions = await db.studentPromotion.findMany({
    where: {
      ...(studentId && { studentId }),
      ...(academicYearId && { toAcademicYearId: academicYearId }),
    },
    include: {
      student: {
        select: {
          id: true,
          firstName: true,
          lastName: true,
          primaryEmail: true,
        },
      },
      fromAcademicYear: {
        select: {
          id: true,
          year: true,
        },
      },
      toAcademicYear: {
        select: {
          id: true,
          year: true,
        },
      },
      fromGrade: {
        select: {
          id: true,
          name: true,
        },
      },
      toGrade: {
        select: {
          id: true,
          name: true,
        },
      },
    },
    orderBy: {
      promotedAt: "desc",
    },
    take: 100, // Limit to recent 100 promotions
  });

  return promotions.map((promotion) => ({
    id: promotion.id,
    student: {
      id: promotion.student.id,
      name: `${promotion.student.firstName} ${promotion.student.lastName}`,
      email: promotion.student.primaryEmail,
    },
    from: {
      academicYear: promotion.fromAcademicYear.year,
      grade: promotion.fromGrade.name,
      section: promotion.fromSection || "",
    },
    to: {
      academicYear: promotion.toAcademicYear.year,
      grade: promotion.toGrade.name,
      section: promotion.toSection || "",
    },
    promotedAt: promotion.promotedAt,
    notes: promotion.notes,
  }));
}

