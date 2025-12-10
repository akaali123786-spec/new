"use server";

import { db } from "@/lib/db";
import { getAuthOrRedirect } from "@/features/auth/queries/get-auth-or-redirect";
import { getActiveAcademicYear } from "@/features/admin/academic-year/queries/get-active-academic-year";

export async function getTeacherSchedule() {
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

  // Get current date and calculate this week's dates
  const now = new Date();
  const currentDay = now.getDay(); // 0 = Sunday, 1 = Monday, etc.
  const mondayOffset = currentDay === 0 ? -6 : 1 - currentDay; // Adjust to get Monday
  const monday = new Date(now);
  monday.setDate(now.getDate() + mondayOffset);
  monday.setHours(0, 0, 0, 0);
  
  const sunday = new Date(monday);
  sunday.setDate(monday.getDate() + 6);
  sunday.setHours(23, 59, 59, 999);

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
          _count: {
            select: {
              studentEnrollments: true,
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

  // Convert to schedule format
  const dayNames = ["", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
  const todayDayName = dayNames[now.getDay() === 0 ? 7 : now.getDay()];
  const tomorrow = new Date(now);
  tomorrow.setDate(now.getDate() + 1);
  const tomorrowDayName = dayNames[tomorrow.getDay() === 0 ? 7 : tomorrow.getDay()];

  const formatTime = (time: string) => {
    const [hours, minutes] = time.split(":");
    const hour = parseInt(hours, 10);
    const ampm = hour >= 12 ? "PM" : "AM";
    const displayHour = hour % 12 || 12;
    return `${displayHour}:${minutes} ${ampm}`;
  };

  // Calculate which days to include (today, tomorrow, day after tomorrow - 3 days total)
  const currentDayOfWeek = now.getDay();
  const daysToInclude = new Set<number>();
  
  // Add today (convert 0=Sunday to 7 for consistency with dayOfWeek in DB)
  const todayDayOfWeek = currentDayOfWeek === 0 ? 7 : currentDayOfWeek;
  daysToInclude.add(todayDayOfWeek);
  
  // Add tomorrow
  const tomorrowDayOfWeek = ((currentDayOfWeek + 1) % 7) === 0 ? 7 : ((currentDayOfWeek + 1) % 7);
  daysToInclude.add(tomorrowDayOfWeek);
  
  // Add day after tomorrow
  const dayAfterTomorrowDayOfWeek = ((currentDayOfWeek + 2) % 7) === 0 ? 7 : ((currentDayOfWeek + 2) % 7);
  daysToInclude.add(dayAfterTomorrowDayOfWeek);

  const schedule = timetableEntries
    .filter((entry) => {
      // Only include entries for the next 3 days
      return daysToInclude.has(entry.dayOfWeek);
    })
    .map((entry) => {
      const dayName = dayNames[entry.dayOfWeek] || "Unknown";
      let dateLabel = dayName;
      
      // Determine if it's today, tomorrow, or day after tomorrow
      // entry.dayOfWeek is 1-7 (Monday-Sunday), we compare with todayDayOfWeek, tomorrowDayOfWeek, etc.
      if (entry.dayOfWeek === todayDayOfWeek) {
        dateLabel = "Today";
      } else if (entry.dayOfWeek === tomorrowDayOfWeek) {
        dateLabel = "Tomorrow";
      } else {
        dateLabel = dayName; // Keep the day name for day after tomorrow
      }

      return {
        id: entry.id,
        title: `${entry.subject.name} - ${entry.gradeSection.grade.name} Section ${entry.gradeSection.section}`,
        type: "lecture" as const,
        time: `${formatTime(entry.startTime)} - ${formatTime(entry.endTime)}`,
        date: dateLabel,
        location: entry.room || "TBA",
        courseCode: entry.subject.code || entry.subject.name.substring(0, 3).toUpperCase(),
      courseColor: null,
        students: entry.gradeSection._count.studentEnrollments,
        gradeName: entry.gradeSection.grade.name,
        section: entry.gradeSection.section,
        dayOfWeek: entry.dayOfWeek,
        period: entry.period,
      };
    });

  // Sort by day of week and period, prioritizing today and tomorrow
  schedule.sort((a, b) => {
    // Today first
    if (a.date === "Today" && b.date !== "Today") return -1;
    if (b.date === "Today" && a.date !== "Today") return 1;
    // Tomorrow second
    if (a.date === "Tomorrow" && b.date !== "Tomorrow" && b.date !== "Today") return -1;
    if (b.date === "Tomorrow" && a.date !== "Tomorrow" && a.date !== "Today") return 1;
    // Then by day of week
    if (a.dayOfWeek !== b.dayOfWeek) return a.dayOfWeek - b.dayOfWeek;
    // Then by period
    return a.period - b.period;
  });

  return schedule;
}

