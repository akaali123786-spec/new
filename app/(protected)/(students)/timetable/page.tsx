"use client";

import { useState } from "react";
import { setHours, setMinutes, startOfWeek, addDays, format, isSameDay, getDay } from "date-fns";
import { EventCalendar } from "@/components/event-calendar/event-calendar";
import type { CalendarEvent } from "@/components/event-calendar";
import { Button } from "@/components/ui/button";
import { Download } from "lucide-react";
import jsPDF from "jspdf";

// Convert weekly timetable to calendar events
function generateTimetableEvents(): CalendarEvent[] {
  const events: CalendarEvent[] = [];
  const today = new Date();
  const weekStart = startOfWeek(today, { weekStartsOn: 1 }); // Monday
  
  // Subject color mapping
  const subjectColors: Record<string, CalendarEvent["color"]> = {
    'Chemistry': 'sky',
    'Mathematics': 'violet',
    'Science Lab': 'emerald',
    'Geography': 'amber',
    'English Literature': 'rose',
    'Physics': 'sky',
    'History': 'orange',
    'Physical Education': 'rose',
    'Biology': 'emerald',
    'Computer Science': 'sky',
    'Art': 'rose',
    'Music': 'violet',
  };

  // Weekly timetable data
  const weeklyTimetable = [
  {
    day: 'Monday',
      dayOffset: 0,
      classes: [
        { time: '8:00 AM - 9:00 AM', subject: 'Chemistry', room: 'Lab 302', teacher: 'Dr. Martinez' },
        { time: '9:00 AM - 10:30 AM', subject: 'Mathematics', room: 'Room 201', teacher: 'Prof. Johnson' },
        { time: '10:30 AM - 12:00 PM', subject: 'Science Lab', room: 'Lab 305', teacher: 'Dr. Smith' },
        { time: '1:00 PM - 2:00 PM', subject: 'Geography', room: 'Room 303', teacher: 'Ms. Anderson' },
        { time: '2:00 PM - 3:00 PM', subject: 'English Literature', room: 'Room 102', teacher: 'Ms. Williams' },
      ],
  },
  {
    day: 'Tuesday',
      dayOffset: 1,
      classes: [
        { time: '8:00 AM - 9:30 AM', subject: 'Physics', room: 'Lab 301', teacher: 'Dr. Brown' },
        { time: '9:30 AM - 11:00 AM', subject: 'Mathematics', room: 'Room 201', teacher: 'Prof. Johnson' },
        { time: '11:00 AM - 12:30 PM', subject: 'History', room: 'Room 205', teacher: 'Mr. Davis' },
        { time: '1:30 PM - 3:00 PM', subject: 'Physical Education', room: 'Gymnasium', teacher: 'Coach Wilson' },
      ],
  },
  {
    day: 'Wednesday',
      dayOffset: 2,
      classes: [
        { time: '8:00 AM - 9:00 AM', subject: 'Chemistry', room: 'Lab 302', teacher: 'Dr. Martinez' },
        { time: '9:00 AM - 10:30 AM', subject: 'Biology', room: 'Lab 304', teacher: 'Dr. Taylor' },
        { time: '10:30 AM - 12:00 PM', subject: 'Computer Science', room: 'Computer Lab', teacher: 'Mr. Lee' },
        { time: '1:00 PM - 2:30 PM', subject: 'English Literature', room: 'Room 102', teacher: 'Ms. Williams' },
        { time: '2:30 PM - 4:00 PM', subject: 'Art', room: 'Art Studio', teacher: 'Ms. Garcia' },
      ],
  },
  {
    day: 'Thursday',
      dayOffset: 3,
      classes: [
        { time: '8:00 AM - 9:30 AM', subject: 'Mathematics', room: 'Room 201', teacher: 'Prof. Johnson' },
        { time: '9:30 AM - 11:00 AM', subject: 'Physics', room: 'Lab 301', teacher: 'Dr. Brown' },
        { time: '11:00 AM - 12:30 PM', subject: 'Geography', room: 'Room 303', teacher: 'Ms. Anderson' },
        { time: '1:30 PM - 3:00 PM', subject: 'Music', room: 'Music Room', teacher: 'Mr. Thompson' },
      ],
  },
  {
    day: 'Friday',
      dayOffset: 4,
      classes: [
        { time: '8:00 AM - 9:00 AM', subject: 'Chemistry', room: 'Lab 302', teacher: 'Dr. Martinez' },
        { time: '9:00 AM - 10:30 AM', subject: 'Biology', room: 'Lab 304', teacher: 'Dr. Taylor' },
        { time: '10:30 AM - 12:00 PM', subject: 'History', room: 'Room 205', teacher: 'Mr. Davis' },
        { time: '1:00 PM - 2:00 PM', subject: 'Physical Education', room: 'Gymnasium', teacher: 'Coach Wilson' },
        { time: '2:00 PM - 3:00 PM', subject: 'Computer Science', room: 'Computer Lab', teacher: 'Mr. Lee' },
      ],
    },
  ];

  // Generate events for the next 4 weeks (recurring weekly)
  for (let week = 0; week < 4; week++) {
    weeklyTimetable.forEach((dayData) => {
      const classDate = addDays(weekStart, dayData.dayOffset + (week * 7));
      
      dayData.classes.forEach((cls, index) => {
        const [startTime, endTime] = cls.time.split(' - ');
        
        // Parse start time
        const [startHourStr, startPeriod] = startTime.split(' ');
        const [startHour, startMin] = startHourStr.split(':').map(Number);
        let startHour24 = startHour;
        if (startPeriod === 'PM' && startHour !== 12) startHour24 += 12;
        if (startPeriod === 'AM' && startHour === 12) startHour24 = 0;
        
        // Parse end time
        const [endHourStr, endPeriod] = endTime.split(' ');
        const [endHour, endMin] = endHourStr.split(':').map(Number);
        let endHour24 = endHour;
        if (endPeriod === 'PM' && endHour !== 12) endHour24 += 12;
        if (endPeriod === 'AM' && endHour === 12) endHour24 = 0;
        
        const start = setMinutes(setHours(classDate, startHour24), startMin || 0);
        const end = setMinutes(setHours(classDate, endHour24), endMin || 0);
        
        events.push({
          id: `${dayData.day}-${index}-week-${week}`,
          title: cls.subject,
          description: `${cls.room} • ${cls.teacher}`,
          start,
          end,
          allDay: false,
          color: subjectColors[cls.subject] || 'sky',
          location: cls.room,
        });
      });
    });
  }
  
  return events;
}

