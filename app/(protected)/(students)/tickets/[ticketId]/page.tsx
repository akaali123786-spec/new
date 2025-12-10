"use client";

import { useParams, useRouter } from "next/navigation";
import {
  Timeline,
  TimelineContent,
  TimelineDate,
  TimelineHeader,
  TimelineIndicator,
  TimelineItem,
  TimelineSeparator,
  TimelineTitle,
} from "@/components/ui/timeline";
import { Button } from "@/components/ui/button";
import { ArrowLeft, Plus, FileText } from "lucide-react";
import { tickets } from "../page";
import type { Ticket } from "../page";
import { Separator } from "@/components/ui/separator";

export default function TicketDetailPage() {
  const params = useParams();
  const router = useRouter();
  const ticketId = parseInt(params.ticketId as string);
  const ticket: Ticket | undefined = tickets.find((t) => t.id === ticketId);

  if (!ticket) {
    return (
      <div className="p-4 md:p-6">
        <div className="max-w-4xl mx-auto">
          <Button
            variant="ghost"
            onClick={() => router.push("/tickets")}
            className="mb-6"
          >
            <ArrowLeft className="w-4 h-4 mr-2" />
            Back to Tickets
          </Button>
          <div className="text-center py-12">
            <h1 className="text-2xl font-bold mb-2">Ticket Not Found</h1>
            <p className="text-muted-foreground">
              The ticket you're looking for doesn't exist.
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="p-4 md:p-6">
      <div className="max-w-5xl mx-auto space-y-6">
        {/* Header Navigation */}
        <div className="flex items-center justify-between">
          <Button
            variant="ghost"
            onClick={() => router.push("/tickets")}
            className="flex items-center gap-2"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to Tickets
          </Button>
          <Button
            onClick={() => router.push("/tickets?mode=create")}
            className="flex items-center gap-2"
          >
            <Plus className="w-4 h-4" />
            Create New Ticket
          </Button>
        </div>

        {/* Main Content */}
        <div className="space-y-6">
          {/* Ticket Header Card */}
          <div className=" border rounded-lg p-6">
            <div className="flex items-start justify-between mb-4">
              <div className="flex-1">
                <div className="flex items-center gap-3 mb-3">
                  <h1 className="text-2xl md:text-3xl font-bold">{ticket.title}</h1>
                  <span
                    className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold ${
                      ticket.status === "Resolved"
                        ? "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400"
                        : ticket.status === "In Progress"
                        ? "bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400"
                        : "bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-400"
                    }`}
                  >
                    {ticket.status}
                  </span>
                </div>
                <p className="text-sm text-muted-foreground">Ticket #{ticket.id}</p>
              </div>
            </div>

            <Separator className="my-4" />

            {/* Description */}
            <div>
              <h3 className="text-sm font-semibold mb-2 flex items-center gap-2">
                <FileText className="w-4 h-4" />
                Description
              </h3>
              <p className="text-sm text-muted-foreground leading-relaxed whitespace-pre-wrap">
                {ticket.description}
              </p>
            </div>
          </div>

          {/* Timeline Card */}
          <div className=" border rounded-lg p-6">
            <h2 className="text-lg font-semibold mb-6">Activity Timeline</h2>
            <Timeline defaultValue={ticket.timeline.length}>
              {ticket.timeline.map((event) => (
                <TimelineItem
                  key={event.id}
                  step={event.id}
                  className="sm:group-data-[orientation=vertical]/timeline:ms-32"
                >
                  <TimelineHeader>
                    <TimelineSeparator />
                    <TimelineDate className="sm:group-data-[orientation=vertical]/timeline:absolute sm:group-data-[orientation=vertical]/timeline:-left-32 sm:group-data-[orientation=vertical]/timeline:w-20 sm:group-data-[orientation=vertical]/timeline:text-right">
                      {event.date}
                    </TimelineDate>
                    <TimelineTitle className="sm:-mt-0.5">{event.title}</TimelineTitle>
                    <TimelineIndicator />
                  </TimelineHeader>
                  <TimelineContent>
                    <p className="text-sm text-muted-foreground mb-2">
                      {event.description}
                    </p>
                    {event.status && (
                      <span
                        className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                          event.status === "Resolved"
                            ? "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400"
                            : event.status === "In Progress"
                            ? "bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400"
                            : "bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-400"
                        }`}
                      >
                        {event.status}
                      </span>
                    )}
                  </TimelineContent>
                </TimelineItem>
              ))}
            </Timeline>
          </div>
        </div>
      </div>
    </div>
  );
}

