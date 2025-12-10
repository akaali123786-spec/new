import Link from "next/link";
import { Button } from "@/components/ui/button";
import { ArrowLeft } from "lucide-react";

export default function NotFound() {
  return (
    <div className="p-2 sm:p-4 md:p-6">
      <div className="max-w-4xl mx-auto">
        <Button
          variant="ghost"
          asChild
          className="mb-4 sm:mb-6"
        >
          <Link href="/events">
            <ArrowLeft className="w-4 h-4 mr-2" />
            Back to Events
          </Link>
        </Button>
        <div className="text-center py-8 sm:py-12">
          <h1 className="text-xl sm:text-2xl font-bold mb-2">Event Not Found</h1>
          <p className="text-sm sm:text-base text-muted-foreground mb-4">
            The event you're looking for doesn't exist.
          </p>
          <Button asChild>
            <Link href="/events">View All Events</Link>
          </Button>
        </div>
      </div>
    </div>
  );
}

