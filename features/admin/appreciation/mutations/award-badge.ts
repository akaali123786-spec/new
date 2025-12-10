"use server";

import { db } from "@/lib/db";
import { getAuthOrRedirect } from "@/features/auth/queries/get-auth-or-redirect";
import { getActiveAcademicYear } from "@/features/admin/academic-year/queries/get-active-academic-year";

interface AwardBadgeParams {
  studentId: string;
  badgeId: string;
  note: string; // Required explanation
}

export async function awardBadge({
  studentId,
  badgeId,
  note,
}: AwardBadgeParams) {
  const { user } = await getAuthOrRedirect(true);

  // Verify user is TEACHER or ADMIN
  if (user.role !== "TEACHER" && user.role !== "ADMIN") {
    throw new Error("Only teachers and admins can award badges");
  }

  // Validate inputs
  if (!studentId) {
    throw new Error("Student ID is required");
  }

  if (!badgeId) {
    throw new Error("Badge ID is required");
  }

  if (!note || !note.trim()) {
    throw new Error("A note explaining why this badge is being awarded is required");
  }

  // Get staffId from user
  const userWithStaff = await db.user.findUnique({
    where: { id: user.id },
    select: { staffId: true },
  });

  if (!userWithStaff?.staffId) {
    throw new Error("Staff profile not found for this user");
  }

  // Verify student exists and is active
  const student = await db.student.findUnique({
    where: { id: studentId },
    select: { id: true, firstName: true, lastName: true, status: true },
  });

  if (!student) {
    throw new Error("Student not found");
  }

  if (student.status !== "ACTIVE") {
    throw new Error("Cannot award badges to inactive students");
  }

  // Verify badge exists and is active
  const badge = await db.badge.findUnique({
    where: { id: badgeId },
    select: { id: true, name: true, isActive: true },
  });

  if (!badge) {
    throw new Error("Badge not found");
  }

  if (!badge.isActive) {
    throw new Error("Cannot award an inactive badge");
  }

  // Get active academic year
  const academicYear = await getActiveAcademicYear();

  // Create the student badge record
  const studentBadge = await db.studentBadge.create({
    data: {
      studentId,
      badgeId,
      awardedById: userWithStaff.staffId,
      note: note.trim(),
      academicYearId: academicYear.id,
    },
    include: {
      student: {
        select: {
          firstName: true,
          lastName: true,
        },
      },
      badge: {
        select: {
          name: true,
        },
      },
      awardedBy: {
        select: {
          name: true,
        },
      },
    },
  });

  return {
    id: studentBadge.id,
    studentName: `${studentBadge.student.firstName} ${studentBadge.student.lastName}`,
    badgeName: studentBadge.badge.name,
    awardedBy: studentBadge.awardedBy.name,
    note: studentBadge.note,
    createdAt: studentBadge.createdAt,
  };
}
