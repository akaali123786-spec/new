"use client";

import React, { useEffect, useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import { getAdmissionLeads, getAdmissionStats, getAdmissionYears, type StepStats } from "@/features/admin/admissions/queries/get-admission-leads";
import { getAdmissionCoordinators, getCurrentAdmissionYear, getAdmissionProcessSteps } from "@/features/admin/admissions/queries/get-admission-settings";
import { getUpcomingFollowUps } from "@/features/admin/admissions/queries/get-upcoming-follow-ups";
import { deleteAdmissionLead } from "@/features/admin/admissions/mutations/update-admission-lead";
import { motion } from "framer-motion";
import {
  UserPlus,
  Search,
  ArrowUpDown,
  ArrowUp,
  ArrowDown,
  MoreHorizontal,
  Loader2,
  Calendar,
  Phone,
  TrendingUp,
  Users,
  CheckCircle,
  XCircle,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { format } from "date-fns";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

interface WorkflowStep {
  id: string;
  name: string;
  color: string;
  isTerminal: boolean;
  isPositive: boolean;
}

interface AdmissionLead {
  id: string;
  studentName: string;
  fatherName: string | null;
  motherName: string | null;
  mobileNumber: string;
  classAppliedFor: string;
  enquiryDate: string;
  admissionYear: string;
  currentStep: WorkflowStep | null;
  coordinator: {
    id: string;
    name: string;
  } | null;
  source: string | null;
}

interface AdmissionStats {
  totalLeads: number;
  todayLeads: number;
  todayFollowUps: number;
  activeLeads: number;
  confirmedLeads: number;
  lostLeads: number;
  stepStats: StepStats[];
}

interface Coordinator {
  id: string;
  name: string;
}

interface UpcomingFollowUp {
  id: string;
  followUpDate: Date;
  notes: string;
  lead: {
    id: string;
    studentName: string;
    mobileNumber: string;
    classAppliedFor: string;
    currentStep: WorkflowStep | null;
    coordinator: {
      id: string;
      name: string;
    } | null;
  };
}


// Stat card component
interface StatCardProps {
  title: string;
  value: string | number;
  icon?: React.ReactNode;
  colorScheme: {
    bg: string;
    text: string;
    border: string;
  };
  isLoading?: boolean;
}

const StatCard = ({ title, value, icon, colorScheme, isLoading }: StatCardProps) => {
  return (
    <div className={cn("rounded-sm border p-4", colorScheme.bg, colorScheme.border)}>
      <div className="flex items-center justify-between">
        {isLoading ? (
          <div className="h-8 flex items-center">
            <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
          </div>
        ) : (
          <div className="text-2xl font-semibold">{value}</div>
        )}
        {icon && <div className={cn("opacity-60", colorScheme.text)}>{icon}</div>}
      </div>
      <div className={cn("text-xs font-medium mt-1", colorScheme.text)}>{title}</div>
    </div>
  );
};


export default function AdmissionsPage() {
  const router = useRouter();
  const [isLoading, setIsLoading] = useState(true);
  const [leads, setLeads] = useState<AdmissionLead[]>([]);
  const [stats, setStats] = useState<AdmissionStats | null>(null);
  const [coordinators, setCoordinators] = useState<Coordinator[]>([]);
  const [workflowSteps, setWorkflowSteps] = useState<WorkflowStep[]>([]);
  const [admissionYears, setAdmissionYears] = useState<string[]>([]);
  const [upcomingFollowUps, setUpcomingFollowUps] = useState<UpcomingFollowUp[]>([]);
  const [isLoadingFollowUps, setIsLoadingFollowUps] = useState(true);
  
  // Filters - default year will be set from settings
  const [searchName, setSearchName] = useState("");
  const [filterClass, setFilterClass] = useState("all");
  const [filterStep, setFilterStep] = useState("all"); // Changed from filterStatus
  const [filterCoordinator, setFilterCoordinator] = useState("all");
  const [filterDateRange, setFilterDateRange] = useState("all");
  const [filterYear, setFilterYear] = useState("");
  
  // Sorting
  const [sortField, setSortField] = useState<"enquiryDate" | null>(null);
  const [sortDirection, setSortDirection] = useState<"asc" | "desc">("desc");
  
  // Delete dialog
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [leadToDelete, setLeadToDelete] = useState<string | null>(null);

  // Fetch coordinators, admission years, workflow steps, and current settings
  useEffect(() => {
    const fetchInitialData = async () => {
      try {
        const [coordinatorsData, yearsData, currentYear, stepsData] = await Promise.all([
          getAdmissionCoordinators(),
          getAdmissionYears(),
          getCurrentAdmissionYear(),
          getAdmissionProcessSteps(),
        ]);
        
        setCoordinators(coordinatorsData || []);
        setAdmissionYears(yearsData || []);
        setWorkflowSteps(stepsData || []);
        // Set default filter to the configured admission year
        if (currentYear) {
          setFilterYear(currentYear);
        }
      } catch (error) {
        console.error("Error fetching initial data:", error);
      }
    };
    fetchInitialData();
  }, []);

  // Fetch upcoming follow-ups
  const fetchUpcomingFollowUps = useCallback(async () => {
    setIsLoadingFollowUps(true);
    try {
      const data = await getUpcomingFollowUps({
        days: 7,
        admissionYear: filterYear && filterYear !== "all" ? filterYear : undefined,
      });
      setUpcomingFollowUps(data || []);
    } catch (error) {
      console.error("Error fetching upcoming follow-ups:", error);
    } finally {
      setIsLoadingFollowUps(false);
    }
  }, [filterYear]);

  useEffect(() => {
    fetchUpcomingFollowUps();
  }, [fetchUpcomingFollowUps]);

  // Fetch leads and stats
  const fetchData = useCallback(async () => {
    setIsLoading(true);
    try {
      const [leadsData, statsData] = await Promise.all([
        getAdmissionLeads({
          search: searchName || undefined,
          classAppliedFor: filterClass !== "all" ? filterClass : undefined,
          currentStepId: filterStep !== "all" ? filterStep : undefined,
          coordinatorId: filterCoordinator !== "all" ? filterCoordinator : undefined,
          dateRange: filterDateRange !== "all" ? filterDateRange as "today" | "week" | "month" : undefined,
          admissionYear: filterYear && filterYear !== "all" ? filterYear : undefined,
        }),
        getAdmissionStats(filterYear && filterYear !== "all" ? filterYear : undefined),
      ]);

      setLeads(leadsData as unknown as AdmissionLead[]);
      setStats(statsData);
    } catch (error) {
      console.error("Error fetching data:", error);
    } finally {
      setIsLoading(false);
    }
  }, [searchName, filterClass, filterStep, filterCoordinator, filterDateRange, filterYear]);


  useEffect(() => {
    fetchData();
  }, [fetchData]);

  // Debounced search
  useEffect(() => {
    const timer = setTimeout(() => {
      fetchData();
    }, 300);
    return () => clearTimeout(timer);
  }, [searchName, fetchData]);

  const handleRowClick = (id: string) => {
    router.push(`/admin/admissions/${id}`);
  };

  const handleEdit = (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    router.push(`/admin/admissions/${id}`);
  };

  const handleDeleteClick = (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    setLeadToDelete(id);
    setDeleteDialogOpen(true);
  };

  const handleDelete = async () => {
    if (!leadToDelete) return;

    try {
      await deleteAdmissionLead(leadToDelete);
      setLeads(leads.filter((l) => l.id !== leadToDelete));
      fetchData(); // Refresh stats
    } catch (error) {
      console.error("Error deleting lead:", error);
    } finally {
      setDeleteDialogOpen(false);
      setLeadToDelete(null);
    }
  };

  const handleSortByEnquiryDate = () => {
    if (sortField === "enquiryDate") {
      setSortDirection(sortDirection === "asc" ? "desc" : "asc");
    } else {
      setSortField("enquiryDate");
      setSortDirection("desc");
    }
  };

  // Sort leads
  const sortedLeads = React.useMemo(() => {
    let sorted = [...leads];
    if (sortField === "enquiryDate") {
      sorted.sort((a, b) => {
        const dateA = new Date(a.enquiryDate).getTime();
        const dateB = new Date(b.enquiryDate).getTime();
        return sortDirection === "asc" ? dateA - dateB : dateB - dateA;
      });
    }
    return sorted;
  }, [leads, sortField, sortDirection]);

  const summaryStats = [
    {
      title: "Total Leads",
      value: stats?.totalLeads ?? 0,
      icon: <Users className="h-5 w-5" />,
      colorScheme: {
        bg: "bg-blue-50/50 dark:bg-blue-900/10",
        text: "text-blue-700 dark:text-blue-400",
        border: "border-blue-200/50 dark:border-blue-800/50",
      },
    },
    {
      title: "Active (In Pipeline)",
      value: stats?.activeLeads ?? 0,
      icon: <TrendingUp className="h-5 w-5" />,
      colorScheme: {
        bg: "bg-purple-50/50 dark:bg-purple-900/10",
        text: "text-purple-700 dark:text-purple-400",
        border: "border-purple-200/50 dark:border-purple-800/50",
      },
    },
    {
      title: "Confirmed",
      value: stats?.confirmedLeads ?? 0,
      icon: <CheckCircle className="h-5 w-5" />,
      colorScheme: {
        bg: "bg-emerald-50/50 dark:bg-emerald-900/10",
        text: "text-emerald-700 dark:text-emerald-400",
        border: "border-emerald-200/50 dark:border-emerald-800/50",
      },
    },
    {
      title: "Lost/Rejected",
      value: stats?.lostLeads ?? 0,
      icon: <XCircle className="h-5 w-5" />,
      colorScheme: {
        bg: "bg-red-50/50 dark:bg-red-900/10",
        text: "text-red-700 dark:text-red-400",
        border: "border-red-200/50 dark:border-red-800/50",
      },
    },
    {
      title: "Today's Leads",
      value: stats?.todayLeads ?? 0,
      icon: <Calendar className="h-5 w-5" />,
      colorScheme: {
        bg: "bg-orange-50/50 dark:bg-orange-900/10",
        text: "text-orange-700 dark:text-orange-400",
        border: "border-orange-200/50 dark:border-orange-800/50",
      },
    },
  ];

  return (
    <div className="min-h-screen bg-muted/5 dark:bg-background font-sans">
      <div className="p-6 md:p-8 max-w-[1600px] mx-auto space-y-8">
        {/* Header Section */}
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex flex-col md:flex-row md:items-center justify-between gap-4"
        >
          <div>
            <h1 className="text-2xl md:text-3xl font-medium tracking-tight text-foreground">Admissions</h1>
            <p className="text-sm text-muted-foreground mt-1.5">
              Track and manage student admissions through the workflow
            </p>
          </div>
          <Button
            onClick={() => router.push("/admin/admissions/new")}
            className="gap-2"
          >
            <UserPlus className="h-4 w-4" />
            New Lead
          </Button>
        </motion.div>

        {/* Summary Stats */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="grid grid-cols-5 gap-4"
        >
          {summaryStats.map((stat, index) => (
            <StatCard key={index} {...stat} isLoading={!stats} />
          ))}
        </motion.div>


        {/* Upcoming Follow-ups Section */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.14 }}
          className="space-y-4"
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Calendar className="h-5 w-5 text-muted-foreground" />
              <h2 className="text-lg font-semibold">Upcoming Follow-ups</h2>
            </div>
          </div>

          {isLoadingFollowUps ? (
            <div className="rounded-sm border bg-background p-8 flex items-center justify-center">
              <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
            </div>
          ) : upcomingFollowUps.length === 0 ? (
            <div className="rounded-sm border bg-background p-8 text-center text-muted-foreground">
              <p>No upcoming follow-ups in the next 7 days</p>
            </div>
          ) : (
            <div className="rounded-sm border bg-background">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-[120px]">Date</TableHead>
                    <TableHead>Student</TableHead>
                    <TableHead className="w-[100px]">Class</TableHead>
                    <TableHead>Contact</TableHead>
                    <TableHead>Stage</TableHead>
                    <TableHead>Notes</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {upcomingFollowUps.slice(0, 5).map((followUp) => {
                    const followUpDate = new Date(followUp.followUpDate);
                    followUpDate.setHours(0, 0, 0, 0);
                    const today = new Date();
                    today.setHours(0, 0, 0, 0);
                    const tomorrow = new Date(today);
                    tomorrow.setDate(tomorrow.getDate() + 1);
                    const isToday = followUpDate.getTime() === today.getTime();
                    const isTomorrow = followUpDate.getTime() === tomorrow.getTime();

                    return (
                      <TableRow
                        key={followUp.id}
                        className={cn(
                          "cursor-pointer hover:bg-muted/50 transition-colors",
                          isToday && "bg-orange-50/50 dark:bg-orange-950/20"
                        )}
                        onClick={() => router.push(`/admin/admissions/${followUp.lead.id}`)}
                      >
                        <TableCell>
                          <div className="flex flex-col">
                            <span className="text-sm font-medium">
                              {format(followUpDate, "dd MMM")}
                            </span>
                            {isToday && (
                              <Badge variant="outline" className="w-fit mt-1 text-xs bg-orange-100 text-orange-700 border-orange-200 dark:bg-orange-900/30 dark:text-orange-400">
                                Today
                              </Badge>
                            )}
                            {isTomorrow && !isToday && (
                              <Badge variant="outline" className="w-fit mt-1 text-xs bg-blue-100 text-blue-700 border-blue-200 dark:bg-blue-900/30 dark:text-blue-400">
                                Tomorrow
                              </Badge>
                            )}
                          </div>
                        </TableCell>
                        <TableCell className="font-medium">{followUp.lead.studentName}</TableCell>
                        <TableCell>{followUp.lead.classAppliedFor}</TableCell>
                        <TableCell>
                          <div className="flex items-center gap-1 text-sm text-muted-foreground">
                            <Phone className="h-3 w-3" />
                            {followUp.lead.mobileNumber}
                          </div>
                        </TableCell>
                        <TableCell>
                          {followUp.lead.currentStep && (
                            <Badge
                              variant="outline"
                              style={{
                                borderColor: followUp.lead.currentStep.color,
                                color: followUp.lead.currentStep.color,
                              }}
                            >
                              {followUp.lead.currentStep.name}
                            </Badge>
                          )}
                        </TableCell>
                        <TableCell className="text-sm text-muted-foreground max-w-[200px] truncate">
                          {followUp.notes}
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </div>
          )}
        </motion.div>

        {/* School Leads Management Section */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.16 }}
          className="space-y-4"
        >
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold">All Leads</h2>
          </div>

          {/* Filters Section */}
          <div className="rounded-sm border bg-background p-4">
            <div className="grid grid-cols-1 md:grid-cols-6 gap-3">
              {/* Student Name Search */}
              <div className="space-y-2">
                <label className="text-sm font-medium">Student Name</label>
                <div className="relative">
                  <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
                  <Input
                    placeholder="Search by name or phone"
                    value={searchName}
                    onChange={(e) => setSearchName(e.target.value)}
                    className="pl-8 !text-xs placeholder:!text-xs"
                  />
                </div>
              </div>

              {/* Class Filter */}
              <div className="space-y-2">
                <label className="text-sm font-medium">Class</label>
                <Select value={filterClass} onValueChange={setFilterClass}>
                  <SelectTrigger>
                    <SelectValue placeholder="All Classes" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Classes</SelectItem>
                    <SelectItem value="Nursery">Nursery</SelectItem>
                    <SelectItem value="LKG">LKG</SelectItem>
                    <SelectItem value="UKG">UKG</SelectItem>
                    {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((n) => (
                      <SelectItem key={n} value={String(n)}>Class {n}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {/* Workflow Step Filter */}
              <div className="space-y-2">
                <label className="text-sm font-medium">Stage</label>
                <Select value={filterStep} onValueChange={setFilterStep}>
                  <SelectTrigger>
                    <SelectValue placeholder="All Stages" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Stages</SelectItem>
                    {workflowSteps.map((step) => (
                      <SelectItem key={step.id} value={step.id}>
                        <div className="flex items-center gap-2">
                          <div
                            className="w-2 h-2 rounded-full"
                            style={{ backgroundColor: step.color }}
                          />
                          {step.name}
                        </div>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {/* Coordinator Filter */}
              <div className="space-y-2">
                <label className="text-sm font-medium">Coordinator</label>
                <Select value={filterCoordinator} onValueChange={setFilterCoordinator}>
                  <SelectTrigger>
                    <SelectValue placeholder="All Coordinators" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Coordinators</SelectItem>
                    {coordinators.map((c) => (
                      <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {/* Academic Year Filter */}
              <div className="space-y-2">
                <label className="text-sm font-medium">Admission Year</label>
                <Select value={filterYear} onValueChange={setFilterYear}>
                  <SelectTrigger>
                    <SelectValue placeholder="All Years" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Years</SelectItem>
                    {admissionYears.map((year) => (
                      <SelectItem key={year} value={year}>{year}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {/* Date Range Filter */}
              <div className="space-y-2">
                <label className="text-sm font-medium">Date Range</label>
                <Select value={filterDateRange} onValueChange={setFilterDateRange}>
                  <SelectTrigger>
                    <SelectValue placeholder="All Dates" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Dates</SelectItem>
                    <SelectItem value="today">Today</SelectItem>
                    <SelectItem value="week">This Week</SelectItem>
                    <SelectItem value="month">This Month</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          </div>

          {/* Applications Table */}
          <div className="rounded-sm border bg-background">
            {isLoading ? (
              <div className="flex items-center justify-center py-12">
                <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
              </div>
            ) : sortedLeads.length === 0 ? (
              <div className="text-center py-12 text-muted-foreground">
                <p>No admission leads found.</p>
                <p className="text-sm mt-1">Create a new lead to get started.</p>
              </div>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-[60px]">#</TableHead>
                    <TableHead>Student Name</TableHead>
                    <TableHead>Parent Name</TableHead>
                    <TableHead>Mobile No</TableHead>
                    <TableHead className="w-[80px]">Class</TableHead>
                    <TableHead className="w-[100px]">For Year</TableHead>
                    <TableHead>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={handleSortByEnquiryDate}
                        className="h-8 -ml-3 hover:bg-transparent"
                      >
                        Enquiry Date
                        {sortField === "enquiryDate" ? (
                          sortDirection === "asc" ? (
                            <ArrowUp className="ml-2 h-4 w-4" />
                          ) : (
                            <ArrowDown className="ml-2 h-4 w-4" />
                          )
                        ) : (
                          <ArrowUpDown className="ml-2 h-4 w-4" />
                        )}
                      </Button>
                    </TableHead>
                    <TableHead>Stage</TableHead>
                    <TableHead>Coordinator</TableHead>
                    <TableHead className="w-[120px]">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {sortedLeads.map((lead, index) => (
                    <TableRow 
                      key={lead.id}
                      onClick={() => handleRowClick(lead.id)}
                      className="cursor-pointer hover:bg-muted/50 transition-colors"
                    >
                      <TableCell className="font-medium text-muted-foreground">{index + 1}</TableCell>
                      <TableCell className="font-medium">{lead.studentName}</TableCell>
                      <TableCell className="text-muted-foreground">
                        {lead.fatherName || lead.motherName || "N/A"}
                      </TableCell>
                      <TableCell>{lead.mobileNumber}</TableCell>
                      <TableCell>{lead.classAppliedFor}</TableCell>
                      <TableCell className="text-xs text-muted-foreground">{lead.admissionYear}</TableCell>
                      <TableCell>
                        {format(new Date(lead.enquiryDate), "dd MMM yyyy")}
                      </TableCell>
                      <TableCell>
                        {lead.currentStep && (
                          <Badge
                            variant="outline"
                            className="text-xs"
                            style={{
                              borderColor: lead.currentStep.color,
                              color: lead.currentStep.color,
                              backgroundColor: `${lead.currentStep.color}10`,
                            }}
                          >
                            {lead.currentStep.name}
                          </Badge>
                        )}
                      </TableCell>
                      <TableCell className="text-muted-foreground">{lead.coordinator?.name || "Unassigned"}</TableCell>
                      <TableCell>
                        <div className="flex items-center gap-1">
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={(e) => handleEdit(e, lead.id)}
                            className="h-7 px-2"
                          >
                            View
                          </Button>
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={(e) => handleDeleteClick(e, lead.id)}
                            className="h-7 px-2 text-destructive hover:text-destructive"
                          >
                            Delete
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </div>
        </motion.div>
      </div>

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Lead</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete this lead? This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDelete}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
