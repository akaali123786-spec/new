
import Link from 'next/link';
import { ChevronRight } from 'lucide-react';
import { ArticleCard } from '@/components/ui/card-23';

export async function EventsSection() {
  // Filter events by tag and get upcoming ones
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const dummyEvents = [
    {
    id: "1",
    title: "Event 1",
    description: "This is the first event",
    date: new Date(),
    tag: "Science & Innovation",
    imageUrl: "https://i.pravatar.cc/150?img=1",
      location: "Main Hall",
  }
  ]
  
  const eventsData = dummyEvents
    .filter((event) => {
      const eventDate = event.date instanceof Date ? event.date : new Date(event.date);
      return event.tag === 'Science & Innovation' && eventDate >= today;
    })
    .sort((a, b) => {
      const aDate = a.date instanceof Date ? a.date : new Date(a.date);
      const bDate = b.date instanceof Date ? b.date : new Date(b.date);
      return aDate.getTime() - bDate.getTime();
    })
    .slice(0, 4);

  return (
    <>
      <div className="flex items-center justify-between mb-3 md:mb-4">
        <h3 className="font-semibold text-sm md:text-base">Upcoming Events</h3>
        {eventsData.length > 0 && (
          <Link
            href="/events"
            className="flex items-center gap-1 text-xs md:text-sm text-muted-foreground hover:text-foreground transition-colors"
          >
            View All
            <ChevronRight className="h-4 w-4" />
          </Link>
        )}
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {eventsData
          .map((event) => {
            // Parse date - handle both Date objects and date strings
            const eventDate = event.date instanceof Date 
              ? event.date 
              : new Date(event.date);
            
            // Validate date is valid
            if (isNaN(eventDate.getTime())) {
              console.error('Invalid date for event:', event.id, event.date);
              return null;
            }

            return (
              <ArticleCard 
                key={event.id} 
                tag={event.tag || 'Event'}
                date={{
                  month: eventDate.toLocaleString('default', { month: 'short' }),
                  day: eventDate.getDate(),
                }}
                title={event.title}
                description={event.description}
                imageUrl={event.imageUrl}
                imageAlt={event.title}
                location={{
                  city: event.location || 'TBA',
                  country: "School Campus"
                }}
              />
            );
          })
          .filter(Boolean)}
        {eventsData.length === 0 && (
           <div className="col-span-full text-center text-muted-foreground py-8 bg-muted/30 rounded-lg">
             No upcoming events found.
           </div>
        )}
      </div>
    </>
  );
}
