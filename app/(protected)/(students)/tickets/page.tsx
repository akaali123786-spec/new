"use client";

import { useState } from "react";
import {
  Stepper,
  StepperDescription,
  StepperIndicator,
  StepperItem,
  StepperSeparator,
  StepperTitle,
  StepperTrigger,
} from "@/components/ui/stepper";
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
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { ArrowLeft, ArrowRight, CheckCircle2, Plus, Eye, ChevronRight } from "lucide-react";
import { toastSuccess, toastError } from "@/lib/toast-helpers";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

const steps = [
  {
    step: 1,
    title: "Ticket Type",
    description: "Select the type of ticket",
  },
  {
    step: 2,
    title: "Details",
    description: "Provide ticket details",
  },
  {
    step: 3,
    title: "Review & Submit",
    description: "Review and submit your ticket",
  },
];

const ticketTypes = [
  {
    value: "technical",
    label: "Technical Issue",
    description: "Problems with systems, software, or devices",
    subOptions: [
      "Computer/Laptop not working",
      "Internet/WiFi connectivity issues",
      "Software installation problems",
      "Email account issues",
      "Password reset needed",
      "Other technical issue",
    ],
  },
  {
    value: "academic",
    label: "Academic Inquiry",
    description: "Questions about courses, grades, or assignments",
    subOptions: [
      "Course registration",
      "Grade inquiry",
      "Assignment submission",
      "Exam schedule",
      "Academic transcript",
      "Other academic matter",
    ],
  },
  {
    value: "administrative",
    label: "Administrative",
    description: "Enrollment, fees, documents, or general admin",
    subOptions: [
      "Enrollment/Registration",
      "Fee payment inquiry",
      "Document request",
      "ID card issue",
      "Schedule change",
      "Other administrative matter",
    ],
  },
  {
    value: "facilities",
    label: "Facilities",
    description: "Building, room, or equipment issues",
    subOptions: [
      "Room booking",
      "Equipment maintenance",
      "Building repair needed",
      "HVAC issues",
      "Cleaning request",
      "Other facility issue",
    ],
  },
  {
    value: "other",
    label: "Other",
    description: "Any other inquiries or issues",
    subOptions: [
      "General inquiry",
      "Complaint",
      "Suggestion",
      "Feedback",
      "Other",
    ],
  },
];

// Sample ticket data - in a real app, this would come from an API
export interface TicketTimelineEvent {
  id: number;
  date: string;
  title: string;
  description: string;
  status?: string;
}

export interface Ticket {
  id: number;
  date: string;
  title: string;
  description: string;
  status: "Open" | "In Progress" | "Resolved" | "Closed";
  type: string;
  subOption: string;
  subject: string;
  timeline: TicketTimelineEvent[];
}

