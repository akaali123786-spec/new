"use client";

import { useState } from "react";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import {
  BarChart3,
  DollarSign,
  Users,
  GraduationCap,
  Briefcase,
  Activity,
  FileText,
  TrendingUp,
  CreditCard,
  Calendar,
  UserCheck,
  BookOpen,
  Award,
  Target,
  Ticket,
  Bell,
  Settings,
  ChevronLeft,
} from "lucide-react";

// Import all finance report components
import { DailyCollectionReport } from "@/app/(protected)/admin/fees/reports/_components/daily-collection-report";
import { StudentWiseCollectionReport } from "@/app/(protected)/admin/fees/reports/_components/student-wise-collection-report";
import { CategoryWiseCollectionReport } from "@/app/(protected)/admin/fees/reports/_components/category-wise-collection-report";
import { OutstandingFeesReport } from "@/app/(protected)/admin/fees/reports/_components/outstanding-fees-report";
import { PaymentMethodAnalysisReport } from "@/app/(protected)/admin/fees/reports/_components/payment-method-analysis-report";
import { GradeSectionFeeSummaryReport } from "@/app/(protected)/admin/fees/reports/_components/grade-section-fee-summary-report";
import { MonthlyRevenueReport } from "@/app/(protected)/admin/fees/reports/_components/monthly-revenue-report";
import { FeeStructureReport } from "@/app/(protected)/admin/fees/reports/_components/fee-structure-report";
import { ReceiptInvoiceReport } from "@/app/(protected)/admin/fees/reports/_components/receipt-invoice-report";
import { TransportFeeReport } from "@/app/(protected)/admin/fees/reports/_components/transport-fee-report";

// Import new report components
import { StudentDirectoryReport } from "./_components/student-directory-report";
import { GradeDistributionReport } from "./_components/grade-distribution-report";
import { StaffDistributionReport } from "./_components/staff-distribution-report";
import { StaffAttendanceReport } from "./_components/staff-attendance-report";
import { AuditLogsReport } from "./_components/audit-logs-report";
import { TicketAnalyticsReport } from "./_components/ticket-analytics-report";
import { DiscountReport } from "@/app/(protected)/admin/fees/reports/_components/discount-report";

type ReportCategory = "financial" | "student" | "academic" | "staff" | "operational";

interface ReportCard {
  id: string;
  title: string;
  description: string;
  icon: React.ElementType;
  status: "available" | "coming-soon";
  component?: React.ComponentType;
}

const financialReports: ReportCard[] = [
  {
    id: "daily-collection",
    title: "Daily Collection",
    description: "Track daily fee collections and payment trends",
    icon: Calendar,
    status: "available",
    component: DailyCollectionReport,
  },
  {
    id: "monthly-revenue",
    title: "Monthly Revenue",
    description: "Analyze monthly revenue trends and patterns",
    icon: TrendingUp,
    status: "available",
    component: MonthlyRevenueReport,
  },
  {
    id: "outstanding-fees",
    title: "Outstanding Fees",
    description: "Monitor pending fee payments and dues",
    icon: CreditCard,
    status: "available",
    component: OutstandingFeesReport,
  },
  {
    id: "student-wise-collection",
    title: "Student-wise Collection",
    description: "Individual student fee payment history",
    icon: Users,
    status: "available",
    component: StudentWiseCollectionReport,
  },
  {
    id: "category-wise-collection",
    title: "Category-wise Collection",
    description: "Fee collection breakdown by category",
    icon: BarChart3,
    status: "available",
    component: CategoryWiseCollectionReport,
  },
  {
    id: "payment-method",
    title: "Payment Method Analysis",
    description: "Analyze payment methods and trends",
    icon: DollarSign,
    status: "available",
    component: PaymentMethodAnalysisReport,
  },
  {
    id: "grade-section-summary",
    title: "Grade/Section Fee Summary",
    description: "Fee summary by grade and section",
    icon: GraduationCap,
    status: "available",
    component: GradeSectionFeeSummaryReport,
  },
  {
    id: "fee-structure",
    title: "Fee Structure",
    description: "View and analyze fee structure configurations",
    icon: FileText,
    status: "available",
    component: FeeStructureReport,
  },
  {
    id: "receipt-invoice",
    title: "Receipt/Invoice",
    description: "Generate and manage receipts and invoices",
    icon: FileText,
    status: "available",
    component: ReceiptInvoiceReport,
  },
  {
    id: "transport-fees",
    title: "Transport Fees",
    description: "Transport fee collection and analysis",
    icon: Activity,
    status: "available",
    component: TransportFeeReport,
  },
];

