"use server";

import { db } from "@/lib/db";
import { getAuthOrRedirect } from "@/features/auth/queries/get-auth-or-redirect";

export async function getTimetable(gradeSectionId: string) {
  await getAuthOrRedirect();

  const entries = await db.timetableEntry.findMany({
    where: { gradeSectionId },
    include: {
      subject: {
        select: {
          id: true,
          name: true,
          code: true,
        },
      },
      teacher: {
        select: {
          id: true,
          name: true,
          email: true,
        },
      },
    },
    orderBy: [
      { dayOfWeek: "asc" },
      { period: "asc" },
    ],
  });

  // Get unique periods with their timings
  const periodsMap = new Map<number, { startTime: string; endTime: string }>();
  entries.forEach(entry => {
    if (!periodsMap.has(entry.period)) {
      periodsMap.set(entry.period, {
        startTime: entry.startTime,
        endTime: entry.endTime,
      });
    }
  });

  // Convert to array and sort by period number
  const periods = Array.from(periodsMap.entries())
    .map(([number, timing]) => ({
      number,
      ...timing,
    }))
    .sort((a, b) => a.number - b.number);

  // Check if Saturday is included
  const hasSaturday = entries.some(e => e.dayOfWeek === 6);

  // Convert entries to timetable data format
  const timetableData: Record<string, { subjectId: string; teacherId: string | null }> = {};
  entries.forEach(entry => {
    const key = `${entry.dayOfWeek}-${entry.period}`;
    timetableData[key] = {
      subjectId: entry.subjectId,
      teacherId: entry.teacherId,
    };
  });

  return {
    periods,
    includeSaturday: hasSaturday,
    timetableData,
    entries: entries.map(entry => ({
      id: entry.id,
      dayOfWeek: entry.dayOfWeek,
      period: entry.period,
      subjectId: entry.subjectId,
      subjectName: entry.subject.name,
      subjectCode: entry.subject.code,
      teacherId: entry.teacherId,
      teacherName: entry.teacher?.name || null,
      startTime: entry.startTime,
      endTime: entry.endTime,
      room: entry.room,
    })),
  };
}

