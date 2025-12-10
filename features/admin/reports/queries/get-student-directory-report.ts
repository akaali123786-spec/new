"use server";

import { db } from "@/lib/db";
import { getAuthOrRedirect } from "@/features/auth/queries/get-auth-or-redirect";
import { getActiveAcademicYear } from "@/features/admin/academic-year/queries/get-active-academic-year";

export interface StudentDirectoryReportItem {
  id: string;
  studentName: string;
  rollNumber: string | null;
  grade: string;
  section: string;
  email: string;
  mobileNumber: string;
  address: string;
  status: string;
  admissionClass: string;
}

export async function getStudentDirectoryReport(
  gradeId?: string,
  sectionId?: string,
  status?: "ACTIVE" | "SUSPENDED"
): Promise<StudentDirectoryReportItem[]> {
  await getAuthOrRedirect();
  const academicYear = await getActiveAcademicYear();

  const enrollments = await db.studentEnrollment.findMany({
    where: {
      academicYearId: academicYear.id,
      ...(gradeId && { gradeId }),
      ...(sectionId && { gradeSectionId: sectionId }),
      ...(status && {
        student: {
          status: status === "ACTIVE" ? "ACTIVE" : "SUSPENDED",
        },
      }),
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
          admissionClass: true,
        },
      },
      grade: {
        select: {
          name: true,
        },
      },
    },
    orderBy: [
      { grade: { name: "asc" } },
      { section: "asc" },
      { rollNumber: "asc" },
    ],
  });

  return enrollments.map((enrollment) => ({
    id: enrollment.student.id,
    studentName: `${enrollment.student.firstName} ${enrollment.student.lastName}`,
    rollNumber: enrollment.rollNumber,
    grade: enrollment.grade.name,
    section: enrollment.section || "N/A",
    email: enrollment.student.primaryEmail,
    mobileNumber: enrollment.student.mobileNumber,
    address: enrollment.student.residentialAddress || enrollment.student.permanentAddress || "N/A",
    status: enrollment.student.status,
    admissionClass: enrollment.student.admissionClass,
  }));
}