export const tickets: Ticket[] = [
  {
    id: 1,
    date: "Mar 15, 2024",
    title: "WiFi Connection Issue",
    description:
      "Unable to connect to school WiFi network. Tried multiple devices and locations. Network name appears but connection fails.",
    status: "Resolved",
    type: "Technical Issue",
    subOption: "Internet/WiFi connectivity issues",
    subject: "WiFi Connection Problem in Library",
    timeline: [
      {
        id: 1,
        date: "Mar 15, 2024",
        title: "Ticket Created",
        description: "Ticket submitted for WiFi connectivity issues in the library area.",
        status: "Open",
      },
      {
        id: 2,
        date: "Mar 16, 2024",
        title: "Under Review",
        description: "IT department has been notified and is investigating the issue.",
        status: "In Progress",
      },
      {
        id: 3,
        date: "Mar 17, 2024",
        title: "Issue Identified",
        description: "Router configuration issue detected. Maintenance team scheduled for repair.",
        status: "In Progress",
      },
      {
        id: 4,
        date: "Mar 18, 2024",
        title: "Resolved",
        description: "Router has been reconfigured and tested. WiFi connection is now working properly.",
        status: "Resolved",
      },
    ],
  },
  {
    id: 2,
    date: "Mar 22, 2024",
    title: "Library Book Renewal Request",
    description:
      "Request to renew 'Introduction to Computer Science' book for another 2 weeks. Current due date is approaching.",
    status: "In Progress",
    type: "Academic Inquiry",
    subOption: "Other academic matter",
    subject: "Book Renewal Request",
    timeline: [
      {
        id: 1,
        date: "Mar 22, 2024",
        title: "Ticket Created",
        description: "Request submitted for book renewal.",
        status: "Open",
      },
      {
        id: 2,
        date: "Mar 23, 2024",
        title: "Under Review",
        description: "Library staff is reviewing the renewal request.",
        status: "In Progress",
      },
      {
        id: 3,
        date: "Mar 24, 2024",
        title: "Processing",
        description: "Renewal request is being processed. You will receive confirmation shortly.",
        status: "In Progress",
      },
    ],
  },
  {
    id: 3,
    date: "Apr 5, 2024",
    title: "Classroom Projector Not Working",
    description:
      "Projector in Room 201 is not displaying properly. Screen shows distorted colors and flickering. Reported during morning class.",
    status: "Open",
    type: "Facilities",
    subOption: "Equipment maintenance",
    subject: "Projector Malfunction in Room 201",
    timeline: [
      {
        id: 1,
        date: "Apr 5, 2024",
        title: "Ticket Created",
        description: "Issue reported for projector in Room 201.",
        status: "Open",
      },
    ],
  },
  {
    id: 4,
    date: "Apr 19, 2024",
    title: "Student ID Card Replacement",
    description:
      "Lost student ID card. Need replacement for library access and building entry. Requesting expedited processing.",
    status: "Open",
    type: "Administrative",
    subOption: "ID card issue",
    subject: "Lost ID Card - Replacement Needed",
    timeline: [
      {
        id: 1,
        date: "Apr 19, 2024",
        title: "Ticket Created",
        description: "Replacement request submitted for lost student ID card.",
        status: "Open",
      },
    ],
  },
];

