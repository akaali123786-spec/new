"use server";

import { db } from "@/lib/db";
import { getAuthOrRedirect } from "@/features/auth/queries/get-auth-or-redirect";

export async function getAllGrades() {
  await getAuthOrRedirect();
  const grades = await db.grade.findMany({
    orderBy: {
      name: "asc",
    },
    include: {
      gradeSections: {
        include: {
          _count: {
            select: {
              students: true,
            },
          },
        },
        orderBy: {
          section: "asc",
        },
      },
      students: {
        where: {
          status: "ACTIVE",
        },
        select: {
          id: true,
        },
      },
    },
  });

  return grades.map((grade) => {
    const sections = grade.gradeSections.map((section) => ({
      id: section.id,
      section: section.section,
      studentCount: section._count.students,
    }));

    return {
      id: grade.id,
      name: grade.name,
      sections,
      totalStudents: grade.students.length,
    };
  });
}

