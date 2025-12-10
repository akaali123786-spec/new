"use client";

import React, { useState, useEffect } from "react";
import { motion } from "framer-motion";
import {
  Plus,
  Calendar as CalendarIcon,
  MapPin,
  Upload,
  X,
  Loader2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { AnimatedHikeCard } from "@/components/ui/animated-hike-card";
import { format } from "date-fns";
import { toastSuccess, toastError } from "@/lib/toast-helpers";
import { getAllEvents } from "@/features/admin/events/queries/get-all-events";
import { createEvent } from "@/features/admin/events/mutations/create-event";
import { cn } from "@/lib/utils";

type Event = {
  id: string;
  title: string;
  description: string | null;
  startDate: Date;
  endDate: Date | null;
  location: string | null;
  s3Key: string | null;
  createdAt: Date;
  updatedAt: Date;
};

export default function AdminEventsPage() {
  const [events, setEvents] = useState<Event[]>([]);
  const [loading, setLoading] = useState(true);
  const [isSheetOpen, setIsSheetOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [bannerFile, setBannerFile] = useState<File | null>(null);
  const [bannerPreview, setBannerPreview] = useState<string | null>(null);
  const [imageUrls, setImageUrls] = useState<Record<string, string>>({});
  const [imageLoading, setImageLoading] = useState<Record<string, boolean>>({});

  // Form state
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [startDate, setStartDate] = useState<Date | undefined>(undefined);
  const [endDate, setEndDate] = useState<Date | undefined>(undefined);
  const [location, setLocation] = useState("");

  // Fetch events
  useEffect(() => {
    const fetchEvents = async () => {
      try {
        setLoading(true);
        const eventsData = await getAllEvents();
        setEvents(eventsData as Event[]);
      } catch (error) {
        console.error("Error fetching events:", error);
        toastError("Failed to load events");
      } finally {
        setLoading(false);
      }
    };

    fetchEvents();
  }, []);

  // Fetch signed URLs for events with banners
  useEffect(() => {
    const fetchBannerUrls = async () => {
      const eventsWithBanners = events.filter((e) => e.s3Key);
      
      // Set loading state for all events with banners
      const loadingState: Record<string, boolean> = {};
      eventsWithBanners.forEach((event) => {
        loadingState[event.id] = true;
      });
      setImageLoading(loadingState);
      
      const urls: Record<string, string> = {};
      
      await Promise.all(
        eventsWithBanners.map(async (event) => {
          try {
            const response = await fetch(`/api/events/${event.id}/banner`);
            if (response.ok) {
              const data = await response.json();
              urls[event.id] = data.url;
            }
          } catch (error) {
            console.error(`Error fetching banner URL for event ${event.id}:`, error);
          } finally {
            loadingState[event.id] = false;
          }
        })
      );
      
      setImageUrls(urls);
      setImageLoading({});
    };

    if (events.length > 0) {
      fetchBannerUrls();
    }
  }, [events]);

  // Handle banner file selection
  const handleBannerChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      // Validate image type
      if (!file.type.startsWith("image/")) {
        toastError("Please select an image file (JPG, PNG, GIF, or WEBP)");
        return;
      }
      
      // Validate file size (10MB max)
      const fileSizeMB = file.size / (1024 * 1024);
      if (fileSizeMB > 10) {
        toastError("Image size must be less than 10MB");
        return;
      }

      setBannerFile(file);
      
      // Create preview
      const reader = new FileReader();
      reader.onloadend = () => {
        setBannerPreview(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  // Remove banner
  const removeBanner = () => {
    setBannerFile(null);
    setBannerPreview(null);
  };

  // Reset form
  const resetForm = () => {
    setTitle("");
    setDescription("");
    setStartDate(undefined);
    setEndDate(undefined);
    setLocation("");
    setBannerFile(null);
    setBannerPreview(null);
  };

  // Handle form submission
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!title.trim()) {
      toastError("Title is required");
      return;
    }

    if (!startDate) {
      toastError("Start date is required");
      return;
    }

    if (endDate && endDate < startDate) {
      toastError("End date must be after start date");
      return;
    }

    try {
      setIsSubmitting(true);

      const result = await createEvent({
        title: title.trim(),
        description: description.trim() || undefined,
        startDate,
        endDate: endDate || undefined,
        location: location.trim() || undefined,
        bannerFile: bannerFile || undefined,
      });

      if (result.ok) {
        toastSuccess("Event created successfully");
        resetForm();
        setIsSheetOpen(false);

        // Refresh events list
        const eventsData = await getAllEvents();
        setEvents(eventsData as Event[]);
      } else {
        toastError(result.message || "Failed to create event");
      }
    } catch (error) {
      console.error("Error creating event:", error);
      toastError("An error occurred while creating the event");
    } finally {
      setIsSubmitting(false);
    }
  };

  // Format date for display
  const formatEventDate = (date: Date) => {
    return format(date, "MMM d, yyyy");
  };

  // Get image state for event card
  const getEventImageState = (event: Event) => {
    if (!event.s3Key) {
      return { type: "no-image" as const };
    }
    if (imageLoading[event.id]) {
      return { type: "loading" as const };
    }
    if (imageUrls[event.id]) {
      return { type: "loaded" as const, url: imageUrls[event.id] };
    }
    return { type: "no-image" as const };
  };

  // Format time ago
  const formatTimeAgo = (date: Date) => {
    const now = new Date();
    const diffInSeconds = Math.floor((now.getTime() - date.getTime()) / 1000);

    if (diffInSeconds < 60) return `${diffInSeconds} second${diffInSeconds === 1 ? "" : "s"} ago`;
    if (diffInSeconds < 3600) {
      const minutes = Math.floor(diffInSeconds / 60);
      return `${minutes} minute${minutes === 1 ? "" : "s"} ago`;
    }
    if (diffInSeconds < 86400) {
      const hours = Math.floor(diffInSeconds / 3600);
      return `${hours} hour${hours === 1 ? "" : "s"} ago`;
    }
    const days = Math.floor(diffInSeconds / 86400);
    return `${days} day${days === 1 ? "" : "s"} ago`;
  };

  return (
    <div className="min-h-screen bg-muted/5 dark:bg-background font-sans">
      <div className="p-6 md:p-8 max-w-[1600px] mx-auto space-y-8">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex flex-col md:flex-row md:items-center justify-between gap-4"
        >
          <div>
            <h1 className="text-3xl font-bold">Events Management</h1>
            <p className="text-muted-foreground mt-1">
              Create and manage school events
            </p>
          </div>

          <Sheet open={isSheetOpen} onOpenChange={setIsSheetOpen}>
            <SheetTrigger asChild>
              <Button className="gap-2">
                <Plus className="h-4 w-4" />
                Create Event
              </Button>
            </SheetTrigger>
            <SheetContent side="right" className="w-full sm:max-w-2xl overflow-y-auto">
              <SheetHeader className="">
                <SheetTitle>Create New Event</SheetTitle>
                <SheetDescription>
                  Fill in the details to create a new school event. You can upload a banner image for the event.
                </SheetDescription>
              </SheetHeader>

              <form onSubmit={handleSubmit} className="space-y-3 p-4">
                {/* Title */}
                <div className="space-y-2">
                  <Label htmlFor="title">
                    Title <span className="text-destructive">*</span>
                  </Label>
                  <Input
                    id="title"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="e.g., Annual Science Fair"
                    required
                  />
                </div>

                {/* Description */}
                <div className="space-y-2">
                  <Label htmlFor="description">Description</Label>
                  <Textarea
                    id="description"
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Event description and details..."
                    rows={4}
                  />
                </div>

                {/* Date Selection */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {/* Start Date */}
                  <div className="space-y-2">
                    <Label>
                      Start Date <span className="text-destructive">*</span>
                    </Label>
                    <Popover>
                      <PopoverTrigger asChild>
                        <Button
                          variant="outline"
                          className={cn(
                            "w-full justify-start text-left font-normal",
                            !startDate && "text-muted-foreground"
                          )}
                        >
                          <CalendarIcon className="mr-2 h-4 w-4" />
                          {startDate ? format(startDate, "PPP") : "Pick a date"}
                        </Button>
                      </PopoverTrigger>
                      <PopoverContent className="w-auto p-0" side="bottom" align="start" sideOffset={4}>
                        <Calendar
                          mode="single"
                          selected={startDate}
                          onSelect={setStartDate}
                          initialFocus
                        />
                      </PopoverContent>
                    </Popover>
                  </div>

                  {/* End Date */}
                  <div className="space-y-2">
                    <Label>End Date (Optional)</Label>
                    <Popover>
                      <PopoverTrigger asChild>
                        <Button
                          variant="outline"
                          className={cn(
                            "w-full justify-start text-left font-normal",
                            !endDate && "text-muted-foreground"
                          )}
                        >
                          <CalendarIcon className="mr-2 h-4 w-4" />
                          {endDate ? format(endDate, "PPP") : "Pick a date"}
                        </Button>
                      </PopoverTrigger>
                      <PopoverContent className="w-auto p-0" side="bottom" align="start" sideOffset={4}>
                        <Calendar
                          mode="single"
                          selected={endDate}
                          onSelect={setEndDate}
                          initialFocus
                          disabled={(date) => startDate ? date < startDate : false}
                        />
                      </PopoverContent>
                    </Popover>
                  </div>
                </div>

                {/* Location */}
                <div className="space-y-2">
                  <Label htmlFor="location">Location</Label>
                  <Input
                    id="location"
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                    placeholder="e.g., Main Auditorium"
                  />
                </div>

                {/* Banner Image Upload */}
                <div className="space-y-2">
                  <Label htmlFor="banner">Event Banner (Optional)</Label>
                  <div className="space-y-2">
                    {bannerPreview ? (
                      <div className="relative">
                        <img
                          src={bannerPreview}
                          alt="Banner preview"
                          className="w-full h-48 object-cover rounded-lg border"
                        />
                        <Button
                          type="button"
                          variant="destructive"
                          size="sm"
                          onClick={removeBanner}
                          className="absolute top-2 right-2"
                        >
                          <X className="h-4 w-4" />
                        </Button>
                      </div>
                    ) : (
                      <div className="border-2 border-dashed rounded-lg p-6 text-center cursor-pointer hover:bg-muted/50 transition-colors">
                        <Input
                          id="banner"
                          type="file"
                          accept="image/jpeg,image/jpg,image/png,image/gif,image/webp"
                          onChange={handleBannerChange}
                          className="hidden"
                        />
                        <Label
                          htmlFor="banner"
                          className="cursor-pointer"
                        >
                          <Upload className="h-8 w-8 mx-auto text-muted-foreground mb-2" />
                          <div className="text-sm font-medium">
                            Click to upload banner image
                          </div>
                          <p className="text-xs text-muted-foreground mt-2">
                            JPG, PNG, GIF, or WEBP. Max size: 10MB
                          </p>
                        </Label>
                      </div>
                    )}
                  </div>
                </div>

                {/* Submit Button */}
                <div className="flex justify-end gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => {
                      resetForm();
                      setIsSheetOpen(false);
                    }}
                    disabled={isSubmitting}
                  >
                    Cancel
                  </Button>
                  <Button type="submit" disabled={isSubmitting}>
                    {isSubmitting ? (
                      <>
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        Creating...
                      </>
                    ) : (
                      <>
                        <Plus className="mr-2 h-4 w-4" />
                        Create Event
                      </>
                    )}
                  </Button>
                </div>
              </form>
            </SheetContent>
          </Sheet>
        </motion.div>

        {/* Events Grid */}
        {loading ? (
          <div className="flex items-center justify-center min-h-[400px]">
            <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
          </div>
        ) : events.length === 0 ? (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-muted/50 min-h-[400px] rounded-xl p-6 flex items-center justify-center"
          >
            <div className="text-center">
              <p className="text-muted-foreground text-lg mb-2">No events found</p>
              <p className="text-muted-foreground text-sm mb-4">
                Create your first event to get started
              </p>
              <Button onClick={() => setIsSheetOpen(true)} className="gap-2">
                <Plus className="h-4 w-4" />
                Create Event
              </Button>
            </div>
          </motion.div>
        ) : (
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6"
          >
            {events.map((event) => {
              const imageState = getEventImageState(event);
              return (
                <AnimatedHikeCard
                  key={event.id}
                  title={event.title}
                  image={imageState.type === "loaded" ? imageState.url : null}
                  imageState={imageState.type}
                  stats={[
                    {
                      icon: <CalendarIcon className="h-4 w-4" />,
                      label: formatEventDate(event.startDate),
                    },
                    ...(event.location
                      ? [
                          {
                            icon: <MapPin className="h-4 w-4" />,
                            label: event.location,
                          },
                        ]
                      : []),
                  ]}
                  description={
                    event.description ||
                    `Event scheduled for ${formatEventDate(event.startDate)}`
                  }
                  href={`/admin/events/${event.id}`}
                />
              );
            })}
          </motion.div>
        )}
      </div>
    </div>
  );
}

