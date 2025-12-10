"use client";

import { useState, useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import { ArrowLeft, MapPin, Calendar, Clock, Users, Heart, ExternalLink } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/Badge";
import { toastSuccess, toastError } from "@/lib/toast-helpers";

// Helper function to format month abbreviation
const getMonthAbbr = (date: Date): string => {
  return date.toLocaleDateString('en-US', { month: 'short' }).toUpperCase();
};

export default function EventDetailPage() {
  const params = useParams();
  const router = useRouter();
  const eventId = params.id as string;
  const [event, setEvent] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [isInterested, setIsInterested] = useState(false);
  const [interestedCount, setInterestedCount] = useState(0);

  // Fetch event from API
  useEffect(() => {
    const fetchEvent = async () => {
      try {
        const response = await fetch(`/api/events/${eventId}`);
        if (response.ok) {
          const eventData = await response.json();
          setEvent(eventData);
          
          // Set initial interested count from attendees
          setInterestedCount(eventData.attendees || 0);
        } else if (response.status === 404) {
          setEvent(null);
        } else {
          console.error('Failed to fetch event');
          setEvent(null);
        }
      } catch (error) {
        console.error('Error fetching event:', error);
        setEvent(null);
      } finally {
        setLoading(false);
      }
    };

    if (eventId) {
      fetchEvent();
    }
  }, [eventId]);

  // Check if user is interested and fetch interested count
  useEffect(() => {
    const checkInterest = async () => {
      try {
        const interestResponse = await fetch(`/api/events/${eventId}/interest`);
        if (interestResponse.ok) {
          const data = await interestResponse.json();
          setIsInterested(data.isInterested);
          setInterestedCount(data.interestedCount || 0);
        }
      } catch (error) {
        console.error('Error checking interest:', error);
        // Fallback to attendees count if API fails
        if (event) {
          setInterestedCount(event.attendees || 0);
        }
      }
    };

    if (event) {
      checkInterest();
    }
  }, [event, eventId]);

  const handleInterested = async () => {
    const newInterested = !isInterested;
    
    try {
      const response = await fetch(`/api/events/${eventId}/interest`, {
        method: newInterested ? 'POST' : 'DELETE',
      });

      if (response.ok) {
        const data = await response.json();
        setIsInterested(data.isInterested);
        setInterestedCount(data.interestedCount || 0);
        
        toastSuccess(
          newInterested 
            ? "You're interested in this event!" 
            : "Removed from interested events"
        );
      } else {
        toastError("Failed to update interest");
      }
    } catch (error) {
      console.error('Error updating interest:', error);
      toastError("Failed to update interest");
    }
  };

  if (loading) {
    return (
      <div className="p-2 sm:p-4 md:p-6">
        <div className="max-w-4xl mx-auto">
          <div className="text-center py-8 sm:py-12">
            <p className="text-muted-foreground">Loading event...</p>
          </div>
        </div>
      </div>
    );
  }

  if (!event) {
    return (
      <div className="p-2 sm:p-4 md:p-6">
        <div className="max-w-4xl mx-auto">
          <Button
            variant="ghost"
            onClick={() => router.back()}
            className="mb-4 sm:mb-6"
          >
            <ArrowLeft className="w-4 h-4 mr-2" />
            Back to Events
          </Button>
          <div className="text-center py-8 sm:py-12">
            <h1 className="text-xl sm:text-2xl font-bold mb-2">Event Not Found</h1>
            <p className="text-sm sm:text-base text-muted-foreground mb-4">
              The event you're looking for doesn't exist.
            </p>
            <Button onClick={() => router.push("/events")}>
              View All Events
            </Button>
          </div>
        </div>
      </div>
    );
  }

  // Format event data for display
  const eventDate = new Date(event.date);
  const formattedDate = {
    month: getMonthAbbr(eventDate),
    day: eventDate.getDate(),
  };
  const formattedTime = event.startTime && event.endTime 
    ? `${event.startTime} - ${event.endTime}`
    : event.startTime || 'TBA';

  return (
    <div className="p-2 sm:p-4 md:p-6">
      <div className="max-w-5xl mx-auto space-y-4 sm:space-y-6">
        {/* Back Button */}
        <Button
          variant="ghost"
          onClick={() => router.back()}
          className="mb-2"
        >
          <ArrowLeft className="w-4 h-4 mr-2" />
          Back to Events
        </Button>

        {/* Header with Badge */}
        <div className="mb-3 sm:mb-4">
          <Badge variant="default" className="bg-gray-900 text-white dark:bg-gray-100 dark:text-gray-900 px-2 sm:px-3 py-1 text-xs sm:text-sm">
            {event.tag}
          </Badge>
        </div>

        {/* Title and Action Buttons */}
        <div className="flex flex-col sm:flex-row items-start justify-between gap-3 sm:gap-4 mb-4 sm:mb-6">
          <h1 className="text-2xl sm:text-3xl md:text-4xl font-bold flex-1">{event.title}</h1>
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 sm:gap-3 w-full sm:w-auto shrink-0">
            {event.registrationUrl && (
              <Button
                asChild
                size="lg"
                className="flex items-center justify-center gap-2 w-full sm:w-auto"
              >
                <a href={event.registrationUrl} target="_blank" rel="noopener noreferrer">
                  Register
                  <ExternalLink className="w-4 h-4" />
                </a>
              </Button>
            )}
            <Button
              onClick={handleInterested}
              variant={isInterested ? "default" : "outline"}
              size="lg"
              className="flex items-center justify-center gap-2 w-full sm:w-auto"
            >
              <Heart className={`w-5 h-5 ${isInterested ? "fill-current" : ""}`} />
              <span>{isInterested ? "Interested" : "I'm Interested"}</span>
            </Button>
          </div>
        </div>

        {/* Description */}
        <p className="text-base sm:text-lg text-muted-foreground mb-6 sm:mb-8">{event.description}</p>

        {/* Main Content Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-5 gap-4 sm:gap-6">
          {/* Main Content - 3 columns */}
          <div className="lg:col-span-3 space-y-4 sm:space-y-6">
            {/* Event Image - Compact */}
            <div className="relative w-full h-48 sm:h-64 rounded-lg overflow-hidden border">
              <img
                src={event.imageUrl}
                alt={event.imageAlt}
                className="w-full h-full object-cover"
              />
            </div>

            {/* Full Description */}
            <div className="space-y-2 sm:space-y-3">
              <h2 className="text-xl sm:text-2xl font-bold">About This Event</h2>
              <p className="text-sm sm:text-base text-muted-foreground leading-relaxed whitespace-pre-line">
                {event.fullDescription || event.description}
              </p>
            </div>
          </div>

          {/* Sidebar - 2 columns */}
          <div className="lg:col-span-2 space-y-3 sm:space-y-4">
            <h3 className="text-base sm:text-lg font-semibold">Event Details</h3>
            <div className="space-y-2 sm:space-y-3">
              <div className="flex items-start gap-3 p-3 sm:p-4 rounded-lg border bg-card">
                <Calendar className="w-4 h-4 sm:w-5 sm:h-5 text-muted-foreground shrink-0 mt-0.5" />
                <div>
                  <p className="text-xs sm:text-sm font-medium text-muted-foreground">Date</p>
                  <p className="text-sm sm:text-base font-semibold">
                    {formattedDate.month} {formattedDate.day}
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3 p-3 sm:p-4 rounded-lg border bg-card">
                <Clock className="w-4 h-4 sm:w-5 sm:h-5 text-muted-foreground shrink-0 mt-0.5" />
                <div>
                  <p className="text-xs sm:text-sm font-medium text-muted-foreground">Time</p>
                  <p className="text-sm sm:text-base font-semibold">{formattedTime}</p>
                </div>
              </div>

              <div className="flex items-start gap-3 p-3 sm:p-4 rounded-lg border bg-card">
                <MapPin className="w-4 h-4 sm:w-5 sm:h-5 text-muted-foreground shrink-0 mt-0.5" />
                <div>
                  <p className="text-xs sm:text-sm font-medium text-muted-foreground">Location</p>
                  <p className="text-sm sm:text-base font-semibold">{event.location}</p>
                  <p className="text-xs sm:text-sm text-muted-foreground">School Campus</p>
                </div>
              </div>

              <div className="flex items-start gap-3 p-3 sm:p-4 rounded-lg border bg-card">
                <Users className="w-4 h-4 sm:w-5 sm:h-5 text-muted-foreground shrink-0 mt-0.5" />
                <div>
                  <p className="text-xs sm:text-sm font-medium text-muted-foreground">Interested</p>
                  <p className="text-sm sm:text-base font-semibold">{interestedCount} people</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
