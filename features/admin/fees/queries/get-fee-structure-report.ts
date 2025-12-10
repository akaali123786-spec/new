"use server";

import { db } from "@/lib/db";
import { getAuthOrRedirect } from "@/features/auth/queries/get-auth-or-redirect";
import { getActiveAcademicYear } from "@/features/admin/academic-year/queries/get-active-academic-year";

export interface FeeStructureReportItem {
  gradeId: string;
  gradeName: string;
  categories: Array<{
    category: string;
    amount: number;
    dueDate: string;
  }>;
  totalAmount: number;
}

export async function getFeeStructureReport(
  academicYearId?: string,
  gradeId?: string
) {
  await getAuthOrRedirect();
  const academicYear = academicYearId
    ? await db.academicYear.findUnique({ where: { id: academicYearId } })
    : await getActiveAcademicYear();

  if (!academicYear) {
    throw new Error("Academic year not found");
  }

  const where: any = {
    academicYearId: academicYear.id,
    ...(gradeId && { gradeId }),
  };

  const feeStructures = await db.feeStructure.findMany({
    where,
    include: {
      grade: {
        select: { id: true, name: true },
      },
      categories: {
        orderBy: { dueDate: "asc" },
      },
    },
    orderBy: {
      grade: { name: "asc" },
    },
  });

  return feeStructures.map((structure) => {
    const categories = structure.categories.map((cat) => ({
      category: cat.category,
      amount: Number(cat.amount),
      dueDate: cat.dueDate.toISOString().split("T")[0],
    }));

    const totalAmount = categories.reduce(
      (sum, cat) => sum + cat.amount,
      0
    );

    return {
      gradeId: structure.grade.id,
      gradeName: structure.grade.name,
      categories,
      totalAmount,
    };
  });
}