export default function TimetablePage() {
  const [events, setEvents] = useState<CalendarEvent[]>(generateTimetableEvents());

  const handleEventAdd = (event: CalendarEvent) => {
    setEvents([...events, event]);
  };

  const handleEventUpdate = (updatedEvent: CalendarEvent) => {
    setEvents(
      events.map((event) =>
        event.id === updatedEvent.id ? updatedEvent : event
      )
    );
  };

  const handleEventDelete = (eventId: string) => {
    setEvents(events.filter((event) => event.id !== eventId));
  };

  // PDF Export function
  const exportToPDF = () => {
    const doc = new jsPDF('landscape', 'mm', 'a4');
    const pageWidth = doc.internal.pageSize.width;
    const pageHeight = doc.internal.pageSize.height;
    const margin = 15;
    const contentWidth = pageWidth - (margin * 2);
    
    // Title
    doc.setFontSize(28);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(15, 23, 42);
    doc.text('Weekly Timetable', pageWidth / 2, 20, { align: 'center' });
    
    // Date
    doc.setFontSize(10);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(100, 116, 139);
    const currentDate = format(new Date(), 'EEEE, MMMM d, yyyy');
    doc.text(`Generated on: ${currentDate}`, pageWidth / 2, 27, { align: 'center' });
    
    // Calculate column widths
    const timeColWidth = 28;
    const dayColWidth = (contentWidth - timeColWidth) / 5;
    const startY = 32;
    const headerHeight = 16;
    const rowHeight = 16;
    
    // Days of the week
    const days = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'];
    const shortDays = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'];
    
    // Create time slots (every 30 minutes from 8 AM to 4 PM)
    const timeSlots: Array<{ hour: number; minute: number; label: string; y: number }> = [];
    let slotY = startY + headerHeight;
    for (let hour = 8; hour <= 16; hour++) {
      for (let minute = 0; minute < 60; minute += 30) {
        if (hour === 16 && minute > 0) break;
        const hour12 = hour > 12 ? hour - 12 : hour === 0 ? 12 : hour;
        const period = hour >= 12 ? 'PM' : 'AM';
        const label = `${hour12}:${minute.toString().padStart(2, '0')} ${period}`;
        timeSlots.push({ hour, minute, label, y: slotY });
        slotY += rowHeight;
      }
    }
    
    // Draw header row
    doc.setFillColor(241, 245, 249);
    doc.roundedRect(margin, startY, contentWidth, headerHeight, 3, 3, 'F');
    
    // Time header
    doc.setFontSize(11);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(71, 85, 105);
    doc.text('Time', margin + timeColWidth / 2, startY + 11, { align: 'center' });
    
    // Day headers
    days.forEach((day, index) => {
      const x = margin + timeColWidth + (index * dayColWidth);
      
      doc.setFontSize(12);
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(15, 23, 42);
      doc.text(shortDays[index], x + dayColWidth / 2, startY + 8, { align: 'center' });
      
      doc.setFontSize(9);
      doc.setFont('helvetica', 'normal');
      doc.setTextColor(100, 116, 139);
      doc.text(day, x + dayColWidth / 2, startY + 13, { align: 'center' });
    });
    
    // Draw header borders
    doc.setDrawColor(203, 213, 225);
    doc.setLineWidth(0.5);
    doc.line(margin + timeColWidth, startY, margin + timeColWidth, startY + headerHeight);
    days.forEach((_, index) => {
      const x = margin + timeColWidth + ((index + 1) * dayColWidth);
      doc.line(x, startY, x, startY + headerHeight);
    });
    doc.line(margin, startY + headerHeight, margin + contentWidth, startY + headerHeight);
    
    // Get subject colors
    const getSubjectColor = (subject: string): { bg: number[], border: number[], text: number[] } => {
      const colorMap: Record<string, { bg: number[], border: number[], text: number[] }> = {
        'Chemistry': { bg: [239, 246, 255], border: [147, 197, 253], text: [30, 64, 175] },
        'Mathematics': { bg: [250, 245, 255], border: [196, 181, 253], text: [88, 28, 135] },
        'Science Lab': { bg: [240, 253, 244], border: [134, 239, 172], text: [20, 83, 45] },
        'Geography': { bg: [255, 251, 235], border: [253, 224, 71], text: [146, 64, 14] },
        'English Literature': { bg: [253, 244, 255], border: [251, 207, 232], text: [157, 23, 77] },
        'Physics': { bg: [238, 242, 255], border: [165, 180, 252], text: [55, 48, 163] },
        'History': { bg: [255, 247, 237], border: [253, 186, 116], text: [154, 52, 18] },
        'Physical Education': { bg: [254, 242, 242], border: [252, 165, 165], text: [153, 27, 27] },
        'Biology': { bg: [236, 253, 245], border: [110, 231, 183], text: [6, 78, 59] },
        'Computer Science': { bg: [236, 254, 255], border: [103, 232, 249], text: [14, 116, 144] },
        'Art': { bg: [255, 241, 242], border: [251, 113, 133], text: [159, 18, 57] },
        'Music': { bg: [245, 243, 255], border: [196, 181, 253], text: [91, 33, 182] },
      };
      return colorMap[subject] || { bg: [249, 250, 251], border: [209, 213, 219], text: [55, 65, 81] };
    };
    
    // Get current week start (Monday)
    const today = new Date();
    const weekStart = startOfWeek(today, { weekStartsOn: 1 });
    
    // First, draw the grid structure
    timeSlots.forEach((slot) => {
      const currentY = slot.y;
      
      // Time column background
      doc.setFillColor(248, 250, 252);
      doc.roundedRect(margin, currentY, timeColWidth, rowHeight, 1, 1, 'F');
      
      // Time label
      doc.setFontSize(9);
      doc.setFont('helvetica', 'medium');
      doc.setTextColor(71, 85, 105);
      doc.text(slot.label, margin + timeColWidth / 2, currentY + 10, { align: 'center' });
      
      // Draw vertical line after time column
      doc.setDrawColor(226, 232, 240);
      doc.setLineWidth(0.3);
      doc.line(margin + timeColWidth, currentY, margin + timeColWidth, currentY + rowHeight);
      
      // Draw vertical lines between days
      days.forEach((_, dayIndex) => {
        const x = margin + timeColWidth + ((dayIndex + 1) * dayColWidth);
        doc.setDrawColor(226, 232, 240);
        doc.setLineWidth(0.3);
        doc.line(x, currentY, x, currentY + rowHeight);
      });
      
      // Draw horizontal line
      doc.setDrawColor(226, 232, 240);
      doc.setLineWidth(0.3);
      doc.line(margin, currentY + rowHeight, margin + contentWidth, currentY + rowHeight);
    });
    
    // Now draw event cards on top of the grid
    const drawnEvents = new Set<string>();
    const weekEnd = addDays(weekStart, 6);
    
    // Filter events to current week only
    const currentWeekEvents = events.filter(event => {
      const eventStart = new Date(event.start);
      return eventStart >= weekStart && eventStart < weekEnd;
    });
    
    currentWeekEvents.forEach(event => {
      if (drawnEvents.has(event.id)) return;
      
      const eventStart = new Date(event.start);
      const eventEnd = new Date(event.end);
      const eventDay = getDay(eventStart);
      const eventStartMinutes = eventStart.getHours() * 60 + eventStart.getMinutes();
      const eventEndMinutes = eventEnd.getHours() * 60 + eventEnd.getMinutes();
      const eventDuration = eventEndMinutes - eventStartMinutes;
      
      // Find which day this event is on (0-4 for Mon-Fri)
      const dayIndex = (eventDay === 0 ? 7 : eventDay) - 1;
      if (dayIndex < 0 || dayIndex > 4) return;
      
      // Find the starting time slot
      const startSlot = timeSlots.find(slot => {
        const slotStartMinutes = slot.hour * 60 + slot.minute;
        const slotEndMinutes = slotStartMinutes + 30;
        return eventStartMinutes >= slotStartMinutes && eventStartMinutes < slotEndMinutes;
      });
      
      if (!startSlot) return;
      
      // Calculate how many rows this event spans
      const rowsToSpan = Math.max(1, Math.ceil(eventDuration / 30));
      const cardHeight = rowHeight * rowsToSpan - 2;
      const cardY = startSlot.y + 1;
      const x = margin + timeColWidth + (dayIndex * dayColWidth);
      
      const colors = getSubjectColor(event.title);
      
      // Draw card background (with white border to cover grid lines)
      doc.setFillColor(255, 255, 255);
      doc.roundedRect(x + 1, cardY - 0.5, dayColWidth - 2, cardHeight + 1, 2, 2, 'F');
      
      // Draw card
      doc.setFillColor(colors.bg[0], colors.bg[1], colors.bg[2]);
      doc.setDrawColor(colors.border[0], colors.border[1], colors.border[2]);
      doc.setLineWidth(0.6);
      doc.roundedRect(x + 2, cardY, dayColWidth - 4, cardHeight, 2, 2, 'FD');
      
      // Subject name
      doc.setTextColor(colors.text[0], colors.text[1], colors.text[2]);
      doc.setFontSize(10);
      doc.setFont('helvetica', 'bold');
      const textY = cardY + cardHeight / 2 - 3;
      doc.text(event.title, x + dayColWidth / 2, textY, { 
        align: 'center',
        maxWidth: dayColWidth - 8,
      });
      
      // Room and teacher
      if (event.description && cardHeight > 12) {
        doc.setFontSize(8);
        doc.setFont('helvetica', 'normal');
        doc.setTextColor(
          Math.max(0, colors.text[0] - 20), 
          Math.max(0, colors.text[1] - 20), 
          Math.max(0, colors.text[2] - 20)
        );
        const roomTeacherY = textY + 5;
        doc.text(event.description, x + dayColWidth / 2, roomTeacherY, { 
          align: 'center',
          maxWidth: dayColWidth - 8,
        });
      }
      
      drawnEvents.add(event.id);
    });
    
    // Draw outer border
    doc.setDrawColor(203, 213, 225);
    doc.setLineWidth(0.8);
    doc.roundedRect(margin, startY, contentWidth, timeSlots.length * rowHeight + headerHeight, 4, 4, 'S');
    
    // Reset text color
    doc.setTextColor(0, 0, 0);
    
    // Save the PDF
    const fileName = `Weekly_Timetable_${format(new Date(), 'yyyy-MM-dd')}.pdf`;
    doc.save(fileName);
  };

                                  return (
    <div className="p-4 md:p-6 space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Timetable</h1>
        <Button
          onClick={exportToPDF}
          variant="outline"
          size="sm"
          className="gap-2"
        >
          <Download className="h-4 w-4" />
          Export PDF
        </Button>
      </div>
      <EventCalendar
        events={events}
        onEventAdd={handleEventAdd}
        onEventUpdate={handleEventUpdate}
        onEventDelete={handleEventDelete}
        initialView="week"
      />
    </div>
  );
}
