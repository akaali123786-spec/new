"use client";

import { useState } from "react";
import {
  Stepper,
  StepperContent,
  StepperIndicator,
  StepperItem,
  StepperNav,
  StepperPanel,
  StepperTitle,
  StepperTrigger,
} from "@/components/ui/stepper";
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
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import {
  Timeline,
  TimelineContent,
  TimelineDot,
  TimelineHeading,
  TimelineItem,
  TimelineLine,
} from "@/components/ui/timeline";
import { ArrowLeft, ArrowRight, CheckCircle2, Plus, Calendar, Clock, FileText, Users, BookOpen, Settings } from "lucide-react";
import { toastSuccess, toastError } from "@/lib/toast-helpers";
import Link from "next/link";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";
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
    title: "Request Type",
    description: "Select the type of request",
  },
  {
    step: 2,
    title: "Details",
    description: "Provide request details",
  },
  {
    step: 3,
    title: "Review & Submit",
    description: "Review and submit your request",
  },
];

const requestTypes = [
  {
    value: "leave",
    label: "Leave Request",
    description: "Apply for leave (sick, casual, emergency, personal)",
    icon: Calendar,
    subOptions: [
      "Sick Leave",
      "Casual Leave",
      "Emergency Leave",
      "Personal Leave",
      "Maternity/Paternity Leave",
      "Other Leave",
    ],
  },
  {
    value: "permission",
    label: "Permission Request",
    description: "Request permission for late arrival, early departure, etc.",
    icon: Clock,
    subOptions: [
      "Late Arrival",
      "Early Departure",
      "Half Day Leave",
      "Permission for Personal Work",
      "Permission for Medical Appointment",
      "Other Permission",
    ],
  },
  {
    value: "resource",
    label: "Resource Request",
    description: "Request teaching materials, equipment, or resources",
    icon: BookOpen,
    subOptions: [
      "Teaching Materials",
      "Lab Equipment",
      "Library Books",
      "Stationery Supplies",
      "Technology Equipment",
      "Other Resources",
    ],
  },
  {
    value: "schedule",
    label: "Schedule Change",
    description: "Request changes to your teaching schedule",
    icon: Calendar,
    subOptions: [
      "Period Swap Request",
      "Substitute Teacher Request",
      "Timetable Modification",
      "Class Rescheduling",
      "Other Schedule Change",
    ],
  },
  {
    value: "meeting",
    label: "Meeting Request",
    description: "Request meetings with admin, parents, or colleagues",
    icon: Users,
    subOptions: [
      "Parent-Teacher Meeting",
      "Meeting with Principal",
      "Department Meeting Request",
      "Staff Meeting Request",
      "Other Meeting",
    ],
  },
  {
    value: "other",
    label: "Other Request",
    description: "Any other requests or inquiries",
    icon: FileText,
    subOptions: [
      "General Inquiry",
      "Complaint",
      "Suggestion",
      "Feedback",
      "Other",
    ],
  },
];

// Timeline event interface
interface TimelineEvent {
  id: number;
  date: string;
  title: string;
  description: string;
  status?: string;
}

// Request interface
interface Request {
  id: number;
  date: string;
  title: string;
  type: string;
  subOption: string;
  status: string;
  startDate?: string;
  endDate?: string;
  requestDate?: string;
  description: string;
  priority?: string;
  reason?: string;
  timeline: TimelineEvent[];
}

