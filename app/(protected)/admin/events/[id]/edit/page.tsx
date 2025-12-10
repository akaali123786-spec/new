"use client";

import React, { useState, useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import { motion } from "framer-motion";
import {
  ArrowLeft,
  Calendar as CalendarIcon,
  Loader2,
  Upload,
  X,
  Save,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { format } from "date-fns";
import { toastSuccess, toastError } from "@/lib/toast-helpers";
import { getEventById } from "@/features/admin/events/queries/get-event-by-id";
import { updateEvent } from "@/features/admin/events/mutations/update-event";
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

export default function EditEventPage() {
  const params = useParams();
  const router = useRouter();
  const eventId = params.id as string;

  const [event, setEvent] = useState<Event | null>(null);
  const [loading, setLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [bannerFile, setBannerFile] = useState<File | null>(null);
  const [bannerPreview, setBannerPreview] = useState<string | null>(null);
  const [existingBannerUrl, setExistingBannerUrl] = useState<string | null>(null);
  const [bannerLoading, setBannerLoading] = useState(true);
  const [removeBanner, setRemoveBanner] = useState(false);

  // Form state
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [startDate, setStartDate] = useState<Date | undefined>(undefined);
  const [endDate, setEndDate] = useState<Date | undefined>(undefined);
  const [location, setLocation] = useState("");

  // Fetch event details
  useEffect(() => {
    const fetchEvent = async () => {
      try {
        setLoading(true);
        const eventData = await getEventById(eventId);
        if (eventData) {
          const eventObj = eventData as Event;
          setEvent(eventObj);
          
          // Pre-fill form with existing data
          setTitle(eventObj.title);
          setDescription(eventObj.description || "");
          
          // Handle date conversion (Prisma dates may be Date objects or strings)
          const startDateValue = eventObj.startDate instanceof Date 
            ? eventObj.startDate 
            : typeof eventObj.startDate === 'string' 
              ? new Date(eventObj.startDate) 
              : new Date(eventObj.startDate);
          setStartDate(startDateValue);
          
          if (eventObj.endDate) {
            const endDateValue = eventObj.endDate instanceof Date 
              ? eventObj.endDate 
              : typeof eventObj.endDate === 'string' 
                ? new Date(eventObj.endDate) 
                : new Date(eventObj.endDate);
            setEndDate(endDateValue);
          }
          
          setLocation(eventObj.location || "");
        } else {
          toastError("Event not found");
          router.push("/admin/events");
        }
      } catch (error) {
        console.error("Error fetching event:", error);
        toastError("Failed to load event");
        router.push("/admin/events");
      } finally {
        setLoading(false);
      }
    };

    if (eventId) {
      fetchEvent();
    }
  }, [eventId, router]);

  // Fetch existing banner image URL
  useEffect(() => {
    const fetchBannerUrl = async () => {
      if (!event?.s3Key) {
        setBannerLoading(false);
        return;
      }

      try {
        setBannerLoading(true);
        const response = await fetch(`/api/events/${eventId}/banner`);
        if (response.ok) {
          const data = await response.json();
          setExistingBannerUrl(data.url);
          setBannerPreview(data.url);
        }
      } catch (error) {
        console.error("Error fetching banner URL:", error);
      } finally {
        setBannerLoading(false);
      }
    };

    if (event) {
      fetchBannerUrl();
    }
  }, [event, eventId]);

  // Handle banner file selection
  const handleBannerChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      // Validate image type
      if (!file.type.startsWith("image/")) {
        toastError("Please select an image file (JPG, PNG, GIF, or WEBP)");
        return;
      }

      setBannerFile(file);
      setRemoveBanner(false); // If uploading new file, don't remove banner

      // Create preview
      const reader = new FileReader();
      reader.onloadend = () => {
        setBannerPreview(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  // Remove banner
  const handleRemoveBanner = () => {
    setBannerFile(null);
    setBannerPreview(null);
    setRemoveBanner(true);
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

      const result = await updateEvent({
        eventId,
        title: title.trim(),
        description: description.trim() || undefined,
        startDate,
        endDate: endDate || undefined,
        location: location.trim() || undefined,
        bannerFile: bannerFile || undefined,
        removeBanner,
      });

      if (result.ok) {
        toastSuccess("Event updated successfully");
        router.push(`/admin/events/${eventId}`);
      } else {
        toastError(result.message || "Failed to update event");
      }
    } catch (error) {
      console.error("Error updating event:", error);
      toastError("An error occurred while updating the event");
    } finally {
      setIsSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-muted/5 dark:bg-background font-sans">
        <div className="p-6 md:p-8 max-w-4xl mx-auto">
          <div className="flex items-center justify-center min-h-[400px]">
            <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
          </div>
        </div>
      </div>
    );
  }

  if (!event) {
    return (
      <div className="min-h-screen bg-muted/5 dark:bg-background font-sans">
        <div className="p-6 md:p-8 max-w-4xl mx-auto">
          <Button
            variant="ghost"
            onClick={() => router.push("/admin/events")}
            className="mb-6"
          >
            <ArrowLeft className="w-4 h-4 mr-2" />
            Back to Events
          </Button>
          <div className="text-center py-12">
            <h1 className="text-2xl font-bold mb-2">Event Not Found</h1>
            <p className="text-muted-foreground">
              The event you're looking for doesn't exist.
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-muted/5 dark:bg-background font-sans">
      <div className="p-6 md:p-8 max-w-4xl mx-auto space-y-6">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex items-center justify-between"
        >
          <div>
            <h1 className="text-3xl font-bold">Edit Event</h1>
            <p className="text-muted-foreground mt-1">
              Update event details and information
            </p>
          </div>
          <Button
            variant="ghost"
            onClick={() => router.push(`/admin/events/${eventId}`)}
            className="flex items-center gap-2"
          >
            <ArrowLeft className="w-4 h-4" />
            Cancel
          </Button>
        </motion.div>

        {/* Form */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="bg-card border rounded-xl p-6 md:p-8 shadow-sm"
        >
          <form onSubmit={handleSubmit} className="space-y-6">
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
              <Label htmlFor="banner">Event Banner</Label>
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
                      onClick={handleRemoveBanner}
                      className="absolute top-2 right-2"
                    >
                      <X className="h-4 w-4" />
                    </Button>
                  </div>
                ) : (
                  <div className="border-2 border-dashed rounded-lg p-6 text-center">
                    <Upload className="h-8 w-8 mx-auto text-muted-foreground mb-2" />
                    <Label
                      htmlFor="banner"
                      className="cursor-pointer text-sm font-medium"
                    >
                      Click to upload banner image
                    </Label>
                    <Input
                      id="banner"
                      type="file"
                      accept="image/jpeg,image/jpg,image/png,image/gif,image/webp"
                      onChange={handleBannerChange}
                      className="hidden"
                    />
                    <p className="text-xs text-muted-foreground mt-2">
                      JPG, PNG, GIF, or WEBP. Max size: 10MB
                    </p>
                  </div>
                )}
                {!bannerPreview && (
                  <Input
                    id="banner"
                    type="file"
                    accept="image/jpeg,image/jpg,image/png,image/gif,image/webp"
                    onChange={handleBannerChange}
                    className="cursor-pointer"
                  />
                )}
              </div>
              {bannerLoading && !bannerPreview && (
                <div className="flex items-center justify-center py-4">
                  <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />
                </div>
              )}
            </div>

            {/* Submit Buttons */}
            <div className="flex justify-end gap-2 pt-4">
              <Button
                type="button"
                variant="outline"
                onClick={() => router.push(`/admin/events/${eventId}`)}
                disabled={isSubmitting}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={isSubmitting}>
                {isSubmitting ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Updating...
                  </>
                ) : (
                  <>
                    <Save className="mr-2 h-4 w-4" />
                    Update Event
                  </>
                )}
              </Button>
            </div>
          </form>
        </motion.div>
      </div>
    </div>
  );
}

