"use client";

import { useState } from "react";
import { format } from "date-fns";
import { ChevronLeft, ChevronRight, Clock, Calendar as CalendarIcon, MapPin, Users, CheckCircle2, X } from "lucide-react";
import { Calendar } from "@/components/ui/calendar";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/Badge";
import { toastSuccess } from "@/lib/toast-helpers";
import { cn } from "@/lib/utils";

interface TimeSlot {
  time: string;
  available: boolean;
}

interface ConfirmedBooking {
  id: string;
  resourceId: string;
  resourceName: string;
  resourceType: string;
  location: string;
  date: Date;
  time: string;
  confirmedAt: Date;
}

interface DaySchedule {
  date: string;
  dayName: string;
  dayNumber: number;
  slots: TimeSlot[];
  hasAvailability: boolean;
}

interface Resource {
  id: string;
  name: string;
  type: string;
  location: string;
  capacity?: number;
  amenities?: string[];
  imageUrl: string;
  schedule?: DaySchedule[]; // Resource-specific schedule
}

type Category = "Library" | "Sports" | "Classroom";

interface ResourceBookingProps {
  resources?: Record<Category, Resource[]>;
  weekSchedule?: DaySchedule[];
  onTimeSlotSelect?: (resourceId: string, day: string, time: string) => void;
  onWeekChange?: (direction: "prev" | "next") => void;
  enableAnimations?: boolean;
  className?: string;
}

// Helper function to generate time slots for a day
const generateTimeSlots = (startHour: number, endHour: number, unavailableTimes: string[] = []): TimeSlot[] => {
  const slots: TimeSlot[] = [];
  for (let hour = startHour; hour <= endHour; hour++) {
    for (const minute of [0, 30]) {
      if (hour === endHour && minute === 30) break; // Don't go past end hour
      const timeStr = `${hour.toString().padStart(2, '0')}:${minute.toString().padStart(2, '0')}`;
      // Store time in 24-hour format (e.g., "08:00", "20:00")
      const time = timeStr;
      const available = !unavailableTimes.includes(timeStr);
      slots.push({ time, available });
    }
  }
  return slots;
};

