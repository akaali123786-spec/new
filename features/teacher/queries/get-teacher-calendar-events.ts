"use server";

import { db } from "@/lib/db";
import { getAuthOrRedirect } from "@/features/auth/queries/get-auth-or-redirect";
import { getActiveAcademicYear } from "@/features/admin/academic-year/queries/get-active-academic-year";
import { setHours, setMinutes, startOfWeek, addDays } from "date-fns";
import type { CalendarEvent } from "@/components/event-calendar";

// Subject color mapping
const subjectColors: Record<string, CalendarEvent["color"]> = {
  'Mathematics': 'violet',
  'English': 'rose',
  'Science': 'emerald',
  'Social Studies': 'amber',
  'Hindi': 'orange',
  'Computer Science': 'sky',
  'Physical Education': 'rose',
};

export async function getTeacherCalendarEvents() {
  const auth = await getAuthOrRedirect();
  const academicYear = await getActiveAcademicYear();

  // Get the teacher's staff ID
  const user = await db.user.findUnique({
    where: { id: auth.user.id },
    select: { staffId: true },
  });

  if (!user?.staffId) {
    return [];
  }

  // Get timetable entries for this teacher in the active academic year
  const timetableEntries = await db.timetableEntry.findMany({
    where: {
      teacherId: user.staffId,
      gradeSection: {
        academicYearId: academicYear.id,
      },
    },
    include: {
      subject: {
        select: {
          id: true,
          name: true,
          code: true,
        },
      },
      gradeSection: {
        include: {
          grade: {
            select: {
              id: true,
              name: true,
            },
          },
        },
      },
    },
    orderBy: [
      { dayOfWeek: "asc" },
      { period: "asc" },
    ],
  });

  // Convert to calendar events
  const events: CalendarEvent[] = [];
  const today = new Date();
  const weekStart = startOfWeek(today, { weekStartsOn: 1 }); // Monday

  // Generate events for the next 4 weeks (recurring weekly)
  for (let week = 0; week < 4; week++) {
    timetableEntries.forEach((entry, index) => {
      // dayOfWeek: 1 = Monday, 7 = Sunday
      const dayOffset = entry.dayOfWeek === 7 ? 6 : entry.dayOfWeek - 1; // Convert to 0-6 (Mon-Sun)
      const classDate = addDays(weekStart, dayOffset + (week * 7));

      // Parse time strings (format: "HH:MM")
      const [startHour, startMin] = entry.startTime.split(':').map(Number);
      const [endHour, endMin] = entry.endTime.split(':').map(Number);

      const start = setMinutes(setHours(classDate, startHour), startMin || 0);
      const end = setMinutes(setHours(classDate, endHour), endMin || 0);

      const subjectName = entry.subject.name;
      const gradeName = entry.gradeSection.grade.name;
      const section = entry.gradeSection.section;
      const room = entry.room || "TBA";

      events.push({
        id: `teacher-${entry.id}-week-${week}`,
        title: `${subjectName} - ${gradeName} Section ${section}`,
        description: `${room} • Period ${entry.period}`,
        start,
        end,
        allDay: false,
        color: subjectColors[subjectName] || 'sky',
        location: room,
      });
    });
  }

  return events;
}

