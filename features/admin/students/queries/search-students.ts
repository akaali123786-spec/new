"use server";

import { db } from "@/lib/db";
import { getAuthOrRedirect } from "@/features/auth/queries/get-auth-or-redirect";
import { getActiveAcademicYear } from "@/features/admin/academic-year/queries/get-active-academic-year";

export async function searchStudents(query: string) {
  await getAuthOrRedirect();
  
  if (!query || query.trim().length < 2) {
    return [];
  }
  
  const academicYear = await getActiveAcademicYear();
  const searchTerm = query.trim().toLowerCase();
  
  const enrollments = await db.studentEnrollment.findMany({
    where: {
      academicYearId: academicYear.id,
      OR: [
        {
          student: {
            OR: [
              { firstName: { contains: searchTerm, mode: "insensitive" } },
              { lastName: { contains: searchTerm, mode: "insensitive" } },
              { primaryEmail: { contains: searchTerm, mode: "insensitive" } },
              { mobileNumber: { contains: searchTerm, mode: "insensitive" } },
            ],
          },
        },
        {
          rollNumber: { contains: searchTerm, mode: "insensitive" },
        },
        {
          grade: {
            name: { contains: searchTerm, mode: "insensitive" },
          },
        },
      ],
    },
    include: {
      student: {
        select: {
          id: true,
          firstName: true,
          lastName: true,
          primaryEmail: true,
          mobileNumber: true,
        },
      },
      grade: {
        select: {
          id: true,
          name: true,
        },
      },
    },
    take: 10, // Limit to 10 results
    orderBy: [
      { student: { firstName: "asc" } },
      { student: { lastName: "asc" } },
    ],
  });

  return enrollments.map((enrollment) => ({
    id: enrollment.student.id,
    name: `${enrollment.student.firstName} ${enrollment.student.lastName}`,
    email: enrollment.student.primaryEmail,
    phone: enrollment.student.mobileNumber,
    grade: enrollment.grade.name,
    section: enrollment.section || "",
    rollNumber: enrollment.rollNumber || "",
    displayText: `${enrollment.student.firstName} ${enrollment.student.lastName} - ${enrollment.grade.name}${enrollment.section ? `-${enrollment.section}` : ""}${enrollment.rollNumber ? ` (${enrollment.rollNumber})` : ""}`,
  }));
}