const defaultResources: Record<Category, Resource[]> = {
  Library: [
    {
      id: "lib1",
      name: "Study Room A",
      type: "Study Room",
      location: "Main Library - 2nd Floor",
      capacity: 4,
      amenities: ["Whiteboard", "Projector", "WiFi"],
      imageUrl: "https://images.unsplash.com/photo-1481627834876-b7833e8f5570",
      schedule: [
        { date: "Aug 17", dayName: "Today", dayNumber: 17, hasAvailability: true, slots: generateTimeSlots(9, 17, ['12:00', '13:00']) },
        { date: "Aug 18", dayName: "Tue", dayNumber: 18, hasAvailability: true, slots: generateTimeSlots(9, 17, ['11:00']) },
        { date: "Aug 19", dayName: "Wed", dayNumber: 19, hasAvailability: true, slots: generateTimeSlots(10, 16, ['13:30']) },
        { date: "Aug 20", dayName: "Thu", dayNumber: 20, hasAvailability: true, slots: generateTimeSlots(9, 17, ['12:00']) },
        { date: "Aug 21", dayName: "Fri", dayNumber: 21, hasAvailability: true, slots: generateTimeSlots(9, 15, ['11:30']) },
        { date: "Aug 22", dayName: "Sat", dayNumber: 22, hasAvailability: true, slots: generateTimeSlots(10, 14, []) }
      ]
    },
    {
      id: "lib2",
      name: "Study Room B",
      type: "Study Room",
      location: "Main Library - 2nd Floor",
      capacity: 6,
      amenities: ["Whiteboard", "WiFi"],
      imageUrl: "https://images.unsplash.com/photo-1481627834876-b7833e8f5570",
      schedule: [
        { date: "Aug 17", dayName: "Today", dayNumber: 17, hasAvailability: true, slots: generateTimeSlots(10, 18, ['14:00']) },
        { date: "Aug 18", dayName: "Tue", dayNumber: 18, hasAvailability: true, slots: generateTimeSlots(9, 17, ['12:30', '15:00']) },
        { date: "Aug 19", dayName: "Wed", dayNumber: 19, hasAvailability: true, slots: generateTimeSlots(9, 17, ['11:00', '13:00']) },
        { date: "Aug 20", dayName: "Thu", dayNumber: 20, hasAvailability: true, slots: generateTimeSlots(10, 16, ['12:00']) },
        { date: "Aug 21", dayName: "Fri", dayNumber: 21, hasAvailability: true, slots: generateTimeSlots(9, 15, []) },
        { date: "Aug 22", dayName: "Sat", dayNumber: 22, hasAvailability: true, slots: generateTimeSlots(10, 14, ['12:30']) }
      ]
    },
    {
      id: "lib3",
      name: "Quiet Reading Area",
      type: "Reading Space",
      location: "Main Library - 1st Floor",
      capacity: 20,
      amenities: ["WiFi", "Charging Stations"],
      imageUrl: "https://images.unsplash.com/photo-1481627834876-b7833e8f5570",
      schedule: [
        { date: "Aug 17", dayName: "Today", dayNumber: 17, hasAvailability: true, slots: generateTimeSlots(8, 20, []) },
        { date: "Aug 18", dayName: "Tue", dayNumber: 18, hasAvailability: true, slots: generateTimeSlots(8, 20, ['12:00']) },
        { date: "Aug 19", dayName: "Wed", dayNumber: 19, hasAvailability: true, slots: generateTimeSlots(8, 20, []) },
        { date: "Aug 20", dayName: "Thu", dayNumber: 20, hasAvailability: true, slots: generateTimeSlots(8, 20, ['13:00']) },
        { date: "Aug 21", dayName: "Fri", dayNumber: 21, hasAvailability: true, slots: generateTimeSlots(8, 18, []) },
        { date: "Aug 22", dayName: "Sat", dayNumber: 22, hasAvailability: true, slots: generateTimeSlots(9, 17, []) }
      ]
    }
  ],
  Sports: [
    {
      id: "sport1",
      name: "Basketball Court",
      type: "Indoor Court",
      location: "Sports Complex - Ground Floor",
      capacity: 20,
      amenities: ["Basketball Hoops", "Scoreboard"],
      imageUrl: "https://images.unsplash.com/photo-1519766304817-4f37bda374a4",
      schedule: [
        { date: "Aug 17", dayName: "Today", dayNumber: 17, hasAvailability: true, slots: generateTimeSlots(14, 20, ['16:00', '18:00']) },
        { date: "Aug 18", dayName: "Tue", dayNumber: 18, hasAvailability: true, slots: generateTimeSlots(14, 20, ['15:00', '17:00']) },
        { date: "Aug 19", dayName: "Wed", dayNumber: 19, hasAvailability: true, slots: generateTimeSlots(14, 20, ['16:30']) },
        { date: "Aug 20", dayName: "Thu", dayNumber: 20, hasAvailability: true, slots: generateTimeSlots(14, 20, ['15:30', '17:30']) },
        { date: "Aug 21", dayName: "Fri", dayNumber: 21, hasAvailability: true, slots: generateTimeSlots(14, 20, ['16:00']) },
        { date: "Aug 22", dayName: "Sat", dayNumber: 22, hasAvailability: true, slots: generateTimeSlots(9, 18, ['12:00', '15:00']) }
      ]
    },
    {
      id: "sport2",
      name: "Tennis Court",
      type: "Outdoor Court",
      location: "Sports Complex - Outdoor",
      capacity: 4,
      amenities: ["Nets", "Lighting"],
      imageUrl: "https://images.unsplash.com/photo-1622163642992-8582f5f44635",
      schedule: [
        { date: "Aug 17", dayName: "Today", dayNumber: 17, hasAvailability: true, slots: generateTimeSlots(8, 19, ['12:00', '15:00']) },
        { date: "Aug 18", dayName: "Tue", dayNumber: 18, hasAvailability: true, slots: generateTimeSlots(8, 19, ['11:00', '14:00']) },
        { date: "Aug 19", dayName: "Wed", dayNumber: 19, hasAvailability: true, slots: generateTimeSlots(8, 19, ['13:00', '16:00']) },
        { date: "Aug 20", dayName: "Thu", dayNumber: 20, hasAvailability: true, slots: generateTimeSlots(8, 19, ['12:30', '15:30']) },
        { date: "Aug 21", dayName: "Fri", dayNumber: 21, hasAvailability: true, slots: generateTimeSlots(8, 19, ['11:30', '14:30']) },
        { date: "Aug 22", dayName: "Sat", dayNumber: 22, hasAvailability: true, slots: generateTimeSlots(7, 20, ['10:00', '13:00', '16:00']) }
      ]
    },
    {
      id: "sport3",
      name: "Gymnasium",
      type: "Multi-purpose Hall",
      location: "Sports Complex - 1st Floor",
      capacity: 50,
      amenities: ["Equipment", "Sound System"],
      imageUrl: "https://images.unsplash.com/photo-1534438327276-14e5300c3a48",
      schedule: [
        { date: "Aug 17", dayName: "Today", dayNumber: 17, hasAvailability: true, slots: generateTimeSlots(16, 21, ['18:00']) },
        { date: "Aug 18", dayName: "Tue", dayNumber: 18, hasAvailability: true, slots: generateTimeSlots(16, 21, ['17:00', '19:00']) },
        { date: "Aug 19", dayName: "Wed", dayNumber: 19, hasAvailability: true, slots: generateTimeSlots(16, 21, ['18:30']) },
        { date: "Aug 20", dayName: "Thu", dayNumber: 20, hasAvailability: true, slots: generateTimeSlots(16, 21, ['17:30', '19:30']) },
        { date: "Aug 21", dayName: "Fri", dayNumber: 21, hasAvailability: true, slots: generateTimeSlots(16, 21, ['18:00']) },
        { date: "Aug 22", dayName: "Sat", dayNumber: 22, hasAvailability: true, slots: generateTimeSlots(10, 18, ['12:00', '15:00']) }
      ]
    }
  ],
  Classroom: [
    {
      id: "class1",
      name: "Science Laboratory",
      type: "Laboratory",
      location: "Building A - Room 201",
      capacity: 30,
      amenities: ["Lab Equipment", "Projector", "Whiteboard"],
      imageUrl: "https://images.unsplash.com/photo-1581092160562-40aa08e78837",
      schedule: [
        { date: "Aug 17", dayName: "Today", dayNumber: 17, hasAvailability: true, slots: generateTimeSlots(9, 15, ['10:00', '12:00', '13:00']) },
        { date: "Aug 18", dayName: "Tue", dayNumber: 18, hasAvailability: true, slots: generateTimeSlots(9, 15, ['11:00', '13:30']) },
        { date: "Aug 19", dayName: "Wed", dayNumber: 19, hasAvailability: true, slots: generateTimeSlots(9, 15, ['10:30', '12:30']) },
        { date: "Aug 20", dayName: "Thu", dayNumber: 20, hasAvailability: true, slots: generateTimeSlots(9, 15, ['11:30', '14:00']) },
        { date: "Aug 21", dayName: "Fri", dayNumber: 21, hasAvailability: true, slots: generateTimeSlots(9, 15, ['10:00', '12:00']) },
        { date: "Aug 22", dayName: "Sat", dayNumber: 22, hasAvailability: false, slots: [] }
      ]
    },
    {
      id: "class2",
      name: "Computer Lab",
      type: "Computer Lab",
      location: "Building B - Room 305",
      capacity: 25,
      amenities: ["Computers", "Projector", "WiFi"],
      imageUrl: "https://images.unsplash.com/photo-1522071820081-009f0129c71c",
      schedule: [
        { date: "Aug 17", dayName: "Today", dayNumber: 17, hasAvailability: true, slots: generateTimeSlots(9, 17, ['11:00', '14:00', '16:00']) },
        { date: "Aug 18", dayName: "Tue", dayNumber: 18, hasAvailability: true, slots: generateTimeSlots(9, 17, ['10:00', '13:00', '15:00']) },
        { date: "Aug 19", dayName: "Wed", dayNumber: 19, hasAvailability: true, slots: generateTimeSlots(9, 17, ['11:30', '14:30']) },
        { date: "Aug 20", dayName: "Thu", dayNumber: 20, hasAvailability: true, slots: generateTimeSlots(9, 17, ['10:30', '13:30', '16:30']) },
        { date: "Aug 21", dayName: "Fri", dayNumber: 21, hasAvailability: true, slots: generateTimeSlots(9, 15, ['11:00', '13:00']) },
        { date: "Aug 22", dayName: "Sat", dayNumber: 22, hasAvailability: true, slots: generateTimeSlots(10, 14, ['12:00']) }
      ]
    },
    {
      id: "class3",
      name: "Art Studio",
      type: "Art Room",
      location: "Building C - Room 102",
      capacity: 20,
      amenities: ["Art Supplies", "Easels", "Natural Light"],
      imageUrl: "https://images.unsplash.com/photo-1513475382585-d06e58bcb0e0",
      schedule: [
        { date: "Aug 17", dayName: "Today", dayNumber: 17, hasAvailability: true, slots: generateTimeSlots(10, 16, ['12:00', '14:00']) },
        { date: "Aug 18", dayName: "Tue", dayNumber: 18, hasAvailability: true, slots: generateTimeSlots(10, 16, ['11:00', '13:00', '15:00']) },
        { date: "Aug 19", dayName: "Wed", dayNumber: 19, hasAvailability: true, slots: generateTimeSlots(10, 16, ['12:30', '14:30']) },
        { date: "Aug 20", dayName: "Thu", dayNumber: 20, hasAvailability: true, slots: generateTimeSlots(10, 16, ['11:30', '13:30']) },
        { date: "Aug 21", dayName: "Fri", dayNumber: 21, hasAvailability: true, slots: generateTimeSlots(10, 15, ['12:00']) },
        { date: "Aug 22", dayName: "Sat", dayNumber: 22, hasAvailability: true, slots: generateTimeSlots(9, 13, ['10:00', '11:30']) }
      ]
    }
  ]
};

