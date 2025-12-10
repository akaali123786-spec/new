"use client";

import React, { useState, useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import { motion } from "framer-motion";
import {
  ArrowLeft,
  Calendar as CalendarIcon,
  MapPin,
  Loader2,
  ImageOff,
  Edit,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { format } from "date-fns";
import { toastSuccess, toastError } from "@/lib/toast-helpers";
import { getEventById } from "@/features/admin/events/queries/get-event-by-id";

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

export default function EventDetailPage() {
  const params = useParams();
  const router = useRouter();
  const eventId = params.id as string;
  
  const [event, setEvent] = useState<Event | null>(null);
  const [loading, setLoading] = useState(true);
  const [bannerUrl, setBannerUrl] = useState<string | null>(null);
  const [bannerLoading, setBannerLoading] = useState(true);

  // Fetch event details
  useEffect(() => {
    const fetchEvent = async () => {
      try {
        setLoading(true);
        const eventData = await getEventById(eventId);
        if (eventData) {
          setEvent(eventData as Event);
        } else {
          toastError("Event not found");
        }
      } catch (error) {
        console.error("Error fetching event:", error);
        toastError("Failed to load event");
      } finally {
        setLoading(false);
      }
    };

    if (eventId) {
      fetchEvent();
    }
  }, [eventId]);

  // Fetch banner image URL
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
          setBannerUrl(data.url);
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

  // Format date for display (date only, no time)
  const formatEventDate = (date: Date) => {
    return format(date, "EEEE, MMMM d, yyyy");
  };

  // Format date range (dates only)
  const formatDateRange = () => {
    if (!event) return "";
    
    const startDate = formatEventDate(event.startDate);
    
    if (event.endDate) {
      const endDate = formatEventDate(event.endDate);
      
      // Check if same day
      if (format(event.startDate, "yyyy-MM-dd") === format(event.endDate, "yyyy-MM-dd")) {
        return startDate;
      }
      
      return `${startDate} to ${endDate}`;
    }
    
    return startDate;
  };

  // Check if event is past (compare dates only, not times)
  const isEventPast = () => {
    if (!event) return false;
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const startDate = new Date(event.startDate);
    startDate.setHours(0, 0, 0, 0);
    return startDate < today;
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-muted/5 dark:bg-background font-sans">
        <div className="p-6 md:p-8 max-w-6xl mx-auto">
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
        <div className="p-6 md:p-8 max-w-6xl mx-auto">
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
      <div className="p-6 md:p-8 max-w-6xl mx-auto space-y-6">
        {/* Header Navigation */}
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex items-center justify-between"
        >
          <Button
            variant="ghost"
            onClick={() => router.push("/admin/events")}
            className="flex items-center gap-2"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to Events
          </Button>
          <Button
            variant="outline"
            onClick={() => router.push(`/admin/events/${eventId}/edit`)}
            className="flex items-center gap-2"
          >
            <Edit className="w-4 h-4" />
            Edit Event
          </Button>
        </motion.div>

        {/* Banner Image */}
        {event.s3Key && (
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.1 }}
            className="relative w-full h-64 md:h-96 rounded-xl overflow-hidden border shadow-lg"
          >
            {bannerLoading ? (
              <div className="flex items-center justify-center h-full bg-muted">
                <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
              </div>
            ) : bannerUrl ? (
              <img
                src={bannerUrl}
                alt={event.title}
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="flex flex-col items-center justify-center h-full bg-muted text-muted-foreground">
                <ImageOff className="h-12 w-12 mb-2" />
                <span className="text-sm">No image found</span>
              </div>
            )}
          </motion.div>
        )}

        {/* Event Details Card */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="bg-card border rounded-xl p-6 md:p-8 shadow-sm"
        >
          {/* Title */}
          <div className="mb-6">
            <h1 className="text-3xl md:text-4xl font-bold mb-2">{event.title}</h1>
            <div className="flex flex-wrap items-center gap-4 text-sm text-muted-foreground">
              <span>Created {format(event.createdAt, "MMM d, yyyy")}</span>
              {event.updatedAt.getTime() !== event.createdAt.getTime() && (
                <span>Updated {format(event.updatedAt, "MMM d, yyyy")}</span>
              )}
            </div>
          </div>

          <Separator className="my-6" />

          {/* Event Information Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
            {/* Start Date */}
            <div className="flex items-start gap-3">
              <div className="p-2 rounded-lg bg-primary/10 text-primary">
                <CalendarIcon className="h-5 w-5" />
              </div>
              <div>
                <p className="text-sm font-medium text-muted-foreground mb-1">Start Date</p>
                <p className="text-base font-semibold">{formatEventDate(event.startDate)}</p>
              </div>
            </div>

            {/* End Date */}
            {event.endDate && (
              <div className="flex items-start gap-3">
                <div className="p-2 rounded-lg bg-primary/10 text-primary">
                  <CalendarIcon className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-sm font-medium text-muted-foreground mb-1">End Date</p>
                  <p className="text-base font-semibold">{formatEventDate(event.endDate)}</p>
                </div>
              </div>
            )}

            {/* Location */}
            {event.location && (
              <div className="flex items-start gap-3">
                <div className="p-2 rounded-lg bg-primary/10 text-primary">
                  <MapPin className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-sm font-medium text-muted-foreground mb-1">Location</p>
                  <p className="text-base font-semibold">{event.location}</p>
                </div>
              </div>
            )}

            {/* Event Date Range */}
            {event.endDate && (
              <div className="flex items-start gap-3">
                <div className="p-2 rounded-lg bg-primary/10 text-primary">
                  <CalendarIcon className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-sm font-medium text-muted-foreground mb-1">Date Range</p>
                  <p className="text-base font-semibold">
                    {formatDateRange()}
                  </p>
                </div>
              </div>
            )}
          </div>

          <Separator className="my-6" />

          {/* Description */}
          <div>
            <h2 className="text-xl font-semibold mb-4">Description</h2>
            {event.description ? (
              <div className="prose prose-sm dark:prose-invert max-w-none">
                <p className="text-muted-foreground whitespace-pre-wrap leading-relaxed">
                  {event.description}
                </p>
              </div>
            ) : (
              <p className="text-muted-foreground italic">No description provided.</p>
            )}
          </div>
        </motion.div>

        {/* Additional Information */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="bg-card border rounded-xl p-6 shadow-sm"
        >
          <h2 className="text-xl font-semibold mb-4">Event Information</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <p className="text-sm font-medium text-muted-foreground mb-1">Event ID</p>
              <p className="text-sm font-mono">{event.id}</p>
            </div>
            <div>
              <p className="text-sm font-medium text-muted-foreground mb-1">Status</p>
              <Badge variant="outline" className="mt-1">
                {isEventPast() ? "Past" : "Upcoming"}
              </Badge>
            </div>
          </div>
        </motion.div>
      </div>
    </div>
  );
}