// Sample requests data - will be replaced with database queries later
const sampleRequests: Request[] = [
  {
    id: 1,
    date: "2024-01-15",
    title: "Sick Leave Request",
    type: "Leave Request",
    subOption: "Sick Leave",
    status: "Pending",
    startDate: "2024-01-20",
    endDate: "2024-01-22",
    description: "Need to take sick leave due to health issues",
    priority: "High",
    timeline: [
      {
        id: 1,
        date: "2024-01-15",
        title: "Request Submitted",
        description: "Sick leave request submitted for January 20-22, 2024",
        status: "Submitted",
      },
      {
        id: 2,
        date: "2024-01-16",
        title: "Under Review",
        description: "Request is being reviewed by the administration",
        status: "In Progress",
      },
    ],
  },
  {
    id: 2,
    date: "2024-01-10",
    title: "Late Arrival Permission",
    type: "Permission Request",
    subOption: "Late Arrival",
    status: "Approved",
    requestDate: "2024-01-18",
    description: "Requesting permission to arrive late due to medical appointment",
    priority: "Medium",
    timeline: [
      {
        id: 1,
        date: "2024-01-10",
        title: "Request Submitted",
        description: "Late arrival permission requested for January 18, 2024",
        status: "Submitted",
      },
      {
        id: 2,
        date: "2024-01-11",
        title: "Under Review",
        description: "Request is being reviewed by the administration",
        status: "In Progress",
      },
      {
        id: 3,
        date: "2024-01-12",
        title: "Approved",
        description: "Your late arrival permission has been approved",
        status: "Approved",
      },
    ],
  },
  {
    id: 3,
    date: "2024-01-08",
    title: "Lab Equipment Request",
    type: "Resource Request",
    subOption: "Lab Equipment",
    status: "In Progress",
    description: "Need additional lab equipment for science experiments",
    priority: "Medium",
    timeline: [
      {
        id: 1,
        date: "2024-01-08",
        title: "Request Submitted",
        description: "Lab equipment request submitted",
        status: "Submitted",
      },
      {
        id: 2,
        date: "2024-01-09",
        title: "Under Review",
        description: "Request is being reviewed by the resource management team",
        status: "In Progress",
      },
      {
        id: 3,
        date: "2024-01-12",
        title: "Processing",
        description: "Equipment is being procured and will be available soon",
        status: "In Progress",
      },
    ],
  },
];

