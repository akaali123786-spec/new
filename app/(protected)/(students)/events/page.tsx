"use client";

import { useState, useMemo, useEffect } from "react";
import { useRouter } from "next/navigation";
import { ArticleCard, ArticleCardProps } from "@/components/ui/card-23";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Search, Filter } from "lucide-react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

// Helper function to format month abbreviation
const getMonthAbbr = (date: Date): string => {
  return date.toLocaleDateString('en-US', { month: 'short' }).toUpperCase();
};

export default function EventsPage() {
  const router = useRouter();
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedTag, setSelectedTag] = useState<string>("all");
  const [events, setEvents] = useState<(ArticleCardProps & { id: string })[]>([]);
  const [loading, setLoading] = useState(true);

  // Fetch events from API
  useEffect(() => {
    const fetchEvents = async () => {
      try {
        const response = await fetch('/api/events');
        if (response.ok) {
          const eventsData = await response.json();
          const formattedEvents = eventsData.map((event: any) => {
            const eventDate = new Date(event.date);
            return {
              id: event.id,
              tag: event.tag,
              date: {
                month: getMonthAbbr(eventDate),
                day: eventDate.getDate(),
              },
              title: event.title,
              description: event.description,
              imageUrl: event.imageUrl,
              imageAlt: `${event.title} event`,
              location: {
                city: event.location,
                country: 'School Campus',
              },
            };
          });
          setEvents(formattedEvents);
        } else {
          console.error('Failed to fetch events');
          setEvents([]);
        }
      } catch (error) {
        console.error('Error fetching events:', error);
        setEvents([]);
      } finally {
        setLoading(false);
      }
    };

    fetchEvents();
  }, []);

  // Get unique tags for filter
  const uniqueTags = useMemo(() => {
    return Array.from(new Set(events.map(event => event.tag)));
  }, [events]);

  // Filter events based on search and tag
  const filteredEvents = useMemo(() => {
    return events.filter((event) => {
      const matchesSearch =
        searchQuery === "" ||
        event.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        event.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
        event.location.city.toLowerCase().includes(searchQuery.toLowerCase());

      const matchesTag = selectedTag === "all" || event.tag === selectedTag;

      return matchesSearch && matchesTag;
    });
  }, [searchQuery, selectedTag, events]);

  return (
    <div className="p-2 sm:p-4 md:p-6 space-y-4 sm:space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold mb-2">Upcoming Events</h1>
        <p className="text-sm sm:text-base text-muted-foreground">
          Stay updated with school events, activities, and important dates
        </p>
      </div>

      {/* Search and Filter */}
      <div className="flex flex-col sm:flex-row gap-2 sm:gap-4">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            type="text"
            placeholder="Search events..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-10"
          />
        </div>
        <Select value={selectedTag} onValueChange={setSelectedTag}>
          <SelectTrigger className="w-full sm:w-[200px]">
            <Filter className="mr-2 h-4 w-4" />
            <SelectValue placeholder="Filter by category" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Categories</SelectItem>
            {uniqueTags.map((tag) => (
              <SelectItem key={tag} value={tag}>
                {tag}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {/* Events Grid */}
      {loading ? (
        <div className="bg-muted/50 min-h-[300px] sm:min-h-[400px] rounded-xl p-4 sm:p-6 flex items-center justify-center">
          <div className="text-center">
            <p className="text-muted-foreground text-base sm:text-lg">Loading events...</p>
          </div>
        </div>
      ) : filteredEvents.length > 0 ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3 sm:gap-4 md:gap-6">
          {filteredEvents.map((event) => (
            <div
              key={event.id}
              onClick={() => router.push(`/events/${event.id}`)}
              className="cursor-pointer"
            >
              <ArticleCard {...event} />
            </div>
          ))}
        </div>
      ) : (
        <div className="bg-muted/50 min-h-[300px] sm:min-h-[400px] rounded-xl p-4 sm:p-6 flex items-center justify-center">
          <div className="text-center">
            <p className="text-muted-foreground text-base sm:text-lg mb-2">No events found</p>
            <p className="text-muted-foreground text-xs sm:text-sm">
              Try adjusting your search or filter criteria
            </p>
          </div>
        </div>
      )}

      {/* Results count */}
      {!loading && filteredEvents.length > 0 && (
        <div className="text-xs sm:text-sm text-muted-foreground text-center">
          Showing {filteredEvents.length} of {events.length} events
        </div>
      )}
    </div>
  );
}