export default function TicketsPage() {
  const router = useRouter();
  const [viewMode, setViewMode] = useState<"create" | "view" | null>(null);
  const [currentStep, setCurrentStep] = useState(1);
  const [formData, setFormData] = useState({
    ticketType: "",
    subOption: "",
    subject: "",
    description: "",
    phone: "",
  });

  const handleNext = () => {
    if (currentStep === 1) {
      if (!formData.ticketType) {
        toastError("Please select a ticket type");
        return;
      }
      if (!formData.subOption) {
        toastError("Please select a sub-option");
        return;
      }
    } else if (currentStep === 2) {
      if (!formData.subject || !formData.description) {
        toastError("Please fill in all required fields");
        return;
      }
    }
    
    if (currentStep < steps.length) {
      setCurrentStep(currentStep + 1);
    }
  };

  const handleBack = () => {
    if (currentStep > 1) {
      setCurrentStep(currentStep - 1);
    }
  };

  const handleSubmit = () => {
    toastSuccess("Ticket submitted successfully!");
    // Reset form
    setFormData({
      ticketType: "",
      subOption: "",
      subject: "",
      description: "",
      phone: "",
    });
    setCurrentStep(1);
  };

  const updateFormData = (field: string, value: any) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
  };

  // Show selection screen if no mode is selected
  if (viewMode === null) {
    return (
      <div className="p-4 md:p-6 space-y-8">
        {/* Header */}
        <div>
          <h1 className="text-3xl font-bold mb-2">Tickets</h1>
          <p className="text-muted-foreground">
            Submit and track support tickets for any issues or inquiries
          </p>
        </div>

        {/* Selection Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 max-w-3xl">
          <button
            onClick={() => setViewMode("create")}
            className="border border-border rounded-lg p-6 bg-card hover:border-foreground/20 transition-colors text-left"
          >
            <div className="flex items-center gap-4">
              <div className="h-12 w-12 rounded-lg bg-indigo-100 dark:bg-indigo-900/30 flex items-center justify-center flex-shrink-0">
                <Plus className="h-6 w-6 text-indigo-600 dark:text-indigo-400" />
              </div>
              <div>
                <h3 className="text-xl font-semibold mb-1">Create Ticket</h3>
                <p className="text-sm text-muted-foreground">
                  Submit a new support ticket for any issues or inquiries
                </p>
              </div>
            </div>
          </button>

          <button
            onClick={() => setViewMode("view")}
            className="border border-border rounded-lg p-6 bg-card hover:border-foreground/20 transition-colors text-left"
          >
            <div className="flex items-center gap-4">
              <div className="h-12 w-12 rounded-lg bg-orange-100 dark:bg-orange-900/30 flex items-center justify-center flex-shrink-0">
                <Eye className="h-6 w-6 text-orange-600 dark:text-orange-400" />
              </div>
              <div>
                <h3 className="text-xl font-semibold mb-1">View Tickets</h3>
                <p className="text-sm text-muted-foreground">
                  Track the status of your existing support tickets
                </p>
              </div>
            </div>
          </button>
        </div>
      </div>
    );
  }

  // Show View Tickets
  if (viewMode === "view") {
    return (
      <div className="p-4 md:p-6 space-y-8">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold mb-2">My Tickets</h1>
            <p className="text-muted-foreground">
              Track the status of your support tickets
            </p>
          </div>
          <Button
            variant="outline"
            onClick={() => setViewMode("create")}
            className="flex items-center gap-2"
          >
            <Plus className="w-4 h-4" />
            Create New Ticket
          </Button>
        </div>

        <div className="bg-card border rounded-lg">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Ticket ID</TableHead>
                <TableHead className="w-[400px] max-w-[400px]">Subject</TableHead>
                <TableHead>Type</TableHead>
                <TableHead>Date</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Action</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {tickets.map((ticket) => (
                <TableRow 
                  key={ticket.id} 
                  className="cursor-pointer hover:bg-muted/50"
                  onClick={() => router.push(`/tickets/${ticket.id}`)}
                >
                  <TableCell className="font-medium">#{ticket.id}</TableCell>
                  <TableCell className="w-[200px] max-w-[200px]">
                    <div className="truncate">
                      <div className="font-medium truncate">{ticket.title}</div>
                      <div className="text-sm text-muted-foreground truncate">
                        {ticket.description}
                      </div>
                    </div>
                  </TableCell>
                  <TableCell>{ticket.type}</TableCell>
                  <TableCell>{ticket.date}</TableCell>
                  <TableCell>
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
                  </TableCell>
                  <TableCell className="text-right" onClick={(e) => e.stopPropagation()}>
                    <Link href={`/tickets/${ticket.id}`}>
                      <Button variant="ghost" size="sm" className="flex items-center gap-1">
                        View Details
                        <ChevronRight className="w-4 h-4" />
                      </Button>
                    </Link>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </div>
    );
  }

  // Show Create Ticket Form
  return (
    <div className="p-4 md:p-6 space-y-8">
      {/* Header */}
      <div className="flex items-center justify-between">
      <div>
          <h1 className="text-3xl font-bold mb-2">Submit a Ticket</h1>
        <p className="text-muted-foreground">
          Submit and track support tickets for any issues or inquiries
        </p>
      </div>
        <Button
          variant="outline"
          onClick={() => setViewMode("view")}
          className="flex items-center gap-2"
        >
          <Eye className="w-4 h-4" />
          View Tickets
        </Button>
      </div>

      {/* Main Layout: Stepper on left, Form on right */}
      <div className="flex flex-col lg:flex-row gap-6 items-start lg:items-center">
        {/* Horizontal Stepper - Mobile */}
        <div className="w-full lg:hidden">
          <Stepper value={currentStep} orientation="horizontal">
            {steps.map(({ step, title, description }) => (
              <StepperItem
                key={step}
                step={step}
                className="relative flex-1 flex-col"
              >
                <StepperTrigger className="flex-col gap-3 rounded">
                  <StepperIndicator />
                  <div className="space-y-0.5 px-2">
                    <StepperTitle>{title}</StepperTitle>
                    <StepperDescription className="max-sm:hidden">
                      {description}
                    </StepperDescription>
                  </div>
                </StepperTrigger>
              </StepperItem>
            ))}
          </Stepper>
        </div>

        {/* Vertical Stepper - Desktop */}
        <div className="hidden lg:block w-auto lg:min-w-[200px] flex-shrink-0">
          <Stepper value={currentStep} orientation="vertical">
            {steps.map(({ step, title, description }) => (
              <StepperItem
                key={step}
                step={step}
                className="relative items-start not-last:flex-1"
              >
                <StepperTrigger className="items-start rounded pb-20 last:pb-0">
                  <StepperIndicator />
                  <div className="mt-0.5 space-y-0.5 px-2 text-left">
                    <StepperTitle>{title}</StepperTitle>
                    <StepperDescription>{description}</StepperDescription>
                  </div>
                </StepperTrigger>
                {step < steps.length && (
                  <StepperSeparator className="absolute inset-y-0 top-[calc(1.5rem+0.125rem)] left-3 -order-1 m-0 -translate-x-1/2 group-data-[orientation=horizontal]/stepper:w-[calc(100%-1.5rem-0.25rem)] group-data-[orientation=horizontal]/stepper:flex-none group-data-[orientation=vertical]/stepper:h-[calc(100%-1.5rem-0.25rem)]" />
                )}
              </StepperItem>
            ))}
          </Stepper>
        </div>

        {/* Form Content - Right Side */}
        <div className="flex-1 w-full">
          <div className=" border rounded-lg p-4 md:p-6 space-y-4">
            {/* Step 1: Ticket Type */}
            {currentStep === 1 && (
              <div className="space-y-4">
                <div>
                  <h2 className="text-xl font-semibold mb-1">Select Ticket Type</h2>
                  <p className="text-sm text-muted-foreground">
                    Choose the category that best describes your issue
                  </p>
                </div>

                <RadioGroup
                  value={formData.ticketType}
                  onValueChange={(value) => {
                    updateFormData("ticketType", value);
                    updateFormData("subOption", ""); // Reset sub-option when type changes
                  }}
                  className="space-y-2"
                >
                  {ticketTypes.map((type) => (
                    <div
                      key={type.value}
                      className="flex items-start space-x-3 p-3 rounded-lg border hover:bg-muted/50 transition-colors cursor-pointer"
                    >
                      <RadioGroupItem
                        value={type.value}
                        id={type.value}
                        className="mt-1"
                      />
                      <Label
                        htmlFor={type.value}
                        className="flex-1 cursor-pointer space-y-1"
                      >
                        <div className="font-semibold">{type.label}</div>
                        <div className="text-sm text-muted-foreground">
                          {type.description}
                        </div>
                      </Label>
                    </div>
                  ))}
                </RadioGroup>

                {formData.ticketType && (
                  <div className="space-y-4 pt-4 border-t">
                    <div>
                      <Label htmlFor="subOption" className="mb-2 block">
                        Select Specific Issue <span className="text-destructive">*</span>
                      </Label>
                      <Select
                        value={formData.subOption}
                        onValueChange={(value) => updateFormData("subOption", value)}
                      >
                        <SelectTrigger id="subOption">
                          <SelectValue placeholder="Select a specific issue" />
                        </SelectTrigger>
                        <SelectContent>
                          {ticketTypes
                            .find((t) => t.value === formData.ticketType)
                            ?.subOptions.map((option) => (
                              <SelectItem key={option} value={option}>
                                {option}
                              </SelectItem>
                            ))}
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Step 2: Details */}
            {currentStep === 2 && (
              <div className="space-y-4">
                <div>
                  <h2 className="text-xl font-semibold mb-1">Ticket Details</h2>
                  <p className="text-sm text-muted-foreground">
                    Provide detailed information about your issue
                  </p>
                </div>

                <div className="space-y-4">
                  <div>
                    <Label htmlFor="subject" className="mb-2 block">
                      Subject <span className="text-destructive">*</span>
                    </Label>
                    <Input
                      id="subject"
                      placeholder="Brief summary of your issue"
                      value={formData.subject}
                      onChange={(e) => updateFormData("subject", e.target.value)}
                    />
                  </div>

                  <div>
                    <Label htmlFor="description" className="mb-2 block">
                      Description <span className="text-destructive">*</span>
                    </Label>
                    <Textarea
                      id="description"
                      placeholder="Provide detailed information about your issue..."
                      rows={6}
                      value={formData.description}
                      onChange={(e) => updateFormData("description", e.target.value)}
                    />
                    <p className="text-xs text-muted-foreground mt-1">
                      Include any relevant details, steps to reproduce, or error messages
                    </p>
                  </div>

                  <div className="space-y-4 pt-4 border-t">
                    <div>
                      <Label htmlFor="phone" className="mb-2 block">
                        Phone Number
                      </Label>
                      <Input
                        id="phone"
                        type="tel"
                        placeholder="9876543210"
                        value={formData.phone}
                        onChange={(e) => updateFormData("phone", e.target.value)}
                      />
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Step 3: Review & Submit */}
            {currentStep === 3 && (
              <div className="space-y-4">
                <div>
                  <h2 className="text-xl font-semibold mb-1">Review Your Ticket</h2>
                  <p className="text-sm text-muted-foreground">
                    Please review your information before submitting
                  </p>
                </div>

                <div className="space-y-3">
                  <div className="p-3 rounded-lg border bg-muted/50">
                    <div className="text-sm font-medium text-muted-foreground mb-1">
                      Ticket Type
                    </div>
                    <div className="font-semibold">
                      {ticketTypes.find((t) => t.value === formData.ticketType)?.label}
                    </div>
                  </div>

                  <div className="p-4 rounded-lg border bg-muted/50">
                    <div className="text-sm font-medium text-muted-foreground mb-1">
                      Specific Issue
                    </div>
                    <div className="font-semibold">{formData.subOption}</div>
                  </div>

                  <div className="p-4 rounded-lg border bg-muted/50">
                    <div className="text-sm font-medium text-muted-foreground mb-1">
                      Subject
                    </div>
                    <div className="font-semibold">{formData.subject}</div>
                  </div>

                  <div className="p-4 rounded-lg border bg-muted/50">
                    <div className="text-sm font-medium text-muted-foreground mb-1">
                      Description
                    </div>
                    <div className="text-sm whitespace-pre-wrap">{formData.description}</div>
                  </div>

                  {formData.phone && (
                    <div className="p-4 rounded-lg border bg-muted/50">
                      <div className="text-sm font-medium text-muted-foreground mb-1">
                        Phone Number
                      </div>
                      <div className="font-semibold">{formData.phone}</div>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Navigation Buttons */}
            <div className="flex items-center justify-between pt-6 border-t">
              <Button
                variant="outline"
                onClick={handleBack}
                disabled={currentStep === 1}
                className="flex items-center gap-2"
              >
                <ArrowLeft className="w-4 h-4" />
                Back
              </Button>

              {currentStep < steps.length ? (
                <Button
                  onClick={handleNext}
                  className="flex items-center gap-2"
                >
                  Next
                  <ArrowRight className="w-4 h-4" />
                </Button>
              ) : (
                <Button
                  onClick={handleSubmit}
                  className="flex items-center gap-2"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  Submit Ticket
                </Button>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
