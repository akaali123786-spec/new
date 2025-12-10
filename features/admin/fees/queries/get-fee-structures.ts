"use server";

import { db } from "@/lib/db";
import { getAuthOrRedirect } from "@/features/auth/queries/get-auth-or-redirect";
import { getActiveAcademicYear } from "@/features/admin/academic-year/queries/get-active-academic-year";

export async function getFeeStructures() {
  await getAuthOrRedirect();
  
  const academicYear = await getActiveAcademicYear();
  
  const structures = await db.feeStructure.findMany({
    where: {
      academicYearId: academicYear.id,
    },
    include: {
      academicYear: {
        select: {
          id: true,
          year: true,
        },
      },
      grade: {
        select: {
          id: true,
          name: true,
        },
      },
      categories: {
        orderBy: {
          dueDate: "asc",
        },
      },
    },
    orderBy: [
      { grade: { name: "asc" } },
    ],
  });

  // Count students for each structure (students with fees matching this structure's grade/section/academicYear)
  const structuresWithCounts = await Promise.all(
    structures.map(async (structure) => {
      // Count all students enrolled in that grade for this academic year
      const studentCount = await db.studentEnrollment.count({
        where: {
          academicYearId: academicYear.id,
          gradeId: structure.gradeId,
          student: {
            status: "ACTIVE",
          },
        },
      });

      // Calculate total from categories
      const total = structure.categories.reduce(
        (sum, cat) => sum + Number(cat.amount),
        0
      );

      // Generate name from grade
      const name = `Grade ${structure.grade.name}`;

      // Map categories to components (with due dates)
      const components = structure.categories.map((cat) => ({
        id: cat.id,
        name: cat.category.replace(/_/g, " "), // Convert "Tuition_Fee" to "Tuition Fee"
        amount: Number(cat.amount),
        dueDate: cat.dueDate.toISOString(),
      }));

      // Get items (unique category names)
      const items = structure.categories.map((cat) =>
        cat.category.replace(/_/g, " ")
      );

      return {
        id: structure.id,
        name,
        year: structure.academicYear.year,
        grade: structure.grade.name,
        gradeId: structure.gradeId,
        total,
        students: studentCount,
        items,
        components,
      };
    })
  );

  return structuresWithCounts;
}

