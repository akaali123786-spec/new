"use client";

import { useState } from "react";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { CalendarIcon } from "lucide-react";
import { format } from "date-fns";
import { cn } from "@/lib/utils";

export type TimeRange = {
  from: Date | null;
  to: Date | null;
};

interface TimeRangeFilterProps {
  timeRange: TimeRange;
  onTimeRangeChange: (range: TimeRange) => void;
}

export function TimeRangeFilter({ timeRange, onTimeRangeChange }: TimeRangeFilterProps) {
  const [fromOpen, setFromOpen] = useState(false);
  const [toOpen, setToOpen] = useState(false);

  return (
    <div className="flex items-center gap-4">
      <div className="flex items-center gap-2">
        <Label htmlFor="from-date" className="text-sm font-medium whitespace-nowrap">
          From:
        </Label>
        <Popover open={fromOpen} onOpenChange={setFromOpen}>
          <PopoverTrigger asChild>
            <Button
              id="from-date"
              variant="outline"
              className={cn(
                "w-[200px] justify-start text-left font-normal",
                !timeRange.from && "text-muted-foreground"
              )}
            >
              <CalendarIcon className="mr-2 h-4 w-4" />
              {timeRange.from ? format(timeRange.from, "PPP") : "Pick a date"}
            </Button>
          </PopoverTrigger>
          <PopoverContent className="w-auto p-0" align="start">
            <Calendar
              mode="single"
              selected={timeRange.from || undefined}
              onSelect={(date) => {
                onTimeRangeChange({ ...timeRange, from: date || null });
                setFromOpen(false);
              }}
              initialFocus
            />
          </PopoverContent>
        </Popover>
      </div>

      <div className="flex items-center gap-2">
        <Label htmlFor="to-date" className="text-sm font-medium whitespace-nowrap">
          To:
        </Label>
        <Popover open={toOpen} onOpenChange={setToOpen}>
          <PopoverTrigger asChild>
            <Button
              id="to-date"
              variant="outline"
              className={cn(
                "w-[200px] justify-start text-left font-normal",
                !timeRange.to && "text-muted-foreground"
              )}
            >
              <CalendarIcon className="mr-2 h-4 w-4" />
              {timeRange.to ? format(timeRange.to, "PPP") : "Pick a date"}
            </Button>
          </PopoverTrigger>
          <PopoverContent className="w-auto p-0" align="start">
            <Calendar
              mode="single"
              selected={timeRange.to || undefined}
              onSelect={(date) => {
                onTimeRangeChange({ ...timeRange, to: date || null });
                setToOpen(false);
              }}
              disabled={(date) => timeRange.from ? date < timeRange.from : false}
              initialFocus
            />
          </PopoverContent>
        </Popover>
      </div>
    </div>
  );
}

