"use client";

import * as React from "react";
import { format, setMonth, setYear, getYear, getMonth } from "date-fns";
import { Calendar as CalendarIcon, ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

interface BirthDatePickerProps {
  value?: Date | string | null;
  onChange: (date: Date | undefined) => void;
  placeholder?: string;
  disabled?: boolean;
  className?: string;
  id?: string;
  /** Minimum year to show in dropdown (default: 100 years ago) */
  minYear?: number;
  /** Maximum year to show in dropdown (default: current year) */
  maxYear?: number;
}

const MONTHS = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December"
];

export function BirthDatePicker({
  value,
  onChange,
  placeholder = "Select date of birth",
  disabled = false,
  className,
  id,
  minYear,
  maxYear,
}: BirthDatePickerProps) {
  const currentYear = new Date().getFullYear();
  const effectiveMinYear = minYear ?? currentYear - 100;
  const effectiveMaxYear = maxYear ?? currentYear;

  // Generate year options (most recent first for easier selection)
  const years = React.useMemo(() => {
    const yearList: number[] = [];
    for (let y = effectiveMaxYear; y >= effectiveMinYear; y--) {
      yearList.push(y);
    }
    return yearList;
  }, [effectiveMinYear, effectiveMaxYear]);

  // Parse initial value
  const [date, setDate] = React.useState<Date | undefined>(() => {
    if (value) {
      return typeof value === "string" ? new Date(value) : value;
    }
    return undefined;
  });

  // Track the displayed month/year for navigation
  const [displayMonth, setDisplayMonth] = React.useState<number>(() => 
    date ? getMonth(date) : new Date().getMonth()
  );
  const [displayYear, setDisplayYear] = React.useState<number>(() => 
    date ? getYear(date) : currentYear - 5 // Default to 5 years ago for easier child DOB selection
  );

  // Sync with external value
  React.useEffect(() => {
    if (value) {
      const dateValue = typeof value === "string" ? new Date(value) : value;
      setDate(dateValue);
      setDisplayMonth(getMonth(dateValue));
      setDisplayYear(getYear(dateValue));
    } else {
      setDate(undefined);
    }
  }, [value]);

  // Get days in the current display month
  const daysInMonth = React.useMemo(() => {
    return new Date(displayYear, displayMonth + 1, 0).getDate();
  }, [displayYear, displayMonth]);

  // Get the first day of the month (0 = Sunday, 1 = Monday, etc.)
  const firstDayOfMonth = React.useMemo(() => {
    return new Date(displayYear, displayMonth, 1).getDay();
  }, [displayYear, displayMonth]);

  // Generate calendar days
  const calendarDays = React.useMemo(() => {
    const days: (number | null)[] = [];
    
    // Add empty cells for days before the first day of month
    for (let i = 0; i < firstDayOfMonth; i++) {
      days.push(null);
    }
    
    // Add days of the month
    for (let day = 1; day <= daysInMonth; day++) {
      days.push(day);
    }
    
    return days;
  }, [daysInMonth, firstDayOfMonth]);

  const handleYearChange = (yearStr: string) => {
    const year = parseInt(yearStr);
    setDisplayYear(year);
  };

  const handleMonthChange = (monthStr: string) => {
    const month = parseInt(monthStr);
    setDisplayMonth(month);
  };

  const handleDayClick = (day: number) => {
    const newDate = new Date(displayYear, displayMonth, day);
    setDate(newDate);
    onChange(newDate);
  };

  const handlePrevMonth = () => {
    if (displayMonth === 0) {
      setDisplayMonth(11);
      setDisplayYear(displayYear - 1);
    } else {
      setDisplayMonth(displayMonth - 1);
    }
  };

  const handleNextMonth = () => {
    if (displayMonth === 11) {
      setDisplayMonth(0);
      setDisplayYear(displayYear + 1);
    } else {
      setDisplayMonth(displayMonth + 1);
    }
  };

  const isSelected = (day: number) => {
    if (!date) return false;
    return (
      getYear(date) === displayYear &&
      getMonth(date) === displayMonth &&
      date.getDate() === day
    );
  };

  const isToday = (day: number) => {
    const today = new Date();
    return (
      today.getFullYear() === displayYear &&
      today.getMonth() === displayMonth &&
      today.getDate() === day
    );
  };

  const isFuture = (day: number) => {
    const checkDate = new Date(displayYear, displayMonth, day);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    return checkDate > today;
  };

  return (
    <div className={cn("grid gap-2", className)}>
      <Popover>
        <PopoverTrigger asChild>
          <Button
            id={id}
            variant="outline"
            className={cn(
              "w-full justify-start text-left font-normal",
              !date && "text-muted-foreground"
            )}
            disabled={disabled}
          >
            <CalendarIcon className="mr-2 h-4 w-4" />
            {date ? format(date, "dd MMMM yyyy") : <span>{placeholder}</span>}
          </Button>
        </PopoverTrigger>
        <PopoverContent className="w-auto p-0" align="start">
          <div className="p-2 space-y-2">
            {/* Year and Month Selectors */}
            <div className="flex items-center gap-2">
              <Select value={displayMonth.toString()} onValueChange={handleMonthChange}>
                <SelectTrigger className="flex-1 h-8 text-xs">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {MONTHS.map((month, index) => (
                    <SelectItem key={month} value={index.toString()}>
                      {month}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              
              <Select value={displayYear.toString()} onValueChange={handleYearChange}>
                <SelectTrigger className="w-[90px] h-8 text-xs">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="max-h-[200px]">
                  {years.map((year) => (
                    <SelectItem key={year} value={year.toString()}>
                      {year}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Navigation */}
            <div className="flex items-center justify-between px-1">
              <Button
                variant="ghost"
                size="icon"
                className="h-6 w-6"
                onClick={handlePrevMonth}
              >
                <ChevronLeft className="h-3 w-3" />
              </Button>
              <span className="text-xs font-medium">
                {MONTHS[displayMonth]} {displayYear}
              </span>
              <Button
                variant="ghost"
                size="icon"
                className="h-6 w-6"
                onClick={handleNextMonth}
              >
                <ChevronRight className="h-3 w-3" />
              </Button>
            </div>

            {/* Calendar Grid */}
            <div className="grid grid-cols-7 gap-0.5">
              {/* Weekday headers */}
              {["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"].map((day) => (
                <div
                  key={day}
                  className="h-7 w-7 flex items-center justify-center text-[10px] font-medium text-muted-foreground"
                >
                  {day}
                </div>
              ))}
              
              {/* Calendar days */}
              {calendarDays.map((day, index) => (
                <div key={index} className="h-7 w-7">
                  {day !== null && (
                    <button
                      type="button"
                      onClick={() => handleDayClick(day)}
                      disabled={isFuture(day)}
                      className={cn(
                        "h-7 w-7 rounded-md text-xs transition-colors",
                        "hover:bg-accent hover:text-accent-foreground",
                        "focus:outline-none focus:ring-1 focus:ring-ring",
                        isSelected(day) && "bg-primary text-primary-foreground hover:bg-primary hover:text-primary-foreground",
                        isToday(day) && !isSelected(day) && "bg-accent text-accent-foreground",
                        isFuture(day) && "text-muted-foreground/30 cursor-not-allowed hover:bg-transparent"
                      )}
                    >
                      {day}
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>
        </PopoverContent>
      </Popover>
    </div>
  );
}
