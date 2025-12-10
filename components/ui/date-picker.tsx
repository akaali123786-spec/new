"use client";

import * as React from "react";
import { format } from "date-fns";
import { Calendar as CalendarIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";

interface DatePickerProps {
  value?: Date | string | null;
  onChange: (date: Date | undefined) => void;
  placeholder?: string;
  disabled?: boolean;
  className?: string;
  showTime?: boolean;
  id?: string;
}

export function DatePicker({
  value,
  onChange,
  placeholder = "Pick a date",
  disabled = false,
  className,
  showTime = false,
  id,
}: DatePickerProps) {
  const [date, setDate] = React.useState<Date | undefined>(
    value ? (typeof value === "string" ? new Date(value) : value) : undefined
  );
  const [time, setTime] = React.useState<string>("");

  React.useEffect(() => {
    if (value) {
      const dateValue = typeof value === "string" ? new Date(value) : value;
      setDate(dateValue);
      if (showTime) {
        const hours = dateValue.getHours().toString().padStart(2, "0");
        const minutes = dateValue.getMinutes().toString().padStart(2, "0");
        setTime(`${hours}:${minutes}`);
      }
    } else {
      setDate(undefined);
      setTime("");
    }
  }, [value, showTime]);

  const handleDateSelect = (selectedDate: Date | undefined) => {
    if (!selectedDate) {
      setDate(undefined);
      onChange(undefined);
      return;
    }

    if (showTime && time) {
      const [hours, minutes] = time.split(":").map(Number);
      selectedDate.setHours(hours || 0, minutes || 0, 0, 0);
    } else if (showTime) {
      selectedDate.setHours(23, 59, 0, 0);
      setTime("23:59");
    }

    setDate(selectedDate);
    onChange(selectedDate);
  };

  const handleTimeChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newTime = e.target.value;
    setTime(newTime);
    
    if (date && newTime) {
      const [hours, minutes] = newTime.split(":").map(Number);
      const newDate = new Date(date);
      newDate.setHours(hours || 0, minutes || 0, 0, 0);
      setDate(newDate);
      onChange(newDate);
    }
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
            {date ? (
              showTime ? (
                format(date, "PPP HH:mm")
              ) : (
                format(date, "PPP")
              )
            ) : (
              <span>{placeholder}</span>
            )}
          </Button>
        </PopoverTrigger>
        <PopoverContent className="w-auto p-0" align="start">
          <Calendar
            mode="single"
            selected={date}
            onSelect={handleDateSelect}
            initialFocus
          />
          {showTime && (
            <div className="p-3 border-t">
              <label className="text-sm font-medium mb-2 block">Time</label>
              <input
                type="time"
                value={time}
                onChange={handleTimeChange}
                className="w-full h-9 px-3 rounded-md border border-input bg-background text-sm"
              />
            </div>
          )}
        </PopoverContent>
      </Popover>
    </div>
  );
}

