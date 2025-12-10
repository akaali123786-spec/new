"use server";

import { db } from "@/lib/db";
import { getAuthOrRedirect } from "@/features/auth/queries/get-auth-or-redirect";
import { getActiveAcademicYear } from "@/features/admin/academic-year/queries/get-active-academic-year";
import { getAuth } from "@/features/auth/queries/get-auth";
import { logSuccess, logFailure } from "@/lib/audit/log-audit-event";

type StudentAttendance = {
  studentId: string;
  status: "Present" | "Absent" | "Late" | "Excused";
  remarks?: string;
};

type BulkMarkAttendanceInput = {
  gradeSubjectId: string;
  attendanceDate: Date;
  students: StudentAttendance[];
};

export async function bulkMarkAttendance(input: BulkMarkAttendanceInput) {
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
    const results = await Promise.all(
      input.students.map((student) =>
        db.attendance.upsert({
          where: {
            gradeSubjectId_studentId_attendanceDate: {
              gradeSubjectId: input.gradeSubjectId,
              studentId: student.studentId,
              attendanceDate: input.attendanceDate,
            },
          },
          create: {
            gradeSubjectId: input.gradeSubjectId,
            academicYearId: academicYear.id,
            studentId: student.studentId,
            attendanceDate: input.attendanceDate,
            status: student.status,
            remarks: student.remarks,
            markedBy: user.staffId!,
          },
          update: {
            status: student.status,
            remarks: student.remarks,
            markedBy: user.staffId!,
          },
        })
      )
    );

    // Get grade subject details for logging
    const gradeSubject = await db.gradeSubject.findUnique({
      where: { id: input.gradeSubjectId },
      include: {
        gradeSection: {
          include: { grade: true },
        },
        subject: {
          select: { name: true },
        },
      },
    });

    const statusCounts = input.students.reduce((acc, s) => {
      acc[s.status] = (acc[s.status] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);
    const statusSummary = Object.entries(statusCounts).map(([status, count]) => `${count} ${status}`).join(", ");

    await logSuccess("UPDATE", "Attendance", {
      userId: auth.user.id,
      userEmail: auth.user.email,
      details: `Bulk marked attendance for ${results.length} students (${statusSummary}) for grade section "${gradeSubject?.gradeSection.grade.name}-${gradeSubject?.gradeSection.section || ""}" in subject "${gradeSubject?.subject.name}" on ${input.attendanceDate.toLocaleDateString()}`,
      metadata: {
        studentCount: results.length,
        attendanceDate: input.attendanceDate.toISOString(),
        gradeSubjectId: input.gradeSubjectId,
        gradeName: gradeSubject?.gradeSection.grade.name,
        section: gradeSubject?.gradeSection.section,
        subjectName: gradeSubject?.subject.name,
        statusCounts,
      },
    });

    return { success: true, count: results.length };
  } catch (error) {
    await logFailure("UPDATE", "Attendance", {
      userId: auth.user.id,
      userEmail: auth.user.email,
      details: `Failed to bulk mark attendance: ${error instanceof Error ? error.message : "Unknown error"}`,
    });
    throw error;
  }
}

