"use server";

import { db } from "@/lib/db";
import { isAdmin } from "@/features/auth/queries/is-admin";
import { StudentStatus } from "@prisma/client";
import { logSuccess, logFailure } from "@/lib/audit/log-audit-event";
import { getAuthOrRedirect } from "@/features/auth/queries/get-auth-or-redirect";

export async function setActiveAcademicYear(academicYearId: string) {
  await isAdmin();

  // Get the new academic year
  const newAcademicYear = await db.academicYear.findUnique({
    where: { id: academicYearId },
  });

  if (!newAcademicYear) {
    throw new Error("Academic year not found");
  }

  // Get current active academic year (if any)
  const currentActiveYear = await db.academicYear.findFirst({
    where: { isActive: true },
  });

  // If there's a current active year, validate all students are handled
  if (currentActiveYear && currentActiveYear.id !== academicYearId) {
    // Get all students enrolled in the current active year
    const currentYearEnrollments = await db.studentEnrollment.findMany({
      where: {
        academicYearId: currentActiveYear.id,
      },
      include: {
        student: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            status: true,
          },
        },
      },
    });

    // Check each student
    const unhandledStudents: string[] = [];
    const studentsWithOutstandingFees: string[] = [];

    for (const enrollment of currentYearEnrollments) {
      const student = enrollment.student;

      // Check if student has left the school
      const hasLeftSchool =
        student.status === StudentStatus.TRANSFERRED ||
        student.status === StudentStatus.GRADUATED ||
        student.status === StudentStatus.INACTIVE;

      // Check if student has enrollment in the new academic year
      const hasNewYearEnrollment = await db.studentEnrollment.findUnique({
        where: {
          studentId_academicYearId: {
            studentId: student.id,
            academicYearId: newAcademicYear.id,
          },
        },
      });

      // If student hasn't left AND doesn't have new enrollment, they're unhandled
      if (!hasLeftSchool && !hasNewYearEnrollment) {
        unhandledStudents.push(
          `${student.firstName} ${student.lastName}`
        );
      }

      // Check for outstanding fees (only for students who are continuing)
      // Students who left don't need to clear fees
      if (!hasLeftSchool) {
        const outstandingFees = await db.fee.findMany({
          where: {
            studentId: student.id,
            academicYearId: currentActiveYear.id,
            status: "PENDING",
          },
        });

        // Calculate total outstanding amount
        let totalOutstanding = 0;
        for (const fee of outstandingFees) {
          const balance = Number(fee.amount) - Number(fee.paidAmount);
          if (balance > 0) {
            totalOutstanding += balance;
          }
        }

        // If student has outstanding fees, add to list
        if (totalOutstanding > 0) {
          studentsWithOutstandingFees.push(
            `${student.firstName} ${student.lastName} (₹${totalOutstanding.toLocaleString("en-IN")})`
          );
        }
      }
    }

    // Build error messages
    const errors: string[] = [];

    // If there are unhandled students, prevent activation
    if (unhandledStudents.length > 0) {
      const studentList = unhandledStudents.slice(0, 10).join(", ");
      const remainingCount =
        unhandledStudents.length > 10
          ? ` and ${unhandledStudents.length - 10} more`
          : "";
      errors.push(
        `The following students need to be enrolled in ${newAcademicYear.year} or marked as transferred/graduated: ${studentList}${remainingCount}`
      );
    }

    // If there are students with outstanding fees, prevent activation
    if (studentsWithOutstandingFees.length > 0) {
      const feeList = studentsWithOutstandingFees.slice(0, 10).join(", ");
      const remainingCount =
        studentsWithOutstandingFees.length > 10
          ? ` and ${studentsWithOutstandingFees.length - 10} more`
          : "";
      errors.push(
        `The following students have outstanding fees that need to be cleared: ${feeList}${remainingCount}`
      );
    }

    // If there are any errors, prevent activation
    if (errors.length > 0) {
      throw new Error(
        `Cannot activate academic year. ${errors.join(" ")}`
      );
    }
  }

  // All students are handled, proceed with activation
  // Deactivate all academic years
  await db.academicYear.updateMany({
    where: { isActive: true },
    data: { isActive: false },
  });

  try {
    const auth = await getAuthOrRedirect();
    // Activate the selected one
    const academicYear = await db.academicYear.update({
      where: { id: academicYearId },
      data: { isActive: true },
    });

    await logSuccess("UPDATE", "AcademicYear", {
      userId: auth.user.id,
      userEmail: auth.user.email,
      details: `Set academic year "${academicYear.year}" as active${currentActiveYear ? ` (replaced previously active year "${currentActiveYear.year}")` : ""}`,
      metadata: {
        academicYearId: academicYear.id,
        year: academicYear.year,
        previousActiveYear: currentActiveYear?.year,
        previousActiveYearId: currentActiveYear?.id,
      },
    });

    return academicYear;
  } catch (error) {
    const auth = await getAuthOrRedirect();
    await logFailure("UPDATE", "AcademicYear", {
      userId: auth.user.id,
      userEmail: auth.user.email,
      details: `Failed to set active academic year: ${error instanceof Error ? error.message : "Unknown error"}`,
    });
    throw error;
  }
}