const studentReports: ReportCard[] = [
  {
    id: "student-directory",
    title: "Student Directory",
    description: "Complete student demographics and contact information",
    icon: Users,
    status: "available",
    component: StudentDirectoryReport,
  },
  {
    id: "scholarships-discounts",
    title: "Scholarships & Discounts",
    description: "Students with scholarships and discounts applied",
    icon: Ticket,
    status: "available",
    component: DiscountReport,
  },
  {
    id: "enrollment-report",
    title: "Enrollment Report",
    description: "Student enrollment by grade, section, and academic year",
    icon: UserCheck,
    status: "coming-soon",
  },
  {
    id: "student-attendance",
    title: "Student Attendance Summary",
    description: "Comprehensive attendance records and statistics",
    icon: Calendar,
    status: "coming-soon",
  },
  {
    id: "student-performance",
    title: "Student Performance",
    description: "Academic performance across all subjects",
    icon: Award,
    status: "coming-soon",
  },
  {
    id: "student-profile-export",
    title: "Student Profile Export",
    description: "Export detailed student profiles and records",
    icon: FileText,
    status: "coming-soon",
  },
  {
    id: "admission-reports",
    title: "Admission Reports",
    description: "New admissions and admission trends",
    icon: UserCheck,
    status: "coming-soon",
  },
  {
    id: "family-reports",
    title: "Sibling/Family Reports",
    description: "Family connections and sibling information",
    icon: Users,
    status: "coming-soon",
  },
  {
    id: "student-status",
    title: "Student Status Report",
    description: "Active, suspended, and inactive student status",
    icon: Activity,
    status: "coming-soon",
  },
];

const academicReports: ReportCard[] = [
  {
    id: "grade-distribution",
    title: "Grade Distribution",
    description: "Distribution of grades across subjects and sections",
    icon: BarChart3,
    status: "available",
    component: GradeDistributionReport,
  },
  {
    id: "subject-performance",
    title: "Subject-wise Performance",
    description: "Analyze performance by subject across all grades",
    icon: BookOpen,
    status: "coming-soon",
  },
  {
    id: "assignment-completion",
    title: "Assignment Completion",
    description: "Track assignment submission and completion rates",
    icon: Target,
    status: "coming-soon",
  },
  {
    id: "teacher-performance",
    title: "Teacher Performance Overview",
    description: "Teaching effectiveness and student outcomes",
    icon: Award,
    status: "coming-soon",
  },
  {
    id: "class-summary",
    title: "Class-wise Academic Summary",
    description: "Overall academic performance by class",
    icon: GraduationCap,
    status: "coming-soon",
  },
  {
    id: "subject-attendance",
    title: "Subject Attendance Reports",
    description: "Attendance tracking per subject",
    icon: Calendar,
    status: "coming-soon",
  },
  {
    id: "grade-comparison",
    title: "Grade Comparison Reports",
    description: "Compare performance across different grades",
    icon: TrendingUp,
    status: "coming-soon",
  },
  {
    id: "academic-year-summary",
    title: "Academic Year Summary",
    description: "Comprehensive end-of-year academic report",
    icon: BookOpen,
    status: "coming-soon",
  },
];

const staffReports: ReportCard[] = [
  {
    id: "staff-attendance",
    title: "Staff Attendance",
    description: "Daily, monthly, and individual staff attendance reports",
    icon: Calendar,
    status: "available",
    component: StaffAttendanceReport,
  },
  {
    id: "staff-distribution",
    title: "Staff Distribution",
    description: "Staff breakdown by department and role",
    icon: Users,
    status: "available",
    component: StaffDistributionReport,
  },
  {
    id: "staff-directory",
    title: "Staff Directory",
    description: "Complete staff information and contact details",
    icon: Briefcase,
    status: "coming-soon",
  },
  {
    id: "teacher-workload",
    title: "Teacher Assignment Load",
    description: "Teaching assignments and workload distribution",
    icon: BookOpen,
    status: "coming-soon",
  },
];