const defaultWeekSchedule: DaySchedule[] = [
  {
    date: "Aug 17",
    dayName: "Today",
    dayNumber: 17,
    hasAvailability: true,
    slots: generateTimeSlots(9, 17, ['12:00', '13:00'])
  },
  {
    date: "Aug 18",
    dayName: "Tue",
    dayNumber: 18,
    hasAvailability: true,
    slots: generateTimeSlots(9, 17, ['11:00', '14:00'])
  },
  {
    date: "Aug 19",
    dayName: "Wed",
    dayNumber: 19,
    hasAvailability: true,
    slots: generateTimeSlots(9, 17, ['13:30'])
  },
  {
    date: "Aug 20",
    dayName: "Thu",
    dayNumber: 20,
    hasAvailability: true,
    slots: generateTimeSlots(10, 16, ['12:00', '14:30'])
  },
  {
    date: "Aug 21",
    dayName: "Fri",
    dayNumber: 21,
    hasAvailability: true,
    slots: generateTimeSlots(9, 15, ['11:30', '13:00'])
  },
  {
    date: "Aug 22",
    dayName: "Sat",
    dayNumber: 22,
    hasAvailability: true,
    slots: generateTimeSlots(10, 14, ['12:30'])
  }
];

export function CoachSchedulingCard({
  resources = defaultResources,
  weekSchedule = defaultWeekSchedule,
  onTimeSlotSelect,
  onWeekChange,
  enableAnimations = true,
  className
}: ResourceBookingProps) {
  const [selectedCategory, setSelectedCategory] = useState<Category | null>(null);
  const [selectedResource, setSelectedResource] = useState<Resource | null>(null);
  const today = new Date();
  const [selectedDate, setSelectedDate] = useState<Date>(today);
  const [selectedTime, setSelectedTime] = useState<string | null>(null);
  const [showConfirmationView, setShowConfirmationView] = useState(false);
  const [confirmedBookings, setConfirmedBookings] = useState<ConfirmedBooking[]>([]);
  const [showBookingsView, setShowBookingsView] = useState(false);
  const [showBookingConfirmed, setShowBookingConfirmed] = useState(false);
  const [lastConfirmedBooking, setLastConfirmedBooking] = useState<ConfirmedBooking | null>(null);
  const [bookingToDelete, setBookingToDelete] = useState<ConfirmedBooking | null>(null);
  const shouldAnimate = false; // Disable animations

  // Get time slots for a given date and resource
  const getTimeSlotsForDate = (date: Date): TimeSlot[] => {
    if (!selectedResource) return [];
    
    // Use resource-specific schedule if available, otherwise fall back to default
    const schedule = selectedResource.schedule || weekSchedule;
    
    if (!schedule || schedule.length === 0) {
      return [];
    }
    
    // Get day of week (0 = Sunday, 1 = Monday, ..., 6 = Saturday)
    const dayOfWeek = date.getDay();
    const dayName = format(date, "EEE"); // e.g., "Mon", "Tue", "Wed"
    const today = new Date();
    const isToday = today.toDateString() === date.toDateString();
    
    // Try to match by day name first (Mon, Tue, Wed, etc.)
    let daySchedule = schedule.find(d => {
      // If it's "Today" and the selected date is actually today, match it
      if (d.dayName === "Today" && isToday) {
        return true;
      }
      // Skip "Today" entries when not matching today
      if (d.dayName === "Today") {
        return false;
      }
      // Match by day name (Mon, Tue, Wed, etc.)
      const scheduleDayName = d.dayName.substring(0, 3);
      return scheduleDayName === dayName;
    });
    
    // If no match by day name, use index-based matching
    // Find the first non-"Today" entry to determine the starting day
    const firstRealDayIndex = schedule.findIndex(d => d.dayName !== "Today");
    if (firstRealDayIndex === -1) {
      // All entries are "Today", use first one if it's actually today
      if (isToday && schedule[0]) {
        daySchedule = schedule[0];
      }
    } else {
      // Map day of week to schedule index
      // If first entry is "Today", it was likely a Monday, so Mon=0, Tue=1, etc.
      // Otherwise, find which day the first entry represents
      const firstDayName = schedule[firstRealDayIndex].dayName.substring(0, 3);
      const dayNameToIndex: Record<string, number> = {
        "Mon": 1, "Tue": 2, "Wed": 3, "Thu": 4, "Fri": 5, "Sat": 6, "Sun": 0
      };
      const firstDayIndex = dayNameToIndex[firstDayName] || 1;
      
      // Calculate the offset
      let scheduleIndex = -1;
      if (firstRealDayIndex === 0 && schedule[0].dayName === "Today") {
        // Schedule starts with "Today" - if selected date is today, use index 0
        // Otherwise, map based on day of week (Today was likely Monday, so Mon=0)
        if (isToday) {
          scheduleIndex = 0;
        } else {
          // Map: Mon=1, Tue=2, etc. (skip index 0 which is "Today")
          scheduleIndex = dayOfWeek === 0 ? Math.min(6, schedule.length - 1) : dayOfWeek;
        }
      } else {
        // Schedule starts with a real day name
        const offset = dayOfWeek - firstDayIndex;
        scheduleIndex = firstRealDayIndex + (offset < 0 ? offset + 7 : offset);
      }
      
      if (scheduleIndex >= 0 && scheduleIndex < schedule.length) {
        daySchedule = schedule[scheduleIndex];
      }
    }
    
    // If still no match, use the first available schedule as fallback
    if (!daySchedule) {
      daySchedule = schedule.find(d => d.hasAvailability && d.slots && d.slots.length > 0) || schedule[0];
    }
    
    if (!daySchedule || !daySchedule.hasAvailability || !daySchedule.slots || daySchedule.slots.length === 0) {
      return [];
    }
    
    // Return time slots in 24-hour format (already in correct format from generateTimeSlots)
    return daySchedule.slots.map(slot => ({
      time: slot.time, // Already in 24-hour format (e.g., "08:00", "20:00")
      available: slot.available
    }));
  };

  const handleCategorySelect = (category: Category) => {
    setSelectedCategory(category);
  };

  const handleResourceSelect = (resource: Resource) => {
    setSelectedResource(resource);
  };

  const handleDateSelect = (date: Date | undefined) => {
    if (date) {
      setSelectedDate(date);
      setSelectedTime(null); // Reset time when date changes
    }
  };

  const handleTimeSelect = (time: string) => {
    setSelectedTime(time);
    const dateStr = format(selectedDate, "MMM d");
    const dayInfo = weekSchedule.find(d => d.date === dateStr);
    setShowConfirmationView(true);
    if (selectedResource) {
      onTimeSlotSelect?.(selectedResource.id, dateStr, time);
    }
  };

  const handleBack = () => {
    if (showBookingConfirmed) {
      setShowBookingConfirmed(false);
      setLastConfirmedBooking(null);
    } else if (showBookingsView) {
      setShowBookingsView(false);
    } else if (showConfirmationView) {
      setShowConfirmationView(false);
      setSelectedTime(null);
    } else if (selectedResource) {
      setSelectedResource(null);
      setSelectedDate(today);
      setSelectedTime(null);
    } else if (selectedCategory) {
      setSelectedCategory(null);
    }
  };

  // Get upcoming bookings for a category
  const getUpcomingBookingsForCategory = (category: Category): ConfirmedBooking[] => {
    const categoryResourceIds = resources[category].map(r => r.id);
    const now = new Date();
    return confirmedBookings
      .filter(booking => 
        categoryResourceIds.includes(booking.resourceId) &&
        booking.date >= now
      )
      .sort((a, b) => {
        const dateCompare = a.date.getTime() - b.date.getTime();
        if (dateCompare !== 0) return dateCompare;
        return a.time.localeCompare(b.time);
      });
  };

  const handleDeleteBooking = (bookingId: string) => {
    const booking = confirmedBookings.find(b => b.id === bookingId);
    if (booking) {
      setBookingToDelete(booking);
    }
  };

  const confirmDeleteBooking = () => {
    if (bookingToDelete) {
      setConfirmedBookings(prev => prev.filter(booking => booking.id !== bookingToDelete.id));
      toastSuccess("Booking cancelled successfully", `${bookingToDelete.resourceName} booking has been cancelled.`);
      setBookingToDelete(null);
    }
  };

  const cancelDeleteBooking = () => {
    setBookingToDelete(null);
  };

  const handleConfirmBooking = () => {
    if (selectedResource && selectedTime && selectedDate) {
      const newBooking: ConfirmedBooking = {
        id: `${selectedResource.id}-${format(selectedDate, 'yyyy-MM-dd')}-${selectedTime}`,
        resourceId: selectedResource.id,
        resourceName: selectedResource.name,
        resourceType: selectedResource.type,
        location: selectedResource.location,
        date: selectedDate,
        time: selectedTime,
        confirmedAt: new Date()
      };
      setConfirmedBookings(prev => [...prev, newBooking]);
      setLastConfirmedBooking(newBooking);
      setShowConfirmationView(false);
      setShowBookingConfirmed(true);
      setSelectedTime(null);
      setSelectedResource(null);
      setSelectedCategory(null);
      setSelectedDate(today);
      
      toastSuccess("Booking confirmed!", `${selectedResource.name} on ${format(selectedDate, "MMM d, yyyy")} at ${selectedTime} has been confirmed.`);
    }
  };

  return (
    <div
      className={cn(
        "max-w-6xl w-full relative",
        className
      )}
    >
      <div className="relative h-auto">
        {/* Main Content */}
        {/* Step 1: Category Selection */}
        {!selectedCategory && !showBookingsView && !showBookingConfirmed && (
          <div className="p-2 sm:p-4 md:p-6 space-y-4 sm:space-y-6">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-2xl font-semibold text-foreground mb-2">Select Category</h2>
                <p className="text-sm text-muted-foreground">Choose the type of resource you want to book</p>
              </div>
              {confirmedBookings.length > 0 && (
                <button
                  onClick={() => setShowBookingsView(true)}
                  className="p-2 hover:bg-muted rounded-lg transition-colors inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  <span>View Bookings ({confirmedBookings.length})</span>
                </button>
              )}
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-2 sm:gap-4">
              {(["Library", "Sports", "Classroom"] as Category[]).map((category) => {
                const upcomingBookings = getUpcomingBookingsForCategory(category);
                return (
                  <div key={category} className="space-y-3">
                    <button
                      onClick={() => handleCategorySelect(category)}
                      className="w-full p-4 sm:p-6 rounded-lg border border-border text-left transition-all hover:bg-muted/50"
                    >
                      <h3 className="text-lg font-semibold text-foreground mb-2">{category}</h3>
                      <p className="text-sm text-muted-foreground">
                        {resources[category].length} {resources[category].length === 1 ? 'resource' : 'resources'} available
                      </p>
                    </button>
                    
                    {/* Upcoming Bookings for this Category */}
                    {upcomingBookings.length > 0 && (
                      <div className="rounded-lg border bg-card p-3 sm:p-4">
                        <h4 className="text-sm font-semibold text-foreground mb-3">Upcoming Bookings</h4>
                        <div className="space-y-2">
                          {upcomingBookings.slice(0, 3).map((booking) => (
                            <div key={booking.id} className="flex items-start justify-between text-xs">
                              <div className="flex-1">
                                <p className="font-medium text-foreground mb-0.5">{booking.resourceName}</p>
                                <div className="flex items-center gap-1.5 text-muted-foreground">
                                  <CalendarIcon className="w-3 h-3" />
                                  <span>{format(booking.date, "MMM d")} at {booking.time}</span>
                                </div>
                              </div>
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleDeleteBooking(booking.id);
                                }}
                                className="p-1 hover:bg-muted rounded transition-colors text-muted-foreground hover:text-destructive ml-2"
                              >
                                <X className="w-3 h-3" />
                              </button>
                            </div>
                          ))}
                          {upcomingBookings.length > 3 && (
                            <p className="text-xs text-muted-foreground pt-1">
                              +{upcomingBookings.length - 3} more
                            </p>
                          )}
                        </div>
                      </div>
                    )}
              </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Step 2: Resource List */}
        {selectedCategory && !selectedResource && !showBookingConfirmed && (
          <div className="p-2 sm:p-4 md:p-6 space-y-4 sm:space-y-6">
            <button
              onClick={handleBack}
              className="p-2 hover:bg-muted rounded-lg transition-colors inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground"
            >
              <ChevronLeft className="w-4 h-4" />
              <span>Back to categories</span>
            </button>
            
            {/* Upcoming Bookings for this Category */}
            {(() => {
              const upcomingBookings = getUpcomingBookingsForCategory(selectedCategory);
              return upcomingBookings.length > 0 && (
                <div className="mb-6">
                  <h3 className="text-lg font-semibold text-foreground mb-3">Upcoming Bookings</h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-2 sm:gap-3">
                    {upcomingBookings.map((booking) => (
                      <div key={booking.id} className="rounded-lg border bg-card p-3 sm:p-4">
                        <div className="flex items-start justify-between">
                          <div className="flex-1">
                            <h4 className="font-semibold text-foreground mb-1">{booking.resourceName}</h4>
                            <div className="flex items-center gap-2 text-sm text-muted-foreground mb-1">
                              <CalendarIcon className="w-3 h-3" />
                              <span>{format(booking.date, "MMM d, yyyy")} at {booking.time}</span>
                            </div>
                            <p className="text-xs text-muted-foreground">{booking.location}</p>
        </div>
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              handleDeleteBooking(booking.id);
                            }}
                            className="p-1 hover:bg-muted rounded transition-colors text-muted-foreground hover:text-destructive"
                          >
                            <X className="w-3 h-3" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              );
            })()}

            <div>
              <h3 className="text-lg font-semibold text-foreground mb-3">Available Resources</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2 sm:gap-4">
                {resources[selectedCategory].map((resource) => (
                  <button
                    key={resource.id}
                    onClick={() => handleResourceSelect(resource)}
                    className="p-3 sm:p-4 rounded-lg border border-border text-left transition-all hover:bg-muted/50"
                  >
                    <div className="flex items-start gap-4">
                      <img
                        src={resource.imageUrl}
                        alt={resource.name}
                        className="w-16 h-16 rounded-lg object-cover"
                      />
                      <div className="flex-1">
                        <h3 className="font-semibold text-foreground mb-1">{resource.name}</h3>
                        <p className="text-sm text-muted-foreground mb-2">{resource.type} • {resource.location}</p>
                        {resource.capacity && (
                          <p className="text-xs text-muted-foreground">Capacity: {resource.capacity}</p>
                        )}
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Step 3: Time Selection */}
        {selectedResource && !showConfirmationView && !showBookingConfirmed && (
          <div className="w-full">
            {/* Resource Header */}
            <div className="p-2 sm:p-4 md:p-8 pb-2 sm:pb-4 md:pb-6">
              <button
                onClick={handleBack}
                className="mb-2 sm:mb-4 md:mb-6 p-2 hover:bg-muted rounded-lg transition-colors inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground"
              >
                <ChevronLeft className="w-4 h-4" />
                <span>Back to {selectedCategory?.toLowerCase() || 'resources'}</span>
              </button>
            </div>

            {/* Calendar and Time Selection */}
            <div className="px-2 sm:px-4 md:px-8 pb-4 sm:pb-6 md:pb-8">
              <div className="rounded-md border">
                <div className="flex max-sm:flex-col">
                  <div className="max-sm:flex max-sm:justify-center">
                    <Calendar
                      mode="single"
                      selected={selectedDate}
                      onSelect={handleDateSelect}
                      className="p-1 sm:p-2 sm:pe-5"
                      disabled={[
                        { before: today }, // Dates before today
                      ]}
                    />
                  </div>
                  <div className="relative w-full max-sm:h-64 sm:flex-1">
                    <div className="absolute inset-0 py-2 sm:py-4 max-sm:border-t sm:border-l">
                      <ScrollArea className="h-full">
                        <div className="space-y-2 sm:space-y-3">
                          <div className="flex h-5 shrink-0 items-center px-2 sm:px-4 md:px-5">
                            <p className="text-sm font-medium">
                              {format(selectedDate, "EEEE, d")}
                            </p>
                          </div>
                          <div className="grid gap-1 sm:gap-1.5 px-2 sm:px-4 md:px-5 max-sm:grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
                          {getTimeSlotsForDate(selectedDate).map(({ time: timeSlot, available }) => (
                            <Button
                              key={timeSlot}
                              variant={selectedTime === timeSlot ? "default" : "outline"}
                              size="sm"
                              className="w-full"
                              onClick={() => available && handleTimeSelect(timeSlot)}
                              disabled={!available}
                            >
                              {timeSlot}
                            </Button>
                          ))}
                          {getTimeSlotsForDate(selectedDate).length === 0 && (
                            <p className="text-sm text-muted-foreground py-2 col-span-full">No availability</p>
                          )}
                        </div>
                      </div>
                      </ScrollArea>
                    </div>
        </div>
        </div>
              </div>
            </div>
         </div>
        )}

        {/* Step 4: Confirmation View */}
        {showConfirmationView && selectedResource && selectedTime && !showBookingConfirmed && (
          <div className="p-2 sm:p-4 md:p-8">
            {/* Header with back button */}
            <button
              onClick={handleBack}
              className="mb-4 sm:mb-6 md:mb-8 p-2 hover:bg-muted rounded-lg transition-colors inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground"
            >
              <ChevronLeft className="w-4 h-4" />
              <span>Back to time selection</span>
            </button>

            <div className="max-w-2xl mx-auto space-y-4 sm:space-y-6">
              {/* Resource Card */}
              {selectedResource && (
                <div className="rounded-lg border p-4 sm:p-6">
                  <div className="flex items-start gap-4">
                    <img
                      src={selectedResource.imageUrl}
                      alt={selectedResource.name}
                      className="w-20 h-20 rounded-lg object-cover"
                    />
                    <div className="flex-1">
                      <h3 className="text-xl font-semibold text-foreground mb-1">{selectedResource.name}</h3>
                      <p className="text-sm text-muted-foreground mb-3">{selectedResource.type} • {selectedResource.location}</p>
                      {selectedResource.capacity && (
                        <div className="flex items-center gap-4 text-xs text-muted-foreground">
                          <div className="flex items-center gap-1.5">
                            <Users className="w-4 h-4" />
                            <span>Up to {selectedResource.capacity} people</span>
                          </div>
                          <div className="flex items-center gap-1.5">
                            <Clock className="w-4 h-4" />
                            <span>1 hour session</span>
              </div>
            </div>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {/* Booking Details Card */}
              {selectedTime && (
                <div className="rounded-lg border p-4 sm:p-6">
                  <h4 className="text-lg font-semibold text-foreground mb-3 sm:mb-4">Booking Details</h4>
                  <div className="space-y-3 sm:space-y-4">
                    {/* Date and Time Highlight */}
                    <div className="bg-primary/10 rounded-lg p-3 sm:p-4 border border-primary/20">
                      <div className="flex items-center gap-2 mb-2">
                        <CalendarIcon className="w-5 h-5 text-primary" />
                        <p className="text-sm font-medium text-muted-foreground">Date & Time</p>
                      </div>
                      <p className="text-lg font-semibold text-foreground mb-1">
                        {format(selectedDate, "EEEE, MMMM d, yyyy")}
                      </p>
                      <p className="text-2xl font-bold text-primary">
                        {selectedTime}
                      </p>
                </div>

                    {/* Additional Details */}
                    <div className="grid grid-cols-2 gap-4 pt-4 border-t">
                      <div>
                        <p className="text-xs text-muted-foreground mb-1">Duration</p>
                        <p className="text-sm font-medium text-foreground">1 hour</p>
                  </div>
                      <div>
                        <p className="text-xs text-muted-foreground mb-1">Status</p>
                        <p className="text-sm font-medium text-foreground">Available</p>
                  </div>
                  </div>
                </div>
              </div>
            )}

            {/* Confirm button */}
              <div className="pt-4">
                <button
              onClick={handleConfirmBooking}
                  className="w-full relative overflow-hidden py-4 rounded-lg font-semibold transition-all duration-300 bg-primary hover:bg-primary/90 text-primary-foreground cursor-pointer group"
            >
              <span className="relative z-10 flex items-center justify-center gap-2">
                    Confirm Booking
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                </svg>
              </span>
              {/* Gradient shine effect */}
              <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent translate-x-[-100%] group-hover:translate-x-[100%] transition-transform duration-700 ease-out" />
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Booking Confirmed Success Page */}
        {showBookingConfirmed && lastConfirmedBooking && (
          <div className="p-2 sm:p-4 md:p-8">
            <div className="max-w-2xl mx-auto">
              <div className="text-center mb-4 sm:mb-6 md:mb-8">
                <div className="w-16 h-16 sm:w-20 sm:h-20 bg-green-100 dark:bg-green-900/20 rounded-full flex items-center justify-center mx-auto mb-3 sm:mb-4">
                  <CheckCircle2 className="w-10 h-10 sm:w-12 sm:h-12 text-green-600 dark:text-green-400" />
                </div>
                <h2 className="text-2xl sm:text-3xl font-bold text-foreground mb-2">Booking Confirmed!</h2>
                <p className="text-muted-foreground">Your resource has been successfully booked</p>
              </div>

              <div className="rounded-lg border bg-card p-4 sm:p-6 mb-4 sm:mb-6">
                <div className="space-y-4">
                  <div>
                    <h3 className="text-xl font-semibold text-foreground mb-1">{lastConfirmedBooking.resourceName}</h3>
                    <p className="text-sm text-muted-foreground">{lastConfirmedBooking.resourceType} • {lastConfirmedBooking.location}</p>
                  </div>
                  
                  <div className="pt-4 border-t space-y-3">
                    <div className="flex items-center gap-3">
                      <CalendarIcon className="w-5 h-5 text-primary" />
                      <div>
                        <p className="text-sm font-medium text-foreground">
                          {format(lastConfirmedBooking.date, "EEEE, MMMM d, yyyy")}
                        </p>
                        <p className="text-lg font-bold text-primary">{lastConfirmedBooking.time}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      <Clock className="w-5 h-5 text-muted-foreground" />
                      <p className="text-sm text-muted-foreground">1 hour session</p>
                    </div>
                  </div>
                </div>
              </div>

              <div className="flex flex-col sm:flex-row gap-2 sm:gap-4">
                <button
                  onClick={() => {
                    setShowBookingConfirmed(false);
                    setLastConfirmedBooking(null);
                  }}
                  className="flex-1 py-3 rounded-lg font-medium transition-colors bg-primary hover:bg-primary/90 text-primary-foreground"
                >
                  Book Another Resource
                </button>
                <button
                  onClick={() => {
                    setShowBookingConfirmed(false);
                    setShowBookingsView(true);
                    setLastConfirmedBooking(null);
                  }}
                  className="flex-1 py-3 rounded-lg font-medium transition-colors border bg-card hover:bg-muted"
                >
                  View All Bookings
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Confirmed Bookings View */}
        {showBookingsView && !showBookingConfirmed && (
          <div className="p-2 sm:p-4 md:p-8">
            <button
              onClick={handleBack}
              className="mb-4 sm:mb-6 md:mb-8 p-2 hover:bg-muted rounded-lg transition-colors inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground"
            >
              <ChevronLeft className="w-4 h-4" />
              <span>Back to categories</span>
            </button>

            <div className="space-y-4 sm:space-y-6">
              <div>
                <h2 className="text-2xl font-semibold text-foreground mb-2">Confirmed Bookings</h2>
                <p className="text-sm text-muted-foreground">View and manage your resource bookings</p>
              </div>

              {confirmedBookings.length === 0 ? (
                <div className="rounded-lg border bg-card p-12 text-center">
                  <CheckCircle2 className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
                  <p className="text-muted-foreground">No confirmed bookings yet</p>
                  <p className="text-sm text-muted-foreground mt-2">Book a resource to see it here</p>
                </div>
              ) : (
                <div className="rounded-lg border bg-card">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Resource</TableHead>
                        <TableHead>Type</TableHead>
                        <TableHead>Location</TableHead>
                        <TableHead>Date</TableHead>
                        <TableHead>Time</TableHead>
                        <TableHead>Duration</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead className="text-right">Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {[...confirmedBookings]
                        .sort((a, b) => {
                          // Ensure dates are Date objects
                          const aDate = a.date instanceof Date ? new Date(a.date) : new Date(a.date);
                          const bDate = b.date instanceof Date ? new Date(b.date) : new Date(b.date);
                          
                          // Normalize dates to compare only date part (ignore time)
                          aDate.setHours(0, 0, 0, 0);
                          bDate.setHours(0, 0, 0, 0);
                          
                          // First sort by date
                          const dateCompare = aDate.getTime() - bDate.getTime();
                          if (dateCompare !== 0) return dateCompare;
                          
                          // Then sort by time (parse HH:MM format)
                          const aTimeParts = a.time.split(':');
                          const bTimeParts = b.time.split(':');
                          if (aTimeParts.length !== 2 || bTimeParts.length !== 2) {
                            return a.time.localeCompare(b.time);
                          }
                          
                          const [aHour, aMin] = aTimeParts.map(Number);
                          const [bHour, bMin] = bTimeParts.map(Number);
                          
                          if (isNaN(aHour) || isNaN(aMin) || isNaN(bHour) || isNaN(bMin)) {
                            return a.time.localeCompare(b.time);
                          }
                          
                          const aTimeMinutes = aHour * 60 + aMin;
                          const bTimeMinutes = bHour * 60 + bMin;
                          return aTimeMinutes - bTimeMinutes;
                        })
                        .map((booking) => (
                          <TableRow key={booking.id}>
                            <TableCell className="font-medium">{booking.resourceName}</TableCell>
                            <TableCell className="text-muted-foreground">{booking.resourceType}</TableCell>
                            <TableCell className="text-muted-foreground">{booking.location}</TableCell>
                            <TableCell>
                              {format(booking.date, "MMM d, yyyy")}
                            </TableCell>
                            <TableCell className="font-medium">{booking.time}</TableCell>
                            <TableCell className="text-muted-foreground">1 hour</TableCell>
                            <TableCell>
                              <Badge variant="success">Confirmed</Badge>
                            </TableCell>
                            <TableCell className="text-right">
                              <button
                                onClick={() => handleDeleteBooking(booking.id)}
                                className="p-2 hover:bg-muted rounded-lg transition-colors text-muted-foreground hover:text-destructive"
                              >
                                <X className="w-4 h-4" />
                              </button>
                            </TableCell>
                          </TableRow>
                        ))}
                    </TableBody>
                  </Table>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Confirmation Dialog */}
        {bookingToDelete && (
          <div className="fixed inset-0 z-50 flex items-center justify-center">
            {/* Backdrop */}
            <div 
              className="fixed inset-0 bg-background/80 backdrop-blur-sm"
              onClick={cancelDeleteBooking}
            />
            
            {/* Dialog */}
            <div className="relative z-50 w-full max-w-md rounded-lg border bg-card p-6 shadow-lg">
              <h3 className="text-lg font-semibold text-foreground mb-2">Cancel Booking?</h3>
              <p className="text-sm text-muted-foreground mb-4">
                Are you sure you want to cancel this booking? This action cannot be undone.
              </p>
              
              <div className="rounded-lg border bg-muted/30 p-4 mb-4">
                <p className="font-medium text-foreground mb-1">{bookingToDelete.resourceName}</p>
                <p className="text-sm text-muted-foreground mb-2">{bookingToDelete.resourceType} • {bookingToDelete.location}</p>
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <CalendarIcon className="w-4 h-4" />
                  <span>{format(bookingToDelete.date, "MMM d, yyyy")} at {bookingToDelete.time}</span>
                </div>
              </div>

              <div className="flex gap-3 justify-end">
                <button
                  onClick={cancelDeleteBooking}
                  className="px-4 py-2 rounded-lg text-sm font-medium transition-colors border bg-card hover:bg-muted"
                >
                  Keep Booking
                </button>
                <button
                  onClick={confirmDeleteBooking}
                  className="px-4 py-2 rounded-lg text-sm font-medium transition-colors bg-destructive hover:bg-destructive/90 text-destructive-foreground"
                >
                  Cancel Booking
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
} 