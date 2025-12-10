"use client";

import { useState } from "react";
import { EventCalendar } from "@/components/event-calendar/event-calendar";
import type { CalendarEvent } from "@/components/event-calendar";

interface TeacherScheduleCalendarProps {
  events: CalendarEvent[];
}

export function TeacherScheduleCalendar({ events }: TeacherScheduleCalendarProps) {
  const [calendarEvents] = useState<CalendarEvent[]>(events);

  // Note: Teachers can view but not modify their timetable events
  // These are set by the admin, so we don't provide handlers
  // The calendar will work in read-only mode

  return (
    <div className="w-full min-h-[600px]">
      <EventCalendar
        events={calendarEvents}
        initialView="week"
      />
    </div>
  );
}

