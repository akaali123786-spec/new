"use server";

import { db } from "@/lib/db";
import { getAuthOrRedirect } from "@/features/auth/queries/get-auth-or-redirect";
import { StudentStatus } from "@prisma/client";

export async function checkStudentsForYearTransition(
  targetAcademicYearId: string
) {
  await getAuthOrRedirect();

  // Get the target academic year
  const targetYear = await db.academicYear.findUnique({
    where: { id: targetAcademicYearId },
  });

  if (!targetYear) {
    throw new Error("Academic year not found");
  }

  // Get current active academic year (if any)
  const currentActiveYear = await db.academicYear.findFirst({
    where: { isActive: true },
  });

  // If no current active year, all students are "ready" (first year setup)
  if (!currentActiveYear || currentActiveYear.id === targetAcademicYearId) {
    return {
      canActivate: true,
      totalStudents: 0,
      handledStudents: 0,
      unhandledStudents: [],
      studentsWithOutstandingFees: [],
      handledStudentsList: [],
      currentYear: currentActiveYear?.year || "",
      targetYear: targetYear.year,
    };
  }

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
          primaryEmail: true,
        },
      },
      grade: {
        select: {
          name: true,
        },
      },
      gradeSection: {
        select: {
          section: true,
        },
      },
    },
  });

  const handledStudents: Array<{
    id: string;
    name: string;
    currentGrade: string;
    reason: "enrolled" | "transferred" | "graduated" | "inactive";
  }> = [];

  const unhandledStudents: Array<{
    id: string;
    name: string;
    email: string;
    currentGrade: string;
    currentSection: string;
  }> = [];

  const studentsWithOutstandingFees: Array<{
    id: string;
    name: string;
    email: string;
    currentGrade: string;
    currentSection: string;
    outstandingAmount: number;
  }> = [];

  // Check each student
  for (const enrollment of currentYearEnrollments) {
    const student = enrollment.student;
    const currentGrade = `${enrollment.grade.name}${enrollment.gradeSection?.section ? ` Section ${enrollment.gradeSection.section}` : ""}`;

    // Check if student has left the school
    const hasLeftSchool =
      student.status === StudentStatus.TRANSFERRED ||
      student.status === StudentStatus.GRADUATED ||
      student.status === StudentStatus.INACTIVE;

    // Check if student has enrollment in the new academic year
    const newYearEnrollment = await db.studentEnrollment.findUnique({
      where: {
        studentId_academicYearId: {
          studentId: student.id,
          academicYearId: targetAcademicYearId,
        },
      },
      include: {
        grade: {
          select: {
            name: true,
          },
        },
        gradeSection: {
          select: {
            section: true,
          },
        },
      },
    });

    // Check for outstanding fees (only for students who are continuing)
    // Students who left don't need to clear fees
    let outstandingAmount = 0;
    if (!hasLeftSchool) {
      const outstandingFees = await db.fee.findMany({
        where: {
          studentId: student.id,
          academicYearId: currentActiveYear.id,
          status: "PENDING",
        },
      });

      // Calculate total outstanding amount
      for (const fee of outstandingFees) {
        const balance = Number(fee.amount) - Number(fee.paidAmount);
        if (balance > 0) {
          outstandingAmount += balance;
        }
      }
    }

    if (hasLeftSchool) {
      // Student has left, determine reason
      let reason: "transferred" | "graduated" | "inactive" = "transferred";
      if (student.status === StudentStatus.GRADUATED) {
        reason = "graduated";
      } else if (student.status === StudentStatus.INACTIVE) {
        reason = "inactive";
      }

      handledStudents.push({
        id: student.id,
        name: `${student.firstName} ${student.lastName}`,
        currentGrade,
        reason,
      });
    } else if (newYearEnrollment) {
      // Student has enrollment in new year
      const newGrade = `${newYearEnrollment.grade.name}${newYearEnrollment.gradeSection?.section ? ` Section ${newYearEnrollment.gradeSection.section}` : ""}`;
      handledStudents.push({
        id: student.id,
        name: `${student.firstName} ${student.lastName}`,
        currentGrade: newGrade,
        reason: "enrolled",
      });

      // Still check for outstanding fees even if enrolled in new year
      if (outstandingAmount > 0) {
        studentsWithOutstandingFees.push({
          id: student.id,
          name: `${student.firstName} ${student.lastName}`,
          email: student.primaryEmail,
          currentGrade: enrollment.grade.name,
          currentSection: enrollment.gradeSection?.section || "",
          outstandingAmount,
        });
      }
    } else {
      // Student needs to be handled
      unhandledStudents.push({
        id: student.id,
        name: `${student.firstName} ${student.lastName}`,
        email: student.primaryEmail,
        currentGrade: enrollment.grade.name,
        currentSection: enrollment.gradeSection?.section || "",
      });

      // Also check for outstanding fees
      if (outstandingAmount > 0) {
        studentsWithOutstandingFees.push({
          id: student.id,
          name: `${student.firstName} ${student.lastName}`,
          email: student.primaryEmail,
          currentGrade: enrollment.grade.name,
          currentSection: enrollment.gradeSection?.section || "",
          outstandingAmount,
        });
      }
    }
  }

  return {
    canActivate: unhandledStudents.length === 0 && studentsWithOutstandingFees.length === 0,
    totalStudents: currentYearEnrollments.length,
    handledStudents: handledStudents.length,
    unhandledStudents,
    studentsWithOutstandingFees,
    handledStudentsList: handledStudents,
    currentYear: currentActiveYear.year,
    targetYear: targetYear.year,
  };
}