export default function TeacherRequestsPage() {
  const [viewMode, setViewMode] = useState<"create" | "view" | null>(null);
  const [currentStep, setCurrentStep] = useState(1);
  const [selectedRequest, setSelectedRequest] = useState<Request | null>(null);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [formData, setFormData] = useState({
    requestType: "",
    subOption: "",
    title: "",
    description: "",
    startDate: "",
    endDate: "",
    date: "",
    priority: "medium",
    reason: "",
  });

  const handleRequestClick = (request: Request) => {
    setSelectedRequest(request);
    setSheetOpen(true);
  };

  const handleNext = () => {
    if (currentStep === 1) {
      if (!formData.requestType) {
        toastError("Please select a request type");
        return;
      }
      if (!formData.subOption) {
        toastError("Please select a sub-option");
        return;
      }
    } else if (currentStep === 2) {
      if (!formData.title || !formData.description) {
        toastError("Please fill in all required fields");
        return;
      }
      // Validate date fields based on request type
      if (formData.requestType === "leave" && (!formData.startDate || !formData.endDate)) {
        toastError("Please select start and end dates for leave");
        return;
      }
      if (formData.requestType === "permission" && !formData.date) {
        toastError("Please select a date for permission");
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
    toastSuccess("Request submitted successfully!");
    // Reset form
    setFormData({
      requestType: "",
      subOption: "",
      title: "",
      description: "",
      startDate: "",
      endDate: "",
      date: "",
      priority: "medium",
      reason: "",
    });
    setCurrentStep(1);
    setViewMode(null);
  };

  const updateFormData = (field: string, value: any) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
  };

  const selectedRequestType = requestTypes.find((type) => type.value === formData.requestType);
  const getStatusColor = (status: string) => {
    switch (status.toLowerCase()) {
      case "approved":
        return "bg-green-50 text-green-800 border-green-200 dark:bg-green-900/30 dark:text-green-300 dark:border-green-800/30";
      case "rejected":
        return "bg-red-50 text-red-800 border-red-200 dark:bg-red-900/30 dark:text-red-300 dark:border-red-800/30";
      case "in progress":
        return "bg-blue-50 text-blue-800 border-blue-200 dark:bg-blue-900/30 dark:text-blue-300 dark:border-blue-800/30";
      default:
        return "bg-yellow-50 text-yellow-800 border-yellow-200 dark:bg-yellow-900/30 dark:text-yellow-300 dark:border-yellow-800/30";
    }
  };

  // Show selection screen if no mode is selected
  if (!viewMode) {
    return (
      <div className="flex flex-col gap-6 max-w-5xl mx-auto">
        <Breadcrumb className="mb-4">
          <BreadcrumbList>
            <BreadcrumbItem>
              <BreadcrumbLink href="/teacher/dashboard">Dashboard</BreadcrumbLink>
            </BreadcrumbItem>
            <BreadcrumbSeparator />
            <BreadcrumbItem>
              <BreadcrumbPage>Requests</BreadcrumbPage>
            </BreadcrumbItem>
          </BreadcrumbList>
        </Breadcrumb>
        
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold tracking-tight" style={{ fontFamily: "var(--font-new-simple-2)" }}>
              My Requests
            </h1>
            <p className="text-muted-foreground mt-1" style={{ fontFamily: "var(--font-3)" }}>
              Manage your leave, permissions, and other requests
            </p>
          </div>
          <Button onClick={() => setViewMode("create")} className="gap-2">
            <Plus className="h-4 w-4" />
            New Request
          </Button>
        </div>

        {/* Requests List */}
        <Card className="border-[0.5px] border-black dark:border-zinc-700 bg-background">
          <CardHeader>
            <CardTitle style={{ fontFamily: "var(--font-9)" }}>Recent Requests</CardTitle>
            <CardDescription style={{ fontFamily: "var(--font-3)" }}>
              View and track your submitted requests
            </CardDescription>
          </CardHeader>
          <CardContent className="p-0">
            {sampleRequests.length === 0 ? (
              <div className="p-8 text-center text-muted-foreground" style={{ fontFamily: "var(--font-3)" }}>
                No requests submitted yet. Create your first request to get started.
              </div>
            ) : (
              <>
                {/* Desktop Table */}
                <div className="hidden md:block">
                  <Table>
                    <TableHeader>
                      <TableRow className="bg-muted/30 border-b border-border hover:bg-muted/30">
                        <TableHead className="text-xs font-medium text-muted-foreground uppercase tracking-wide px-4 py-2" style={{ fontFamily: "var(--font-3)" }}>
                          Date
                        </TableHead>
                        <TableHead className="text-xs font-medium text-muted-foreground uppercase tracking-wide px-4 py-2" style={{ fontFamily: "var(--font-3)" }}>
                          Request
                        </TableHead>
                        <TableHead className="text-xs font-medium text-muted-foreground uppercase tracking-wide px-4 py-2" style={{ fontFamily: "var(--font-3)" }}>
                          Type
                        </TableHead>
                        <TableHead className="text-xs font-medium text-muted-foreground uppercase tracking-wide px-4 py-2" style={{ fontFamily: "var(--font-3)" }}>
                          Status
                        </TableHead>
                        <TableHead className="text-xs font-medium text-muted-foreground uppercase tracking-wide px-4 py-2" style={{ fontFamily: "var(--font-3)" }}>
                          Details
                        </TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {sampleRequests.map((request) => (
                        <TableRow 
                          key={request.id} 
                          className="hover:bg-muted/30 cursor-pointer"
                          onClick={() => handleRequestClick(request)}
                        >
                          <TableCell className="text-sm px-4 py-3" style={{ fontFamily: "var(--font-3)" }}>
                            {new Date(request.date).toLocaleDateString()}
                          </TableCell>
                          <TableCell className="px-4 py-3">
                            <div className="font-medium" style={{ fontFamily: "var(--font-5)" }}>
                              {request.title}
                            </div>
                            <div className="text-xs text-muted-foreground mt-1" style={{ fontFamily: "var(--font-3)" }}>
                              {request.subOption}
                            </div>
                          </TableCell>
                          <TableCell className="px-4 py-3">
                            <Badge variant="outline" className="text-xs">
                              {request.type}
                            </Badge>
                          </TableCell>
                          <TableCell className="px-4 py-3">
                            <Badge variant="outline" className={`text-xs ${getStatusColor(request.status)}`}>
                              {request.status}
                            </Badge>
                          </TableCell>
                          <TableCell className="text-sm text-muted-foreground px-4 py-3" style={{ fontFamily: "var(--font-3)" }}>
                            {request.description}
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
                {/* Mobile View */}
                <div className="md:hidden">
                  {sampleRequests.map((request) => (
                    <div 
                      key={request.id} 
                      className="p-4 border-b border-border last:border-0 cursor-pointer hover:bg-muted/30 transition-colors"
                      onClick={() => handleRequestClick(request)}
                    >
                      <div className="flex items-start justify-between gap-3 mb-2">
                        <div className="flex-1 min-w-0">
                          <h4 className="text-sm font-medium" style={{ fontFamily: "var(--font-5)" }}>
                            {request.title}
                          </h4>
                          <p className="text-xs text-muted-foreground mt-1" style={{ fontFamily: "var(--font-3)" }}>
                            {request.subOption}
                          </p>
                        </div>
                        <Badge variant="outline" className={`text-xs flex-shrink-0 ${getStatusColor(request.status)}`}>
                          {request.status}
                        </Badge>
                      </div>
                      <div className="flex items-center gap-2 mb-2">
                        <Badge variant="outline" className="text-xs">
                          {request.type}
                        </Badge>
                        <span className="text-xs text-muted-foreground" style={{ fontFamily: "var(--font-3)" }}>
                          {new Date(request.date).toLocaleDateString()}
                        </span>
                      </div>
                      <p className="text-xs text-muted-foreground" style={{ fontFamily: "var(--font-3)" }}>
                        {request.description}
                      </p>
                    </div>
                  ))}
                </div>
              </>
            )}
          </CardContent>
        </Card>

        {/* Request Details Sheet */}
        <Sheet open={sheetOpen} onOpenChange={setSheetOpen}>
          <SheetContent side="right" className="w-full sm:max-w-2xl overflow-y-auto">
            {selectedRequest && (
              <>
                <SheetHeader className="px-6 pt-6 pb-4">
                  <SheetTitle className="text-2xl" style={{ fontFamily: "var(--font-9)" }}>
                    {selectedRequest.title}
                  </SheetTitle>
                  <SheetDescription style={{ fontFamily: "var(--font-3)" }}>
                    Request ID: #{selectedRequest.id}
                  </SheetDescription>
                </SheetHeader>

                <div className="px-6 pb-6 space-y-6">
                  {/* Request Details */}
                  <div className="space-y-4">
                    <h3 className="text-lg font-semibold" style={{ fontFamily: "var(--font-9)" }}>
                      Request Details
                    </h3>
                    <div className="grid grid-cols-2 gap-4 p-4 bg-muted/30 rounded-lg">
                      <div>
                        <Label className="text-xs text-muted-foreground" style={{ fontFamily: "var(--font-3)" }}>
                          Request Type
                        </Label>
                        <p className="font-medium mt-1" style={{ fontFamily: "var(--font-5)" }}>
                          {selectedRequest.type}
                        </p>
                      </div>
                      <div>
                        <Label className="text-xs text-muted-foreground" style={{ fontFamily: "var(--font-3)" }}>
                          Sub-Option
                        </Label>
                        <p className="font-medium mt-1" style={{ fontFamily: "var(--font-5)" }}>
                          {selectedRequest.subOption}
                        </p>
                      </div>
                      <div>
                        <Label className="text-xs text-muted-foreground" style={{ fontFamily: "var(--font-3)" }}>
                          Status
                        </Label>
                        <div className="mt-1">
                          <Badge variant="outline" className={`text-xs ${getStatusColor(selectedRequest.status)}`}>
                            {selectedRequest.status}
                          </Badge>
                        </div>
                      </div>
                      <div>
                        <Label className="text-xs text-muted-foreground" style={{ fontFamily: "var(--font-3)" }}>
                          Submitted Date
                        </Label>
                        <p className="font-medium mt-1" style={{ fontFamily: "var(--font-5)" }}>
                          {new Date(selectedRequest.date).toLocaleDateString()}
                        </p>
                      </div>
                      {selectedRequest.startDate && (
                        <div>
                          <Label className="text-xs text-muted-foreground" style={{ fontFamily: "var(--font-3)" }}>
                            Start Date
                          </Label>
                          <p className="font-medium mt-1" style={{ fontFamily: "var(--font-5)" }}>
                            {new Date(selectedRequest.startDate).toLocaleDateString()}
                          </p>
                        </div>
                      )}
                      {selectedRequest.endDate && (
                        <div>
                          <Label className="text-xs text-muted-foreground" style={{ fontFamily: "var(--font-3)" }}>
                            End Date
                          </Label>
                          <p className="font-medium mt-1" style={{ fontFamily: "var(--font-5)" }}>
                            {new Date(selectedRequest.endDate).toLocaleDateString()}
                          </p>
                        </div>
                      )}
                      {selectedRequest.requestDate && (
                        <div>
                          <Label className="text-xs text-muted-foreground" style={{ fontFamily: "var(--font-3)" }}>
                            Request Date
                          </Label>
                          <p className="font-medium mt-1" style={{ fontFamily: "var(--font-5)" }}>
                            {new Date(selectedRequest.requestDate).toLocaleDateString()}
                          </p>
                        </div>
                      )}
                      {selectedRequest.priority && (
                        <div>
                          <Label className="text-xs text-muted-foreground" style={{ fontFamily: "var(--font-3)" }}>
                            Priority
                          </Label>
                          <p className="font-medium capitalize mt-1" style={{ fontFamily: "var(--font-5)" }}>
                            {selectedRequest.priority}
                          </p>
                        </div>
                      )}
                    </div>
                    <div className="space-y-2">
                      <Label className="text-sm font-medium" style={{ fontFamily: "var(--font-5)" }}>
                        Description
                      </Label>
                      <p className="text-sm whitespace-pre-wrap p-3 bg-muted/30 rounded-lg" style={{ fontFamily: "var(--font-3)" }}>
                        {selectedRequest.description}
                      </p>
                    </div>
                    {selectedRequest.reason && (
                      <div className="space-y-2">
                        <Label className="text-sm font-medium" style={{ fontFamily: "var(--font-5)" }}>
                          Additional Reason
                        </Label>
                        <p className="text-sm whitespace-pre-wrap p-3 bg-muted/30 rounded-lg" style={{ fontFamily: "var(--font-3)" }}>
                          {selectedRequest.reason}
                        </p>
                      </div>
                    )}
                  </div>

                  {/* Timeline */}
                  <div className="space-y-4">
                    <h3 className="text-lg font-semibold" style={{ fontFamily: "var(--font-9)" }}>
                      Activity Timeline
                    </h3>
                    <div className="border rounded-lg p-6">
                      <Timeline>
                        {selectedRequest.timeline.map((event, index) => {
                          const isLast = index === selectedRequest.timeline.length - 1;
                          const isDone = selectedRequest.status === "Approved" || 
                                       (event.status === "Approved" || event.status === "Submitted" || event.status === "In Progress");
                          const dotStatus = event.status === "Approved" 
                            ? "done" 
                            : event.status === "Rejected" 
                            ? "error" 
                            : event.status === "In Progress" || event.status === "Submitted"
                            ? "current"
                            : undefined;
                          
                          return (
                            <TimelineItem key={event.id} status={isDone ? "done" : undefined}>
                              <TimelineHeading style={{ fontFamily: "var(--font-5)" }}>
                                <span className="text-sm font-medium">{event.title}</span>
                                <span className="text-xs text-muted-foreground ml-2" style={{ fontFamily: "var(--font-3)" }}>
                                  {new Date(event.date).toLocaleDateString()}
                                </span>
                              </TimelineHeading>
                              <TimelineDot status={dotStatus} />
                              {!isLast && <TimelineLine done={isDone} />}
                              <TimelineContent>
                                <p className="text-sm text-muted-foreground mb-2" style={{ fontFamily: "var(--font-3)" }}>
                                  {event.description}
                                </p>
                                {event.status && (
                                  <span
                                    className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                                      event.status === "Approved"
                                        ? "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400"
                                        : event.status === "In Progress"
                                        ? "bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400"
                                        : event.status === "Rejected"
                                        ? "bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400"
                                        : "bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-400"
                                    }`}
                                  >
                                    {event.status}
                                  </span>
                                )}
                              </TimelineContent>
                            </TimelineItem>
                          );
                        })}
                      </Timeline>
                    </div>
                  </div>
                </div>
              </>
            )}
          </SheetContent>
        </Sheet>
      </div>
    );
  }

  // Show create form
  return (
    <div className="flex flex-col gap-6 max-w-5xl mx-auto">
      <Breadcrumb className="mb-4">
        <BreadcrumbList>
          <BreadcrumbItem>
            <BreadcrumbLink href="/teacher/dashboard">Dashboard</BreadcrumbLink>
          </BreadcrumbItem>
          <BreadcrumbSeparator />
          <BreadcrumbItem>
            <BreadcrumbLink href="#" onClick={(e) => {
              e.preventDefault();
              setViewMode(null);
              setCurrentStep(1);
              setFormData({
                requestType: "",
                subOption: "",
                title: "",
                description: "",
                startDate: "",
                endDate: "",
                date: "",
                priority: "medium",
                reason: "",
              });
            }}>
              Requests
            </BreadcrumbLink>
          </BreadcrumbItem>
          <BreadcrumbSeparator />
          <BreadcrumbItem>
            <BreadcrumbPage>Create New Request</BreadcrumbPage>
          </BreadcrumbItem>
        </BreadcrumbList>
      </Breadcrumb>
      
      <div>
        <h1 className="text-3xl font-bold tracking-tight" style={{ fontFamily: "var(--font-new-simple-2)" }}>
          Create New Request
        </h1>
        <p className="text-muted-foreground mt-1" style={{ fontFamily: "var(--font-3)" }}>
          Submit a request for leave, permission, resources, or other needs
        </p>
      </div>

      <Card className="border-[0.5px] border-black dark:border-zinc-700 bg-background">
        <CardContent className="p-6">
          <Stepper value={currentStep} className="space-y-8">
            <StepperNav className="gap-3.5 mb-15">
              {steps.map((step, index) => (
                <StepperItem key={step.step} step={step.step} className="relative flex-1 items-start">
                  <StepperTrigger 
                    className="flex flex-col items-start justify-center gap-3.5 grow"
                    onClick={() => {
                      // Only allow clicking on completed steps or the next step
                      if (index === 0 || currentStep > index) {
                        setCurrentStep(step.step);
                      }
                    }}
                  >
                    <StepperIndicator className="bg-border rounded-full h-1 w-full data-[state=active]:bg-primary" />
                    <div className="flex flex-col items-start gap-1">
                      <StepperTitle className="text-start font-semibold group-data-[state=inactive]/step:text-muted-foreground">
                        {step.title}
                      </StepperTitle>
                    </div>
                  </StepperTrigger>
                </StepperItem>
              ))}
            </StepperNav>

            <StepperPanel className="text-sm">
              {/* Step 1: Request Type */}
              <StepperContent value={1} className="flex flex-col gap-6">
                <div className="space-y-6">
              <div>
                <h2 className="text-xl font-semibold mb-1" style={{ fontFamily: "var(--font-9)" }}>
                  Select Request Type
                </h2>
                <p className="text-sm text-muted-foreground" style={{ fontFamily: "var(--font-3)" }}>
                  Choose the category that best describes your request
                </p>
              </div>

              <div className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="requestType" style={{ fontFamily: "var(--font-5)" }}>
                    Request Type *
                  </Label>
                  <Select
                    value={formData.requestType}
                    onValueChange={(value) => {
                      updateFormData("requestType", value);
                      updateFormData("subOption", ""); // Reset sub-option when type changes
                    }}
                  >
                    <SelectTrigger id="requestType">
                      <SelectValue placeholder="Select a request type" />
                    </SelectTrigger>
                    <SelectContent>
                      {requestTypes.map((type) => (
                        <SelectItem key={type.value} value={type.value}>
                          {type.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                {formData.requestType && selectedRequestType && (
                  <div className="space-y-2">
                    <Label htmlFor="subOption" style={{ fontFamily: "var(--font-5)" }}>
                      Select Sub-Option *
                    </Label>
                    <Select
                      value={formData.subOption}
                      onValueChange={(value) => updateFormData("subOption", value)}
                    >
                      <SelectTrigger id="subOption">
                        <SelectValue placeholder="Select a sub-option" />
                      </SelectTrigger>
                      <SelectContent>
                        {selectedRequestType.subOptions.map((option) => (
                          <SelectItem key={option} value={option}>
                            {option}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                )}
              </div>
                </div>
              </StepperContent>

              {/* Step 2: Details */}
              <StepperContent value={2} className="flex flex-col gap-6">
                <div>
                <h2 className="text-xl font-semibold mb-1" style={{ fontFamily: "var(--font-9)" }}>
                  Request Details
                </h2>
                <p className="text-sm text-muted-foreground" style={{ fontFamily: "var(--font-3)" }}>
                  Provide all necessary information for your request
                </p>
              </div>

              <div className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="title" style={{ fontFamily: "var(--font-5)" }}>
                    Request Title *
                  </Label>
                  <Input
                    id="title"
                    value={formData.title}
                    onChange={(e) => updateFormData("title", e.target.value)}
                    placeholder="Enter a clear title for your request"
                    required
                  />
                </div>

                {formData.requestType === "leave" && (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="startDate" style={{ fontFamily: "var(--font-5)" }}>
                        Start Date *
                      </Label>
                      <Input
                        id="startDate"
                        type="date"
                        value={formData.startDate}
                        onChange={(e) => updateFormData("startDate", e.target.value)}
                        required
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="endDate" style={{ fontFamily: "var(--font-5)" }}>
                        End Date *
                      </Label>
                      <Input
                        id="endDate"
                        type="date"
                        value={formData.endDate}
                        onChange={(e) => updateFormData("endDate", e.target.value)}
                        required
                      />
                    </div>
                  </div>
                )}

                {(formData.requestType === "permission" || formData.requestType === "schedule") && (
                  <div className="space-y-2">
                    <Label htmlFor="date" style={{ fontFamily: "var(--font-5)" }}>
                      Date *
                    </Label>
                    <Input
                      id="date"
                      type="date"
                      value={formData.date}
                      onChange={(e) => updateFormData("date", e.target.value)}
                      required
                    />
                  </div>
                )}

                <div className="space-y-2">
                  <Label htmlFor="description" style={{ fontFamily: "var(--font-5)" }}>
                    Description *
                  </Label>
                  <Textarea
                    id="description"
                    value={formData.description}
                    onChange={(e) => updateFormData("description", e.target.value)}
                    placeholder="Provide detailed information about your request..."
                    rows={6}
                    required
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="reason" style={{ fontFamily: "var(--font-5)" }}>
                    Reason (Optional)
                  </Label>
                  <Textarea
                    id="reason"
                    value={formData.reason}
                    onChange={(e) => updateFormData("reason", e.target.value)}
                    placeholder="Additional reason or context..."
                    rows={3}
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="priority" style={{ fontFamily: "var(--font-5)" }}>
                    Priority
                  </Label>
                  <Select
                    value={formData.priority}
                    onValueChange={(value) => updateFormData("priority", value)}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="low">Low</SelectItem>
                      <SelectItem value="medium">Medium</SelectItem>
                      <SelectItem value="high">High</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                </div>
              </StepperContent>

              {/* Step 3: Review & Submit */}
              <StepperContent value={3} className="flex flex-col gap-6">
                <div>
                <h2 className="text-xl font-semibold mb-1" style={{ fontFamily: "var(--font-9)" }}>
                  Review Your Request
                </h2>
                <p className="text-sm text-muted-foreground" style={{ fontFamily: "var(--font-3)" }}>
                  Please review all details before submitting
                </p>
              </div>

              <div className="space-y-4 p-4 bg-muted/30 rounded-lg">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label className="text-xs text-muted-foreground" style={{ fontFamily: "var(--font-3)" }}>
                      Request Type
                    </Label>
                    <p className="font-medium" style={{ fontFamily: "var(--font-5)" }}>
                      {selectedRequestType?.label}
                    </p>
                  </div>
                  <div>
                    <Label className="text-xs text-muted-foreground" style={{ fontFamily: "var(--font-3)" }}>
                      Sub-Option
                    </Label>
                    <p className="font-medium" style={{ fontFamily: "var(--font-5)" }}>
                      {formData.subOption}
                    </p>
                  </div>
                  <div>
                    <Label className="text-xs text-muted-foreground" style={{ fontFamily: "var(--font-3)" }}>
                      Priority
                    </Label>
                    <p className="font-medium capitalize" style={{ fontFamily: "var(--font-5)" }}>
                      {formData.priority}
                    </p>
                  </div>
                  {formData.requestType === "leave" && (
                    <>
                      <div>
                        <Label className="text-xs text-muted-foreground" style={{ fontFamily: "var(--font-3)" }}>
                          Start Date
                        </Label>
                        <p className="font-medium" style={{ fontFamily: "var(--font-5)" }}>
                          {formData.startDate ? new Date(formData.startDate).toLocaleDateString() : "N/A"}
                        </p>
                      </div>
                      <div>
                        <Label className="text-xs text-muted-foreground" style={{ fontFamily: "var(--font-3)" }}>
                          End Date
                        </Label>
                        <p className="font-medium" style={{ fontFamily: "var(--font-5)" }}>
                          {formData.endDate ? new Date(formData.endDate).toLocaleDateString() : "N/A"}
                        </p>
                      </div>
                    </>
                  )}
                  {(formData.requestType === "permission" || formData.requestType === "schedule") && (
                    <div>
                      <Label className="text-xs text-muted-foreground" style={{ fontFamily: "var(--font-3)" }}>
                        Date
                      </Label>
                      <p className="font-medium" style={{ fontFamily: "var(--font-5)" }}>
                        {formData.date ? new Date(formData.date).toLocaleDateString() : "N/A"}
                      </p>
                    </div>
                  )}
                </div>
                <div>
                  <Label className="text-xs text-muted-foreground" style={{ fontFamily: "var(--font-3)" }}>
                    Title
                  </Label>
                  <p className="font-medium" style={{ fontFamily: "var(--font-5)" }}>
                    {formData.title}
                  </p>
                </div>
                <div>
                  <Label className="text-xs text-muted-foreground" style={{ fontFamily: "var(--font-3)" }}>
                    Description
                  </Label>
                  <p className="text-sm whitespace-pre-wrap" style={{ fontFamily: "var(--font-3)" }}>
                    {formData.description}
                  </p>
                </div>
                {formData.reason && (
                  <div>
                    <Label className="text-xs text-muted-foreground" style={{ fontFamily: "var(--font-3)" }}>
                      Additional Reason
                    </Label>
                    <p className="text-sm whitespace-pre-wrap" style={{ fontFamily: "var(--font-3)" }}>
                      {formData.reason}
                    </p>
                  </div>
                )}
                </div>
              </StepperContent>
            </StepperPanel>
          </Stepper>

          {/* Navigation Buttons */}
          <div className="flex justify-between pt-6 border-t mt-6">
            <Button
              variant="outline"
              onClick={handleBack}
              disabled={currentStep === 1}
              className="gap-2"
            >
              <ArrowLeft className="h-4 w-4" />
              Back
            </Button>
            {currentStep < steps.length ? (
              <Button onClick={handleNext} className="gap-2">
                Next
                <ArrowRight className="h-4 w-4" />
              </Button>
            ) : (
              <Button onClick={handleSubmit} className="gap-2">
                <CheckCircle2 className="h-4 w-4" />
                Submit Request
              </Button>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

