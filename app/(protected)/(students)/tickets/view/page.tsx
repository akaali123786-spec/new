"use client";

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
import { Plus } from "lucide-react";
import Link from "next/link";

// Sample ticket data - in a real app, this would come from an API
const tickets = [
  {
    id: 1,
    date: "Mar 15, 2024",
    title: "WiFi Connection Issue",
    description:
      "Unable to connect to school WiFi network. Tried multiple devices and locations. Network name appears but connection fails.",
    status: "Resolved",
  },
  {
    id: 2,
    date: "Mar 22, 2024",
    title: "Library Book Renewal Request",
    description:
      "Request to renew 'Introduction to Computer Science' book for another 2 weeks. Current due date is approaching.",
    status: "In Progress",
  },
  {
    id: 3,
    date: "Apr 5, 2024",
    title: "Classroom Projector Not Working",
    description:
      "Projector in Room 201 is not displaying properly. Screen shows distorted colors and flickering. Reported during morning class.",
    status: "Open",
  },
  {
    id: 4,
    date: "Apr 19, 2024",
    title: "Student ID Card Replacement",
    description:
      "Lost student ID card. Need replacement for library access and building entry. Requesting expedited processing.",
    status: "Open",
  },
];

export default function ViewTicketsPage() {
  return (
    <div className="container mx-auto py-6 px-4 max-w-4xl">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold mb-2">My Tickets</h1>
          <p className="text-muted-foreground">
            Track the status of your support tickets
          </p>
        </div>
        <Button asChild>
          <Link href="/tickets" className="flex items-center gap-2">
            <Plus className="w-4 h-4" />
            Create New Ticket
          </Link>
        </Button>
      </div>

      <div className="bg-card border rounded-lg p-6">
        <Timeline defaultValue={tickets.length}>
          {tickets.map((ticket) => (
            <TimelineItem
              key={ticket.id}
              step={ticket.id}
              className="sm:group-data-[orientation=vertical]/timeline:ms-32"
            >
              <TimelineHeader>
                <TimelineSeparator />
                <TimelineDate className="sm:group-data-[orientation=vertical]/timeline:absolute sm:group-data-[orientation=vertical]/timeline:-left-32 sm:group-data-[orientation=vertical]/timeline:w-20 sm:group-data-[orientation=vertical]/timeline:text-right">
                  {ticket.date}
                </TimelineDate>
                <TimelineTitle className="sm:-mt-0.5">{ticket.title}</TimelineTitle>
                <TimelineIndicator />
              </TimelineHeader>
              <TimelineContent>
                <p className="text-sm text-muted-foreground mb-2">
                  {ticket.description}
                </p>
                <span
                  className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                    ticket.status === "Resolved"
                      ? "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400"
                      : ticket.status === "In Progress"
                      ? "bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400"
                      : "bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-400"
                  }`}
                >
                  {ticket.status}
                </span>
              </TimelineContent>
            </TimelineItem>
          ))}
        </Timeline>
      </div>
    </div>
  );
}

