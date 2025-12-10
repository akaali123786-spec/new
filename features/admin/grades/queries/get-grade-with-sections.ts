"use server";

import { db } from "@/lib/db";
import { getAuthOrRedirect } from "@/features/auth/queries/get-auth-or-redirect";
import { getActiveAcademicYear } from "@/features/admin/academic-year/queries/get-active-academic-year";

export async function getGradeWithSections(gradeId: string) {
  await getAuthOrRedirect();
  
  const academicYear = await getActiveAcademicYear();
  
  const grade = await db.grade.findUnique({
    where: { id: gradeId },
    include: {
      gradeSections: {
        where: {
          academicYearId: academicYear.id,
        },
        include: {
          classTeacher: {
            select: {
              id: true,
              name: true,
              email: true,
              phone: true,
              pictures3Key: true,
            },
          },
          studentEnrollments: {
            where: {
              student: {
                status: "ACTIVE",
              },
            },
            select: {
              student: {
                select: {
                  id: true,
                  firstName: true,
                  lastName: true,
                  primaryEmail: true,
                },
              },
              rollNumber: true,
            },
            orderBy: {
              rollNumber: "asc",
            },
          },
          _count: {
            select: {
              studentEnrollments: true,
              gradeSubjects: true,
            },
          },
        },
        orderBy: {
          section: "asc",
        },
      },
    },
  });

  if (!grade) {
    return null;
  }

  return {
    id: grade.id,
    name: grade.name,
    sections: grade.gradeSections.map((section) => ({
      id: section.id,
      section: section.section,
      classTeacher: section.classTeacher
        ? {
            id: section.classTeacher.id,
            name: section.classTeacher.name,
            email: section.classTeacher.email,
            phone: section.classTeacher.phone,
            picture: section.classTeacher.pictures3Key,
          }
        : null,
      studentCount: section._count.studentEnrollments,
      subjectCount: section._count.gradeSubjects,
    })),
  };
}

