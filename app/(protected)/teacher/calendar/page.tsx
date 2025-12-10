import { Suspense } from "react";
import { getTeacherCalendarEvents } from "@/features/teacher/queries/get-teacher-calendar-events";
import { TeacherScheduleCalendar } from "@/components/teacher/teacher-schedule-calendar";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";

async function CalendarContent() {
  const calendarEvents = await getTeacherCalendarEvents();

  return (
    <div className="flex flex-col gap-6 max-w-[68rem] mx-auto">
      <Breadcrumb className="mb-4">
        <BreadcrumbList>
          <BreadcrumbItem>
            <BreadcrumbLink href="/teacher/dashboard">Dashboard</BreadcrumbLink>
          </BreadcrumbItem>
          <BreadcrumbSeparator />
          <BreadcrumbItem>
            <BreadcrumbPage>Calendar</BreadcrumbPage>
          </BreadcrumbItem>
        </BreadcrumbList>
      </Breadcrumb>
      
      <Card className="bg-background shadow-none border-none">
        <CardHeader>
          <CardTitle style={{ fontFamily: "var(--font-9)" }}>Weekly Schedule</CardTitle>
          <CardDescription style={{ fontFamily: "var(--font-3)" }}>
            Your classes and timetable for the next 4 weeks
          </CardDescription>
        </CardHeader>
        <CardContent className="p-4 md:p-6">
          <TeacherScheduleCalendar events={calendarEvents} />
        </CardContent>
      </Card>
    </div>
  );
}

export default function CalendarPage() {
  return (
    <Suspense
      fallback={
        <div className="flex items-center justify-center min-h-screen">
          <div className="text-muted-foreground">Loading calendar...</div>
        </div>
      }
    >
      <CalendarContent />
    </Suspense>
  );
}

