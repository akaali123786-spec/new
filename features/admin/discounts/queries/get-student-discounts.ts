"use server";

import { db } from "@/lib/db";
import { getAuthOrRedirect } from "@/features/auth/queries/get-auth-or-redirect";
import { getActiveAcademicYear } from "@/features/admin/academic-year/queries/get-active-academic-year";

export interface StudentDiscountData {
  id: string;
  studentId: string;
  studentName: string;
  studentGrade: string;
  name: string;
  amount: number;
  reason: string | null;
  appliedBy: string | null;
  isActive: boolean;
  createdAt: string;
}

/**
 * Get all discounts for a specific student
 */
export async function getStudentDiscounts(studentId: string): Promise<StudentDiscountData[]> {
  await getAuthOrRedirect();
  
  const academicYear = await getActiveAcademicYear();

  const discounts = await db.studentDiscount.findMany({
    where: {
      studentId,
      academicYearId: academicYear.id,
    },
    include: {
      student: {
        select: {
          firstName: true,
          lastName: true,
          grade: {
            select: {
              name: true,
            },
          },
        },
      },
    },
    orderBy: {
      createdAt: "desc",
    },
  });

  return discounts.map((discount) => ({
    id: discount.id,
    studentId: discount.studentId,
    studentName: `${discount.student.firstName} ${discount.student.lastName}`,
    studentGrade: discount.student.grade?.name || "N/A",
    name: discount.name,
    amount: Number(discount.amount),
    reason: discount.reason,
    appliedBy: discount.appliedBy,
    isActive: discount.isActive,
    createdAt: discount.createdAt.toISOString(),
  }));
}

/**
 * Get all discounts for the current academic year (for admin view)
 */
export async function getAllDiscounts(): Promise<StudentDiscountData[]> {
  await getAuthOrRedirect();
  
  const academicYear = await getActiveAcademicYear();

  const discounts = await db.studentDiscount.findMany({
    where: {
      academicYearId: academicYear.id,
    },
    include: {
      student: {
        select: {
          firstName: true,
          lastName: true,
          grade: {
            select: {
              name: true,
            },
          },
        },
      },
    },
    orderBy: [
      { isActive: "desc" },
      { createdAt: "desc" },
    ],
  });

  return discounts.map((discount) => ({
    id: discount.id,
    studentId: discount.studentId,
    studentName: `${discount.student.firstName} ${discount.student.lastName}`,
    studentGrade: discount.student.grade?.name || "N/A",
    name: discount.name,
    amount: Number(discount.amount),
    reason: discount.reason,
    appliedBy: discount.appliedBy,
    isActive: discount.isActive,
    createdAt: discount.createdAt.toISOString(),
  }));
}

/**
 * Get total active discount amount for a student
 */
export async function getStudentTotalDiscount(studentId: string): Promise<number> {
  await getAuthOrRedirect();
  
  const academicYear = await getActiveAcademicYear();

  const result = await db.studentDiscount.aggregate({
    where: {
      studentId,
      academicYearId: academicYear.id,
      isActive: true,
    },
    _sum: {
      amount: true,
    },
  });

  return Number(result._sum.amount) || 0;
}

