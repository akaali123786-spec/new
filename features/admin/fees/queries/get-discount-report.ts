"use server";

import { db } from "@/lib/db";
import { getAuthOrRedirect } from "@/features/auth/queries/get-auth-or-redirect";
import { getActiveAcademicYear } from "@/features/admin/academic-year/queries/get-active-academic-year";

export interface DiscountReportItem {
  id: string;
  studentId: string;
  studentName: string;
  grade: string;
  section: string | null;
  parentName: string;
  phone: string;
  discountName: string;
  discountAmount: number;
  reason: string | null;
  isActive: boolean;
  appliedDate: string;
}

export interface DiscountSummary {
  totalDiscountsGiven: number;
  totalActiveDiscounts: number;
  totalInactiveDiscounts: number;
  totalDiscountAmount: number;
  activeDiscountAmount: number;
  studentsWithDiscounts: number;
  discountsByType: Array<{
    name: string;
    count: number;
    totalAmount: number;
  }>;
  discountsByGrade: Array<{
    grade: string;
    count: number;
    totalAmount: number;
    students: number;
  }>;
}

export async function getDiscountReport(
  gradeId?: string,
  activeOnly?: boolean,
  academicYearId?: string
): Promise<{ items: DiscountReportItem[]; summary: DiscountSummary }> {
  await getAuthOrRedirect();

  const academicYear = academicYearId
    ? await db.academicYear.findUnique({ where: { id: academicYearId } })
    : await getActiveAcademicYear();

  if (!academicYear) {
    throw new Error("Academic year not found");
  }

  const where: any = {
    academicYearId: academicYear.id,
    ...(activeOnly && { isActive: true }),
    student: {
      status: "ACTIVE",
      ...(gradeId && { gradeId }),
    },
  };

  const discounts = await db.studentDiscount.findMany({
    where,
    include: {
      student: {
        select: {
          id: true,
          firstName: true,
          lastName: true,
          mobileNumber: true,
          fatherName: true,
          motherName: true,
          grade: { select: { id: true, name: true } },
          gradeSection: { select: { section: true } },
        },
      },
    },
    orderBy: [
      { student: { grade: { name: "asc" } } },
      { student: { firstName: "asc" } },
      { createdAt: "desc" },
    ],
  });

  // Build report items
  const items: DiscountReportItem[] = discounts.map((discount) => ({
    id: discount.id,
    studentId: discount.studentId,
    studentName: `${discount.student.firstName} ${discount.student.lastName}`,
    grade: discount.student.grade?.name || "N/A",
    section: discount.student.gradeSection?.section || null,
    parentName: discount.student.fatherName || discount.student.motherName || "N/A",
    phone: discount.student.mobileNumber,
    discountName: discount.name,
    discountAmount: Number(discount.amount),
    reason: discount.reason,
    isActive: discount.isActive,
    appliedDate: discount.createdAt.toISOString().split("T")[0],
  }));

  // Calculate summary
  const activeDiscounts = discounts.filter((d) => d.isActive);
  const inactiveDiscounts = discounts.filter((d) => !d.isActive);

  // Group by discount name (type)
  const discountsByTypeMap = new Map<string, { count: number; totalAmount: number }>();
  discounts.forEach((d) => {
    const existing = discountsByTypeMap.get(d.name) || { count: 0, totalAmount: 0 };
    existing.count += 1;
    existing.totalAmount += Number(d.amount);
    discountsByTypeMap.set(d.name, existing);
  });

  const discountsByType = Array.from(discountsByTypeMap.entries())
    .map(([name, data]) => ({
      name,
      count: data.count,
      totalAmount: data.totalAmount,
    }))
    .sort((a, b) => b.totalAmount - a.totalAmount);

  // Group by grade
  const discountsByGradeMap = new Map<string, { count: number; totalAmount: number; studentIds: Set<string> }>();
  discounts.forEach((d) => {
    const gradeName = d.student.grade?.name || "Unknown";
    const existing = discountsByGradeMap.get(gradeName) || { count: 0, totalAmount: 0, studentIds: new Set() };
    existing.count += 1;
    existing.totalAmount += Number(d.amount);
    existing.studentIds.add(d.studentId);
    discountsByGradeMap.set(gradeName, existing);
  });

  const discountsByGrade = Array.from(discountsByGradeMap.entries())
    .map(([grade, data]) => ({
      grade,
      count: data.count,
      totalAmount: data.totalAmount,
      students: data.studentIds.size,
    }))
    .sort((a, b) => a.grade.localeCompare(b.grade));

  // Count unique students with discounts
  const uniqueStudents = new Set(discounts.map((d) => d.studentId));

  const summary: DiscountSummary = {
    totalDiscountsGiven: discounts.length,
    totalActiveDiscounts: activeDiscounts.length,
    totalInactiveDiscounts: inactiveDiscounts.length,
    totalDiscountAmount: discounts.reduce((sum, d) => sum + Number(d.amount), 0),
    activeDiscountAmount: activeDiscounts.reduce((sum, d) => sum + Number(d.amount), 0),
    studentsWithDiscounts: uniqueStudents.size,
    discountsByType,
    discountsByGrade,
  };

  return { items, summary };
}

/**
 * Get students with their total discount amounts for the current academic year
 */
export async function getStudentsWithDiscounts(
  gradeId?: string,
  academicYearId?: string
): Promise<Array<{
  studentId: string;
  studentName: string;
  grade: string;
  section: string | null;
  totalDiscountAmount: number;
  discountCount: number;
  discounts: Array<{
    name: string;
    amount: number;
    isActive: boolean;
  }>;
}>> {
  await getAuthOrRedirect();

  const academicYear = academicYearId
    ? await db.academicYear.findUnique({ where: { id: academicYearId } })
    : await getActiveAcademicYear();

  if (!academicYear) {
    throw new Error("Academic year not found");
  }

  const students = await db.student.findMany({
    where: {
      status: "ACTIVE",
      ...(gradeId && { gradeId }),
      discounts: {
        some: {
          academicYearId: academicYear.id,
        },
      },
    },
    select: {
      id: true,
      firstName: true,
      lastName: true,
      grade: { select: { name: true } },
      gradeSection: { select: { section: true } },
      discounts: {
        where: {
          academicYearId: academicYear.id,
        },
        select: {
          name: true,
          amount: true,
          isActive: true,
        },
      },
    },
    orderBy: [
      { grade: { name: "asc" } },
      { firstName: "asc" },
    ],
  });

  return students.map((student) => ({
    studentId: student.id,
    studentName: `${student.firstName} ${student.lastName}`,
    grade: student.grade?.name || "N/A",
    section: student.gradeSection?.section || null,
    totalDiscountAmount: student.discounts
      .filter((d) => d.isActive)
      .reduce((sum, d) => sum + Number(d.amount), 0),
    discountCount: student.discounts.filter((d) => d.isActive).length,
    discounts: student.discounts.map((d) => ({
      name: d.name,
      amount: Number(d.amount),
      isActive: d.isActive,
    })),
  }));
}

