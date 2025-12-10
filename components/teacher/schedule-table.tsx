"use client";

import { useState, useMemo } from "react";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { ArrowUpDown, ArrowUp, ArrowDown, Clock, MapPin, BookOpen, Calendar } from "lucide-react";

type ScheduleEvent = {
  id: string;
  title: string;
  type: string;
  time: string;
  date: string;
  location: string;
  courseCode: string | null;
  courseColor: string | null;
  students: number | null;
  gradeName?: string;
  section?: string;
  dayOfWeek?: number;
  period?: number;
};

type SortField = "time" | "date" | "title" | "type" | "course" | "location";
type SortDirection = "asc" | "desc";

function ScheduleTableRow({ event }: { event: ScheduleEvent }) {
  const typeColors: Record<string, string> = {
    lecture: "bg-blue-50 text-blue-800 border-blue-200 dark:bg-blue-900/30 dark:text-blue-300 dark:border-blue-800/30",
    "office-hours": "bg-purple-50 text-purple-800 border-purple-200 dark:bg-purple-900/30 dark:text-purple-300 dark:border-purple-800/30",
    lab: "bg-green-50 text-green-800 border-green-200 dark:bg-green-900/30 dark:text-green-300 dark:border-green-800/30",
    meeting: "bg-orange-50 text-orange-800 border-orange-200 dark:bg-orange-900/30 dark:text-orange-300 dark:border-orange-800/30",
    quiz: "bg-yellow-50 text-yellow-800 border-yellow-200 dark:bg-yellow-900/30 dark:text-yellow-300 dark:border-yellow-800/30",
    assignment: "bg-red-50 text-red-800 border-red-200 dark:bg-red-900/30 dark:text-red-300 dark:border-red-800/30",
  };

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const isToday = event.date === "Today";

  const timeRange = typeof event.time === "string" ? event.time.trim() : "";

  return (
    <TableRow className="hover:bg-muted/30 transition-colors">
      <TableCell className={`text-xs px-3 py-2 font-medium ${isToday ? "text-blue-600 dark:text-blue-400" : "text-foreground"}`}>
        {timeRange}
      </TableCell>
      <TableCell className="text-xs text-muted-foreground px-3 py-2">
        {event.date}
      </TableCell>
      <TableCell className="text-xs font-medium px-3 py-2">
        <div className="min-w-0">
          <div className="truncate">{event.title}</div>
          {event.gradeName && event.section && (
            <div className="text-[10px] text-muted-foreground mt-0.5">
              {event.gradeName} {event.section}
            </div>
          )}
        </div>
      </TableCell>
      <TableCell className="text-xs text-muted-foreground px-3 py-2">
        <span className="truncate block">{event.location}</span>
      </TableCell>
    </TableRow>
  );
}

function ScheduleTableRowMobile({ event }: { event: ScheduleEvent }) {
  const typeColors: Record<string, string> = {
    lecture: "bg-blue-50 text-blue-800 border-blue-200 dark:bg-blue-900/30 dark:text-blue-300 dark:border-blue-800/30",
    "office-hours": "bg-purple-50 text-purple-800 border-purple-200 dark:bg-purple-900/30 dark:text-purple-300 dark:border-purple-800/30",
    lab: "bg-green-50 text-green-800 border-green-200 dark:bg-green-900/30 dark:text-green-300 dark:border-green-800/30",
    meeting: "bg-orange-50 text-orange-800 border-orange-200 dark:bg-orange-900/30 dark:text-orange-300 dark:border-orange-800/30",
    quiz: "bg-yellow-50 text-yellow-800 border-yellow-200 dark:bg-yellow-900/30 dark:text-yellow-300 dark:border-yellow-800/30",
    assignment: "bg-red-50 text-red-800 border-red-200 dark:bg-red-900/30 dark:text-red-300 dark:border-red-800/30",
  };

  const timeRange = typeof event.time === "string" ? event.time.trim() : "";

  return (
    <div className="p-3 border-b border-border last:border-0 bg-card hover:bg-muted/20 transition-colors">
      <div className="flex items-start justify-between gap-2 mb-2">
        <div className="flex-1 min-w-0">
          <h4 className="text-xs font-semibold mb-1">
            {event.title}
            {event.gradeName && event.section && (
              <span className="text-[10px] text-muted-foreground ml-1.5">
                ({event.gradeName} {event.section})
              </span>
            )}
          </h4>
        </div>
      </div>
      <div className="grid grid-cols-2 gap-2 text-[10px] text-muted-foreground mt-2">
        <div>
          <span className="font-medium">{timeRange}</span>
        </div>
        <div>
          <span className="font-medium">{event.date}</span>
        </div>
        <div className="col-span-2">
          <span className="font-medium">{event.location}</span>
        </div>
      </div>
    </div>
  );
}

