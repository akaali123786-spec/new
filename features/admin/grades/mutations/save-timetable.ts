"use server";

import { db } from "@/lib/db";
import { isAdmin } from "@/features/auth/queries/is-admin";
import { logSuccess, logFailure } from "@/lib/audit/log-audit-event";
import { getAuthOrRedirect } from "@/features/auth/queries/get-auth-or-redirect";

interface TimetableCell {
  subjectId: string;
  teacherId: string | null;
}

interface SaveTimetableParams {
  gradeSectionId: string;
  timetableData: Record<string, TimetableCell>; // Key format: "day-period" e.g., "1-1" for Monday Period 1
  periods: Array<{ number: number; startTime: string; endTime: string; type?: 'period' | 'break' | 'lunch' }>;
  includeSaturday: boolean;
}

export async function saveTimetable(params: SaveTimetableParams) {
  await isAdmin();

  const { gradeSectionId, timetableData, periods, includeSaturday } = params;

  // Create a map of period numbers to their timings
  const periodTimings = new Map(
    periods.map(p => [p.number, { startTime: p.startTime, endTime: p.endTime }])
  );

  // Get all existing timetable entries for this section
  const existingEntries = await db.timetableEntry.findMany({
    where: { gradeSectionId },
  });

  // Create a set of existing entry keys for quick lookup
  const existingKeys = new Set(
    existingEntries.map(e => `${e.dayOfWeek}-${e.period}`)
  );

  // Process all timetable cells
  const entriesToCreate: Array<{
    gradeSectionId: string;
    subjectId: string;
    dayOfWeek: number;
    period: number;
    startTime: string;
    endTime: string;
    teacherId: string | null;
  }> = [];

  const entriesToUpdate: Array<{
    id: string;
    subjectId: string;
    teacherId: string | null;
    startTime: string;
    endTime: string;
  }> = [];

  // Process days 1-5 (Monday-Friday) and optionally day 6 (Saturday)
  const maxDay = includeSaturday ? 6 : 5;
  
  for (let day = 1; day <= maxDay; day++) {
    for (const period of periods) {
      // Skip break and lunch periods - they are not saved to the database
      if (period.type === 'break' || period.type === 'lunch') {
        continue;
      }
      
      const cellKey = `${day}-${period.number}`;
      const cellData = timetableData[cellKey];
      const timing = periodTimings.get(period.number);

      if (!timing) {
        continue; // Skip if period timing not found
      }

      const existingEntry = existingEntries.find(
        e => e.dayOfWeek === day && e.period === period.number
      );

      if (cellData && cellData.subjectId) {
        // Has data - create or update
        if (existingEntry) {
          entriesToUpdate.push({
            id: existingEntry.id,
            subjectId: cellData.subjectId,
            teacherId: cellData.teacherId,
            startTime: timing.startTime,
            endTime: timing.endTime,
          });
        } else {
          entriesToCreate.push({
            gradeSectionId,
            subjectId: cellData.subjectId,
            dayOfWeek: day,
            period: period.number,
            startTime: timing.startTime,
            endTime: timing.endTime,
            teacherId: cellData.teacherId,
          });
        }
      } else if (existingEntry) {
        // No data but entry exists - delete it
        await db.timetableEntry.delete({
          where: { id: existingEntry.id },
        });
      }
    }
  }

  // Delete entries for days that are no longer included (e.g., Saturday removed)
  if (!includeSaturday) {
    const saturdayEntries = existingEntries.filter(e => e.dayOfWeek === 6);
    for (const entry of saturdayEntries) {
      await db.timetableEntry.delete({
        where: { id: entry.id },
      });
    }
  }

  // Delete entries for periods that no longer exist
  const validPeriodNumbers = new Set(periods.map(p => p.number));
  const entriesToDelete = existingEntries.filter(
    e => !validPeriodNumbers.has(e.period)
  );
  for (const entry of entriesToDelete) {
    await db.timetableEntry.delete({
      where: { id: entry.id },
    });
  }

  // Create new entries
  if (entriesToCreate.length > 0) {
    await db.timetableEntry.createMany({
      data: entriesToCreate,
      skipDuplicates: true,
    });
  }

  // Update existing entries
  for (const update of entriesToUpdate) {
    await db.timetableEntry.update({
      where: { id: update.id },
      data: {
        subjectId: update.subjectId,
        teacherId: update.teacherId,
        startTime: update.startTime,
        endTime: update.endTime,
      },
    });
  }

  try {
    const auth = await getAuthOrRedirect();
    const gradeSection = await db.gradeSection.findUnique({
      where: { id: gradeSectionId },
      include: { grade: true },
    });

    await logSuccess("UPDATE", "Timetable", {
      userId: auth.user.id,
      userEmail: auth.user.email,
      details: `Saved timetable for grade section "${gradeSection?.grade.name}-${gradeSection?.section}" (${entriesToCreate.length} new entries created, ${entriesToUpdate.length} existing entries updated, ${periods.length} periods configured)`,
      metadata: {
        gradeSectionId,
        gradeName: gradeSection?.grade.name,
        gradeId: gradeSection?.grade.id,
        section: gradeSection?.section,
        entriesCreated: entriesToCreate.length,
        entriesUpdated: entriesToUpdate.length,
        periodsCount: periods.length,
        includeSaturday,
      },
    });
  } catch (logError) {
    console.error("Failed to log timetable save:", logError);
  }

  return { success: true, message: "Timetable saved successfully" };
}

