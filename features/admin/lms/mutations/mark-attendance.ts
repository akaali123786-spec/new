"use server";

import { db } from "@/lib/db";
import { getAuthOrRedirect } from "@/features/auth/queries/get-auth-or-redirect";
import { getActiveAcademicYear } from "@/features/admin/academic-year/queries/get-active-academic-year";
import { getAuth } from "@/features/auth/queries/get-auth";
import { logSuccess, logFailure } from "@/lib/audit/log-audit-event";

type MarkAttendanceInput = {
  gradeSubjectId: string;
  studentId: string;
  attendanceDate: Date;
  status: "Present" | "Absent" | "Late" | "Excused";
  remarks?: string;
};

export async function markAttendance(input: MarkAttendanceInput) {
  await getAuthOrRedirect();
  const academicYear = await getActiveAcademicYear();
  
  const auth = await getAuth();
  if (!auth.user) {
    throw new Error("Unauthorized");
  }

  const user = await db.user.findUnique({
    where: { id: auth.user.id },
    select: { staffId: true },
  });
  
  if (!user || !user.staffId) {
    throw new Error("Unauthorized: Only staff can mark attendance");
  }

  try {
    const attendance = await db.attendance.upsert({
      where: {
        gradeSubjectId_studentId_attendanceDate: {
          gradeSubjectId: input.gradeSubjectId,
          studentId: input.studentId,
          attendanceDate: input.attendanceDate,
        },
      },
      create: {
        gradeSubjectId: input.gradeSubjectId,
        academicYearId: academicYear.id,
        studentId: input.studentId,
        attendanceDate: input.attendanceDate,
        status: input.status,
        remarks: input.remarks,
        markedBy: user.staffId!,
      },
      update: {
        status: input.status,
        remarks: input.remarks,
        markedBy: user.staffId!,
      },
      include: {
        student: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
          },
        },
        gradeSubject: {
          include: {
            gradeSection: {
              include: {
                grade: true,
              },
            },
            subject: true,
          },
        },
      },
    });

    await logSuccess("UPDATE", "Attendance", {
      userId: auth.user.id,
      userEmail: auth.user.email,
      details: `Marked attendance for student "${attendance.student.firstName} ${attendance.student.lastName}" as "${attendance.status}" for grade section "${attendance.gradeSubject.gradeSection.grade.name}-${attendance.gradeSubject.gradeSection.section || ""}" in subject "${attendance.gradeSubject.subject.name}" on ${input.attendanceDate.toLocaleDateString()}${input.remarks ? ` (Remarks: ${input.remarks})` : ""}`,
      metadata: {
        attendanceId: attendance.id,
        studentId: input.studentId,
        studentName: `${attendance.student.firstName} ${attendance.student.lastName}`,
        status: input.status,
        attendanceDate: input.attendanceDate.toISOString(),
        gradeSubjectId: input.gradeSubjectId,
        gradeName: attendance.gradeSubject.gradeSection.grade.name,
        section: attendance.gradeSubject.gradeSection.section,
        subjectName: attendance.gradeSubject.subject.name,
        remarks: input.remarks,
      },
    });

    return attendance;
  } catch (error) {
    await logFailure("UPDATE", "Attendance", {
      userId: auth.user.id,
      userEmail: auth.user.email,
      details: `Failed to mark attendance: ${error instanceof Error ? error.message : "Unknown error"}`,
    });
    throw error;
  }
}

