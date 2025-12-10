"use server";

import { db } from "@/lib/db";
import { getAuthOrRedirect } from "@/features/auth/queries/get-auth-or-redirect";
import { isAdmin } from "@/features/auth/queries/is-admin";
import { logSuccess, logFailure } from "@/lib/audit/log-audit-event";

export async function assignTeacherToSubject(
  gradeSectionId: string,
  subjectId: string,
  teacherId: string | null
) {
  await isAdmin();
  
  // Check if any timetable entries exist for this section and subject
  const existingEntries = await db.timetableEntry.findMany({
    where: {
      gradeSectionId,
      subjectId,
    },
    take: 1,
  });

  if (existingEntries.length > 0) {
    // Update all existing timetable entries for this section and subject
    await db.timetableEntry.updateMany({
      where: {
        gradeSectionId,
        subjectId,
      },
      data: {
        teacherId,
      },
    });
  } else if (teacherId) {
    // If no entries exist and we're assigning a teacher, create a placeholder entry
    // This allows the teacher assignment to be visible even before timetable is fully set up
    await db.timetableEntry.create({
      data: {
        gradeSectionId,
        subjectId,
        dayOfWeek: 1, // Monday as placeholder
        period: 1, // First period as placeholder
        startTime: "09:00",
        endTime: "10:00",
        teacherId,
      },
    });
  }
  // If teacherId is null and no entries exist, nothing to do

  try {
    const auth = await getAuthOrRedirect();
    const [gradeSection, subject, teacher] = await Promise.all([
      db.gradeSection.findUnique({
        where: { id: gradeSectionId },
        include: { grade: true },
      }),
      db.subject.findUnique({
        where: { id: subjectId },
        select: { name: true, code: true },
      }),
      teacherId ? db.staff.findUnique({
        where: { id: teacherId },
        select: { name: true },
      }) : null,
    ]);

    const subjectName = subject?.name || "Unknown Subject";
    const subjectCode = subject?.code ? ` (${subject.code})` : "";
    const gradeSectionName = gradeSection ? `${gradeSection.grade.name}-${gradeSection.section}` : "Unknown Section";
    
    await logSuccess("UPDATE", "GradeSubject", {
      userId: auth.user.id,
      userEmail: auth.user.email,
      details: teacherId 
        ? `Assigned teacher "${teacher?.name || teacherId}" to subject "${subjectName}${subjectCode}" for grade section "${gradeSectionName}"`
        : `Removed teacher assignment from subject "${subjectName}${subjectCode}" for grade section "${gradeSectionName}"`,
      metadata: {
        gradeSectionId,
        subjectId,
        subjectName,
        subjectCode: subject?.code,
        teacherId,
        teacherName: teacher?.name,
        gradeName: gradeSection?.grade.name,
        gradeId: gradeSection?.grade.id,
        section: gradeSection?.section,
      },
    });
  } catch (logError) {
    console.error("Failed to log teacher assignment:", logError);
  }

  return { success: true };
}

