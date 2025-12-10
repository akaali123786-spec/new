"use server";

import { db } from "@/lib/db";
import { getAuthOrRedirect } from "@/features/auth/queries/get-auth-or-redirect";
import { getActiveAcademicYear } from "@/features/admin/academic-year/queries/get-active-academic-year";

export async function getAllStudents() {
  await getAuthOrRedirect();
  
  const academicYear = await getActiveAcademicYear();
  
  const enrollments = await db.studentEnrollment.findMany({
    where: {
      academicYearId: academicYear.id,
    },
    include: {
      student: {
        select: {
          id: true,
          firstName: true,
          lastName: true,
          primaryEmail: true,
          mobileNumber: true,
          residentialAddress: true,
          permanentAddress: true,
          status: true,
          suspendedAt: true,
          suspendedReason: true,
          suspendedBy: true,
          unsuspendedAt: true,
          unsuspendedBy: true,
        },
      },
      grade: {
        select: {
          id: true,
          name: true,
        },
      },
    },
    orderBy: [
      { grade: { name: "asc" } },
      { section: "asc" },
      { student: { firstName: "asc" } },
    ],
  });

  return enrollments.map((enrollment) => ({
    id: enrollment.student.id,
    firstName: enrollment.student.firstName,
    lastName: enrollment.student.lastName,
    displayName: `${enrollment.student.firstName} ${enrollment.student.lastName}`,
    email: enrollment.student.primaryEmail,
    role: "STUDENT" as const,
    department: `${enrollment.grade.name}-${enrollment.section || ""}`,
    address: enrollment.student.residentialAddress || enrollment.student.permanentAddress || "",
    suspended: enrollment.student.status === "SUSPENDED",
    suspendedAt: enrollment.student.suspendedAt?.toISOString() || null,
    suspendedReason: enrollment.student.suspendedReason || null,
    suspendedBy: enrollment.student.suspendedBy || null,
    unsuspendedAt: enrollment.student.unsuspendedAt?.toISOString() || null,
    unsuspendedBy: enrollment.student.unsuspendedBy || null,
    grade: enrollment.grade.name,
    section: enrollment.section || "",
    mobileNumber: enrollment.student.mobileNumber,
    rollNumber: enrollment.rollNumber,
  }));
}