const operationalReports: ReportCard[] = [
  {
    id: "audit-logs",
    title: "Audit Logs Summary",
    description: "System activity and change logs",
    icon: FileText,
    status: "available",
    component: AuditLogsReport,
  },
  {
    id: "ticket-analytics",
    title: "Ticket/Help Desk Analytics",
    description: "Support ticket trends and resolution metrics",
    icon: Ticket,
    status: "available",
    component: TicketAnalyticsReport,
  },
  {
    id: "event-participation",
    title: "Event Participation",
    description: "Event attendance and participation reports",
    icon: Calendar,
    status: "coming-soon",
  },
  {
    id: "notice-analytics",
    title: "Notice Board Analytics",
    description: "Notice reach and engagement metrics",
    icon: Bell,
    status: "coming-soon",
  },
  {
    id: "system-usage",
    title: "System Usage Reports",
    description: "Platform usage statistics and trends",
    icon: Settings,
    status: "coming-soon",
  },
];

export default function ReportsPage() {
  const [activeCategory, setActiveCategory] = useState<ReportCategory>("financial");
  const [selectedReport, setSelectedReport] = useState<ReportCard | null>(null);

  const getCategoryReports = (category: ReportCategory): ReportCard[] => {
    switch (category) {
      case "financial":
        return financialReports;
      case "student":
        return studentReports;
      case "academic":
        return academicReports;
      case "staff":
        return staffReports;
      case "operational":
        return operationalReports;
      default:
        return [];
    }
  };

  const getCategoryIcon = (category: ReportCategory) => {
    switch (category) {
      case "financial":
        return DollarSign;
      case "student":
        return Users;
      case "academic":
        return GraduationCap;
      case "staff":
        return Briefcase;
      case "operational":
        return Activity;
    }
  };

  const getCategoryTitle = (category: ReportCategory) => {
    switch (category) {
      case "financial":
        return "Financial Reports";
      case "student":
        return "Student Reports";
      case "academic":
        return "Academic Reports";
      case "staff":
        return "Staff Reports";
      case "operational":
        return "Operational Reports";
    }
  };

  const getCategoryDescription = (category: ReportCategory) => {
    switch (category) {
      case "financial":
        return "Comprehensive financial reports and analytics";
      case "student":
        return "Student data, demographics, and performance reports";
      case "academic":
        return "Academic performance and curriculum analytics";
      case "staff":
        return "Staff information and workload reports";
      case "operational":
        return "System operations and activity reports";
    }
  };

  const availableCount = getCategoryReports(activeCategory).filter(r => r.status === "available").length;
  const totalCount = getCategoryReports(activeCategory).length;

  // Simple color schemes - more subtle
  const getCategoryColorScheme = (category: ReportCategory) => {
    switch (category) {
      case "financial":
        return {
          iconBg: "bg-emerald-100 dark:bg-emerald-900/30",
          iconColor: "text-emerald-600 dark:text-emerald-400",
          hover: "hover:border-emerald-200 hover:bg-emerald-50/50 dark:hover:bg-emerald-900/20",
        };
      case "student":
        return {
          iconBg: "bg-blue-100 dark:bg-blue-900/30",
          iconColor: "text-blue-600 dark:text-blue-400",
          hover: "hover:border-blue-200 hover:bg-blue-50/50 dark:hover:bg-blue-900/20",
        };
      case "academic":
        return {
          iconBg: "bg-purple-100 dark:bg-purple-900/30",
          iconColor: "text-purple-600 dark:text-purple-400",
          hover: "hover:border-purple-200 hover:bg-purple-50/50 dark:hover:bg-purple-900/20",
        };
      case "staff":
        return {
          iconBg: "bg-orange-100 dark:bg-orange-900/30",
          iconColor: "text-orange-600 dark:text-orange-400",
          hover: "hover:border-orange-200 hover:bg-orange-50/50 dark:hover:bg-orange-900/20",
        };
      case "operational":
        return {
          iconBg: "bg-indigo-100 dark:bg-indigo-900/30",
          iconColor: "text-indigo-600 dark:text-indigo-400",
          hover: "hover:border-indigo-200 hover:bg-indigo-50/50 dark:hover:bg-indigo-900/20",
        };
    }
  };

  // If a report is selected, show the report component
  if (selectedReport && selectedReport.component) {
    const ReportComponent = selectedReport.component;
    return (
      <div className="min-h-screen bg-muted/5 dark:bg-background font-sans">
        <div className="p-6 md:p-8 max-w-[1600px] mx-auto space-y-6">
          <div className="flex items-center gap-4">
            <button
              onClick={() => setSelectedReport(null)}
              className="flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground transition-colors p-2 rounded-lg hover:bg-muted"
            >
              <ChevronLeft className="h-4 w-4" />
              Back to Reports
            </button>
          </div>
          <div className="mt-6">
            <ReportComponent />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-muted/5 dark:bg-background font-sans">
      <div className="p-6 md:p-8 max-w-[1600px] mx-auto space-y-6">
        <div>
          <h1 className="text-2xl font-semibold">Reports & Analytics</h1>
          <p className="text-sm text-muted-foreground mt-1">
            Comprehensive reporting system for all aspects of school management
          </p>
        </div>

        <Tabs value={activeCategory} onValueChange={(v) => setActiveCategory(v as ReportCategory)} className="w-full">
          <div className="px-2 mb-6">
            <TabsList className="h-12 bg-transparent w-full justify-start gap-6 overflow-x-auto">
              {(["financial", "student", "academic", "staff", "operational"] as ReportCategory[]).map((category) => {
                const Icon = getCategoryIcon(category);
                const reports = getCategoryReports(category);
                const available = reports.filter(r => r.status === "available").length;
                
                return (
                  <TabsTrigger
                    key={category}
                    value={category}
                    className="data-[state=active]:border-b-3 data-[state=active]:border-b-green-500 data-[state=active]:shadow-none rounded-none px-2 py-3 text-sm font-medium text-muted-foreground data-[state=active]:text-primary transition-all flex items-center gap-2"
                  >
                    <Icon className="h-4 w-4" />
                    {getCategoryTitle(category).replace(" Reports", "")}
                    <Badge variant="secondary" className="ml-1 text-xs">
                      {available}
                    </Badge>
                  </TabsTrigger>
                );
              })}
            </TabsList>
          </div>

          {(["financial", "student", "academic", "staff", "operational"] as ReportCategory[]).map((category) => {
            const colorScheme = getCategoryColorScheme(category);
            const reports = getCategoryReports(category);
            const available = reports.filter(r => r.status === "available").length;
            const total = reports.length;
            
            return (
              <TabsContent key={category} value={category}>
                <div className="mb-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <h2 className="text-xl font-semibold">{getCategoryTitle(category)}</h2>
                      <p className="text-sm text-muted-foreground mt-1">{getCategoryDescription(category)}</p>
                    </div>
                    <Badge variant="secondary" className="text-xs">
                      {available}/{total}
                    </Badge>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                  {reports.map((report) => {
                    const Icon = report.icon;
                    const isAvailable = report.status === "available";
                    
                    return (
                      <div
                        key={report.id}
                        className={cn(
                          "group rounded-sm border bg-background p-4 transition-all",
                          isAvailable 
                            ? cn(
                                "cursor-pointer",
                                colorScheme.hover
                              )
                            : "opacity-50 cursor-not-allowed"
                        )}
                        onClick={() => {
                          if (isAvailable && report.component) {
                            setSelectedReport(report);
                          }
                        }}
                      >
                        <div className="flex items-start gap-3">
                          <div className={cn(
                            "p-2 rounded-lg shrink-0",
                            colorScheme.iconBg
                          )}>
                            <Icon className={cn("h-4 w-4", colorScheme.iconColor)} />
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-start justify-between gap-2 mb-1">
                              <h3 className="text-sm font-semibold group-hover:text-primary transition-colors">
                                {report.title}
                              </h3>
                              {isAvailable && (
                                <Badge variant="default" className="text-xs shrink-0">
                                  Available
                                </Badge>
                              )}
                            </div>
                            <p className="text-xs text-muted-foreground leading-relaxed">
                              {report.description}
                            </p>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </TabsContent>
            );
          })}
        </Tabs>
      </div>
    </div>
  );
}