export function ScheduleTable({ events }: { events: ScheduleEvent[] }) {
  const [sortField, setSortField] = useState<SortField | null>(null);
  const [sortDirection, setSortDirection] = useState<SortDirection>("asc");

  const handleSort = (field: SortField) => {
    if (sortField === field) {
      setSortDirection(sortDirection === "asc" ? "desc" : "asc");
    } else {
      setSortField(field);
      setSortDirection("asc");
    }
  };

  // Helper function to convert time string to minutes since midnight for comparison
  const timeToMinutes = (timeStr: string): number => {
    if (!timeStr) return 0;
    
    // Extract start time if it's a range
    const time = timeStr.includes(" - ") 
      ? timeStr.split(" - ")[0].trim() 
      : timeStr.trim();
    
    // Parse time string (e.g., "9:00 AM" or "2:00 PM")
    const match = time.match(/(\d+):(\d+)\s*(AM|PM)/i);
    if (!match) return 0;
    
    let hours = parseInt(match[1], 10);
    const minutes = parseInt(match[2], 10);
    const isPM = match[3].toUpperCase() === "PM";
    
    // Convert to 24-hour format
    if (isPM && hours !== 12) hours += 12;
    if (!isPM && hours === 12) hours = 0;
    
    return hours * 60 + minutes;
  };

  const sortedEvents = useMemo(() => {
    if (!sortField) return events;

    return [...events].sort((a, b) => {
      let aValue: any;
      let bValue: any;
      let aSecondary: any = null;
      let bSecondary: any = null;

      switch (sortField) {
        case "time":
          const aTime = typeof a.time === "string" && a.time.includes(" - ")
            ? a.time.split(" - ")[0].trim()
            : (typeof a.time === "string" ? a.time.trim() : "");
          const bTime = typeof b.time === "string" && b.time.includes(" - ")
            ? b.time.split(" - ")[0].trim()
            : (typeof b.time === "string" ? b.time.trim() : "");
          aValue = timeToMinutes(aTime);
          bValue = timeToMinutes(bTime);
          break;
        case "date":
          const dateOrder: Record<string, number> = {
            "Today": 0,
            "Tomorrow": 1,
            "Sunday": 2,
            "Monday": 3,
            "Tuesday": 4,
            "Wednesday": 5,
            "Thursday": 6,
            "Friday": 7,
            "Saturday": 8,
          };
          aValue = dateOrder[a.date] ?? 9;
          bValue = dateOrder[b.date] ?? 9;
          aSecondary = timeToMinutes(a.time);
          bSecondary = timeToMinutes(b.time);
          break;
        case "title":
          aValue = a.title.toLowerCase();
          bValue = b.title.toLowerCase();
          break;
        case "type":
          aValue = a.type.toLowerCase();
          bValue = b.type.toLowerCase();
          break;
        case "course":
          aValue = (a.courseCode || "").toLowerCase();
          bValue = (b.courseCode || "").toLowerCase();
          break;
        case "location":
          aValue = a.location.toLowerCase();
          bValue = b.location.toLowerCase();
          break;
        default:
          return 0;
      }

      if (aValue < bValue) return sortDirection === "asc" ? -1 : 1;
      if (aValue > bValue) return sortDirection === "asc" ? 1 : -1;
      
      if (aSecondary !== null && bSecondary !== null) {
        if (aSecondary < bSecondary) return sortDirection === "asc" ? -1 : 1;
        if (aSecondary > bSecondary) return sortDirection === "asc" ? 1 : -1;
      }
      
      return 0;
    });
  }, [events, sortField, sortDirection]);

  const getSortIcon = (field: SortField) => {
    if (sortField !== field) {
      return <ArrowUpDown className="h-2.5 w-2.5 ml-0.5 text-muted-foreground opacity-50" />;
    }
    if (sortDirection === "asc") {
      return <ArrowUp className="h-2.5 w-2.5 ml-0.5" />;
    }
    return <ArrowDown className="h-2.5 w-2.5 ml-0.5" />;
  };

  if (events.length === 0) {
    return (
      <div className="p-8 text-center">
        <Calendar className="h-8 w-8 mx-auto mb-2 text-muted-foreground opacity-50" />
        <p className="text-xs text-muted-foreground">No upcoming events scheduled</p>
      </div>
    );
  }

  return (
    <>
      {/* Desktop Table */}
      <div className="hidden md:block rounded-sm border overflow-hidden shadow-none text-xs">
        <Table>
          <TableHeader>
            <TableRow className="bg-muted/30 border-b border-border hover:bg-muted/30">
              <TableHead
                className="text-[10px] font-medium text-muted-foreground uppercase tracking-wide px-3 py-2 w-[140px] cursor-pointer hover:bg-muted/50 transition-colors"
                onClick={() => handleSort("time")}
              >
                <div className="flex items-center gap-1">
                  <span>Time</span>
                  {getSortIcon("time")}
                </div>
              </TableHead>
              <TableHead
                className="text-[10px] font-medium text-muted-foreground uppercase tracking-wide px-3 py-2 w-[90px] cursor-pointer hover:bg-muted/50 transition-colors"
                onClick={() => handleSort("date")}
              >
                <div className="flex items-center gap-1">
                  <span>Date</span>
                  {getSortIcon("date")}
                </div>
              </TableHead>
              <TableHead
                className="text-[10px] font-medium text-muted-foreground uppercase tracking-wide px-3 py-2 cursor-pointer hover:bg-muted/50 transition-colors"
                onClick={() => handleSort("title")}
              >
                <div className="flex items-center gap-1">
                  <span>Subject</span>
                  {getSortIcon("title")}
                </div>
              </TableHead>
              <TableHead
                className="text-[10px] font-medium text-muted-foreground uppercase tracking-wide px-3 py-2 w-[100px] cursor-pointer hover:bg-muted/50 transition-colors"
                onClick={() => handleSort("location")}
              >
                <div className="flex items-center gap-1">
                  <span>Location</span>
                  {getSortIcon("location")}
                </div>
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {sortedEvents.map((event) => (
              <ScheduleTableRow key={event.id} event={event} />
            ))}
          </TableBody>
        </Table>
      </div>
      {/* Mobile View */}
      <div className="md:hidden space-y-2">
        {sortedEvents.map((event) => (
          <ScheduleTableRowMobile key={event.id} event={event} />
        ))}
      </div>
    </>
  );
}

