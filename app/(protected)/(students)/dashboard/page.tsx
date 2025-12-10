import { Suspense } from "react";
import { Prose } from '@/components/Prose';
import { AlertTriangle } from 'lucide-react';
import { UserWelcome } from "./_components/UserWelcome";
import { AnnouncementsSection } from "./_components/AnnouncementsSection";
import { EventsSection } from "./_components/EventsSection";
import { TimetableSection } from "./_components/TimetableSection";
import { 
  AnnouncementsSkeleton, 
  EventsSkeleton, 
  TimetableSkeleton 
} from "./_components/loading-skeletons";

// Ensure this page is dynamic since data changes frequently
export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  return (
    <Prose className="aeonik">
      {/* Welcome Heading - loads immediately with Suspense */}
      <Suspense fallback={
        <div className="mb-6">
          <div className="h-9 w-64 bg-muted rounded animate-pulse mb-2" />
          <div className="h-5 w-96 bg-muted rounded animate-pulse" />
        </div>
      }>
        <UserWelcome />
      </Suspense>

      

      {/* Announcements Section - streams in */}
      <div className="mb-8">
        <h3 className="font-semibold text-sm md:text-base mb-3 md:mb-4">Notice Board & Announcements</h3>
        <Suspense fallback={<AnnouncementsSkeleton />}>
          <AnnouncementsSection />
        </Suspense>
      </div>

      {/* Main Content Grid */}
      <div className="space-y-8">
        {/* Timetable Section - streams in */}
        <div>
          <h3 className="font-semibold text-sm md:text-base mb-3 md:mb-4">Today's Timetable</h3>
          <Suspense fallback={<TimetableSkeleton />}>
            <TimetableSection />
          </Suspense>
        </div>

        {/* Events Section - streams in */}
        <div>
          <Suspense fallback={<EventsSkeleton />}>
            <EventsSection />
          </Suspense>
        </div>
      </div>
    </Prose>
  );
}