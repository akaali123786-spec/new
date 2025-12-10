"use client";

import React from "react";
import { useTheme } from "next-themes";
import { motion } from "framer-motion";
import {
  Users,
  GraduationCap,
  CreditCard,
  TrendingUp,
  Bell,
  Calendar as CalendarIcon,
  ArrowUpRight,
  ArrowDownRight,
  DollarSign,
  MoreHorizontal,
  Plus,
  FileText,
  Briefcase,
  Activity,
  ChevronRight,
  Calendar,
  MapPin
} from "lucide-react";
import dynamic from "next/dynamic";

const Chart = dynamic(() => import("react-apexcharts"), { ssr: false });
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { AnimatedHikeCard } from "@/components/ui/animated-hike-card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import Link from "next/link";
import { cn } from "@/lib/utils";
import { AdminWelcome } from "./_components/AdminWelcome";
import { getActiveStudentsCount } from "@/features/admin/students/queries/get-all-active-students";
import { getYTDRevenue } from "@/features/admin/fees/queries/get-ytd-revenue";
import { getMonthlyRevenueYTD } from "@/features/admin/fees/queries/get-monthly-revenue-ytd";
import { getUpcomingEvents } from "@/features/admin/events/queries/get-upcoming-events";
import { getStaffDistribution } from "@/features/admin/staff/queries/get-staff-distribution";
import { getGradeDistribution } from "@/features/admin/grades/queries/get-grade-distribution";
import { getRecentAuditLogs } from "@/features/admin/audit-logs/queries/get-recent-audit-logs";
import { getTickets } from "@/features/tickets/queries/get-tickets";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuCheckboxItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Checkbox } from "@/components/ui/checkbox";
import { Settings2 } from "lucide-react";

// --- Mock Data ---

const attendanceData = [
  { name: "Present", value: 71, percentage: 59, color: "#22c55e" },
  { name: "Late", value: 25, percentage: 21, color: "#14b8a6" },
  { name: "Permission", value: 2, percentage: 2, color: "#eab308" },
  { name: "Absent", value: 18, percentage: 15, color: "#ef4444" },
];

const totalAttendance = 120;
const absentStudents = [
  { id: 1, name: "John Doe", avatar: "https://i.pravatar.cc/150?u=1" },
  { id: 2, name: "Jane Smith", avatar: "https://i.pravatar.cc/150?u=2" },
  { id: 3, name: "Bob Johnson", avatar: "https://i.pravatar.cc/150?u=3" },
];

// Format time ago helper function
const formatTimeAgo = (date: Date) => {
  const now = new Date();
  const diffInSeconds = Math.floor((now.getTime() - date.getTime()) / 1000);
  
  if (diffInSeconds < 60) return `${diffInSeconds} second${diffInSeconds === 1 ? '' : 's'} ago`;
  if (diffInSeconds < 3600) {
    const minutes = Math.floor(diffInSeconds / 60);
    return `${minutes} minute${minutes === 1 ? '' : 's'} ago`;
  }
  if (diffInSeconds < 86400) {
    const hours = Math.floor(diffInSeconds / 3600);
    return `${hours} hour${hours === 1 ? '' : 's'} ago`;
  }
  const days = Math.floor(diffInSeconds / 86400);
  return `${days} day${days === 1 ? '' : 's'} ago`;
};


// Stats will be populated with real data
const getInitialStats = (studentCount: number = 0, ytdRevenue: number = 0) => [
  {
    title: "Total Students",
    value: studentCount.toLocaleString(),
    change: "+12%",
    trend: "up" as const,
    icon: GraduationCap,
    color: "text-blue-600",
    bg: "bg-blue-50 dark:bg-blue-900/20",
  },
  {
    title: "Total Staff",
    value: "142",
    change: "+4%",
    trend: "up" as const,
    icon: Briefcase,
    color: "text-purple-600",
    bg: "bg-purple-50 dark:bg-purple-900/20",
  },
  {
    title: "Revenue (YTD)",
    value: `₹${ytdRevenue.toLocaleString('en-IN')}`,
    change: "+8%",
    trend: "up" as const,
    icon: DollarSign,
    color: "text-emerald-600",
    bg: "bg-emerald-50 dark:bg-emerald-900/20",
  },
  {
    title: "Pending Tickets",
    value: "18",
    change: "-2",
    trend: "down" as const,
    icon: Activity,
    color: "text-orange-600",
    bg: "bg-orange-50 dark:bg-orange-900/20",
    href: "/admin/tickets/kanban",
  },
];

// Helper function to format date for display
const formatEventDate = (date: Date | string) => {
  const now = new Date();
  const eventDate = typeof date === 'string' ? new Date(date) : date;
  const diffInMs = eventDate.getTime() - now.getTime();
  const diffInDays = Math.floor(diffInMs / (1000 * 60 * 60 * 24));
  
  if (diffInDays === 0) return "Today";
  if (diffInDays === 1) return "Tomorrow";
  if (diffInDays < 7) return `In ${diffInDays} days`;
  
  // Format as date
  return eventDate.toLocaleDateString("en-US", { 
    month: "short", 
    day: "numeric",
    year: eventDate.getFullYear() !== now.getFullYear() ? "numeric" : undefined
  });
};

// --- Components ---

const StatCard = ({ stat }: { stat: ReturnType<typeof getInitialStats>[0] }) => {
  // Map each stat to its color scheme - matching report template design
  const colorSchemes: Record<string, { 
    bg: string; 
    text: string; 
    border: string; 
  }> = {
    "Total Students": {
      bg: "bg-orange-50/50 dark:bg-orange-900/10",
      text: "text-orange-700 dark:text-orange-400",
      border: "border-orange-200/50 dark:border-orange-800/50",
    },
    "Total Staff": {
      bg: "bg-blue-50/50 dark:bg-blue-900/10",
      text: "text-blue-700 dark:text-blue-400",
      border: "border-blue-200/50 dark:border-blue-800/50",
    },
    "Revenue (YTD)": {
      bg: "bg-emerald-50/50 dark:bg-emerald-900/10",
      text: "text-emerald-700 dark:text-emerald-400",
      border: "border-emerald-200/50 dark:border-emerald-800/50",
    },
    "Pending Tickets": {
      bg: "bg-orange-50/50 dark:bg-orange-900/10",
      text: "text-orange-700 dark:text-orange-400",
      border: "border-orange-200/50 dark:border-orange-800/50",
    },
  };

  const scheme = colorSchemes[stat.title] || {
    bg: "bg-gray-100 dark:bg-gray-900/20",
    text: "text-gray-700 dark:text-gray-400",
    border: "border-gray-300 dark:border-gray-800",
  };

  // Use the exact report template card design for all cards
  const content = (
    <div className={cn(
      "rounded-sm border p-4",
      scheme.bg, 
      scheme.border
    )}>
      <div className="text-2xl font-semibold mb-1">{stat.value}</div>
      <div className={cn("text-xs font-medium", scheme.text)}>
              {stat.title}
      </div>
    </div>
  );

  if (stat.href) {
    return (
      <Link href={stat.href} className="block">
        {content}
      </Link>
    );
  }

  return content;
};

// --- Main Page ---

export default function AdminDashboard() {
  const { theme } = useTheme();
  const [mounted, setMounted] = React.useState(false);
  const [studentCount, setStudentCount] = React.useState<number>(0);
  const [ytdRevenue, setYtdRevenue] = React.useState<number>(0);
  const [staffDistribution, setStaffDistribution] = React.useState<Array<{
    designation: string;
    designationName: string;
    staffCount: number;
  }>>([]);
  const [gradeDistribution, setGradeDistribution] = React.useState<Array<{
    gradeId: string;
    gradeName: string;
    studentCount: number;
    sectionCount: number;
  }>>([]);
  const [upcomingEvents, setUpcomingEvents] = React.useState<Array<{
    id: string;
    title: string;
    description: string | null;
    startDate: Date;
    endDate: Date | null;
    location: string | null;
    s3Key: string | null;
  }>>([]);
  const [eventImages, setEventImages] = React.useState<Record<string, string>>({});
  const [revenueChartData, setRevenueChartData] = React.useState<Array<{ name: string; total: number }>>([]);
  const [isLoadingRevenueChart, setIsLoadingRevenueChart] = React.useState(true);
  const [recentActivities, setRecentActivities] = React.useState<Array<{
    id: string;
    user: { name: string; initials: string; image: string | null };
    action: string;
    resource: string;
    details: string | null;
    time: string;
    status: "SUCCESS" | "FAILED" | "PENDING";
  }>>([]);
  const [recentTickets, setRecentTickets] = React.useState<Array<{
    id: string;
    title: string;
    status: string;
    createdBy: {
      firstName: string;
      lastName: string;
    } | null;
  }>>([]);
  
  // Dashboard preferences
  const [dashboardPreferences, setDashboardPreferences] = React.useState({
    staffDistribution: true,
    gradeDistribution: true,
    recentActivity: true,
    recentTickets: true,
  });

  // Load preferences from localStorage on mount
  React.useEffect(() => {
    const saved = localStorage.getItem("adminDashboardPreferences");
    if (saved) {
      try {
        setDashboardPreferences(JSON.parse(saved));
      } catch (e) {
        console.error("Failed to load dashboard preferences:", e);
      }
    }
  }, []);

  // Save preferences to localStorage when changed
  const updatePreference = (key: keyof typeof dashboardPreferences, value: boolean) => {
    const updated = { ...dashboardPreferences, [key]: value };
    setDashboardPreferences(updated);
    localStorage.setItem("adminDashboardPreferences", JSON.stringify(updated));
  };
  
  React.useEffect(() => {
    setMounted(true);
    // Fetch student count
    getActiveStudentsCount().then(setStudentCount).catch(console.error);
    // Fetch YTD revenue
    getYTDRevenue().then(setYtdRevenue).catch(console.error);
    // Fetch monthly revenue data for chart
    getMonthlyRevenueYTD().then((data) => {
      setRevenueChartData(data.map(item => ({ name: item.month, total: item.collected })));
      setIsLoadingRevenueChart(false);
    }).catch((error) => {
      console.error("Error fetching revenue chart data:", error);
      setIsLoadingRevenueChart(false);
    });
    // Fetch staff distribution
    getStaffDistribution().then(setStaffDistribution).catch(console.error);
    // Fetch grade distribution
    getGradeDistribution().then(setGradeDistribution).catch(console.error);
    // Fetch recent audit logs
    getRecentAuditLogs(5).then((logs) => {
      setRecentActivities(
        logs.map((log) => ({
          id: log.id,
          user: log.user,
          action: log.action,
          resource: log.resource,
          details: log.details,
          time: formatTimeAgo(log.timestamp),
          status: log.status,
        }))
      );
    }).catch(console.error);
    // Fetch recent tickets
    getTickets().then((tickets) => {
      setRecentTickets(
        tickets.slice(0, 5).map((ticket) => ({
          id: ticket.id,
          title: ticket.title,
          status: ticket.status,
          createdBy: ticket.createdBy,
        }))
      );
    }).catch(console.error);
    // Fetch upcoming events
    getUpcomingEvents(6).then((events) => {
      // Convert date strings to Date objects if needed
      const formattedEvents = events.map((event: any) => ({
        ...event,
        startDate: event.startDate instanceof Date ? event.startDate : new Date(event.startDate),
        endDate: event.endDate ? (event.endDate instanceof Date ? event.endDate : new Date(event.endDate)) : null,
      }));
      setUpcomingEvents(formattedEvents);
    }).catch(console.error);
  }, []);

  // Fetch banner images for events
  React.useEffect(() => {
    const fetchBannerUrls = async () => {
      const eventsWithBanners = upcomingEvents.filter((e) => e.s3Key);
      
      const urls: Record<string, string> = {};
      
      await Promise.all(
        eventsWithBanners.map(async (event) => {
          try {
            const response = await fetch(`/api/events/${event.id}/banner`);
            if (response.ok) {
              const data = await response.json();
              urls[event.id] = data.url;
            }
          } catch (error) {
            console.error(`Error fetching banner URL for event ${event.id}:`, error);
          }
        })
      );
      
      setEventImages(urls);
    };

    if (upcomingEvents.length > 0) {
      fetchBannerUrls();
    }
  }, [upcomingEvents]);
  
  // Default to light mode colors until theme is determined
  const isDark = mounted && theme === "dark";
  
  // Colors that work well in both light and dark modes
  const axisColor = isDark ? "#a1a1aa" : "#71717a"; // zinc-400 in dark, zinc-500 in light
  const textColor = isDark ? "#f4f4f5" : "#18181b"; // zinc-100 in dark, zinc-900 in light
  
  // Get stats with real student count and YTD revenue
  const stats = getInitialStats(studentCount, ytdRevenue);

  // Calculate number of visible sections for dynamic grid
  const visibleSectionsCount = [
    dashboardPreferences.staffDistribution,
    dashboardPreferences.gradeDistribution,
    dashboardPreferences.recentActivity,
    dashboardPreferences.recentTickets,
  ].filter(Boolean).length;

  // Determine grid columns based on visible sections count
  const getGridCols = () => {
    if (visibleSectionsCount === 0) return "grid-cols-1";
    if (visibleSectionsCount === 1) return "grid-cols-1";
    if (visibleSectionsCount === 2) return "grid-cols-1 md:grid-cols-2";
    if (visibleSectionsCount === 3) return "grid-cols-1 md:grid-cols-2 lg:grid-cols-3";
    // 4 sections: 2x2 grid
    return "grid-cols-1 md:grid-cols-2";
  };
  
  return (
    <div className="min-h-screen bg-muted/5 dark:bg-background font-sans">
      <div className="p-6 md:p-8 max-w-[1600px] mx-auto space-y-8">
        
        {/* Header Section */}
        <motion.div 
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex flex-col md:flex-row md:items-center justify-between gap-4"
        >
          <AdminWelcome />
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" size="sm" className="gap-2">
                <Settings2 className="h-4 w-4" />
                Customize Dashboard
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-56">
              <DropdownMenuLabel>Show Sections</DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuCheckboxItem
                checked={dashboardPreferences.staffDistribution}
                onCheckedChange={(checked) => updatePreference("staffDistribution", checked)}
              >
                Staff Distribution
              </DropdownMenuCheckboxItem>
              <DropdownMenuCheckboxItem
                checked={dashboardPreferences.gradeDistribution}
                onCheckedChange={(checked) => updatePreference("gradeDistribution", checked)}
              >
                Grade Distribution
              </DropdownMenuCheckboxItem>
              <DropdownMenuCheckboxItem
                checked={dashboardPreferences.recentActivity}
                onCheckedChange={(checked) => updatePreference("recentActivity", checked)}
              >
                Recent Activity
              </DropdownMenuCheckboxItem>
              <DropdownMenuCheckboxItem
                checked={dashboardPreferences.recentTickets}
                onCheckedChange={(checked) => updatePreference("recentTickets", checked)}
              >
                Recent Tickets
              </DropdownMenuCheckboxItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </motion.div>

        {/* Stats Grid */}
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4"
        >
          {stats.map((stat, index) => (
            <StatCard key={index} stat={stat} />
          ))}
        </motion.div>

        {/* Quick Actions */}
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.15 }}
          className="rounded-sm "
        >
          <h3 className="text-xl font-semibold mb-4">Quick Actions</h3>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <Link href="/admin/students" className="group flex flex-col items-center justify-center gap-2 p-4 rounded-lg border bg-background hover:border-blue-200 hover:bg-blue-50/50 dark:hover:bg-blue-900/20 transition-all text-center">
              <div className="p-2 rounded-full bg-blue-100 dark:bg-blue-900/30 text-blue-600 group-hover:scale-110 transition-transform">
                <Users className="h-5 w-5" />
              </div>
              <span className="text-xs font-medium">Add Student</span>
            </Link>
            <Link href="/admin/fees" className="group flex flex-col items-center justify-center gap-2 p-4 rounded-lg border bg-background hover:border-emerald-200 hover:bg-emerald-50/50 dark:hover:bg-emerald-900/20 transition-all text-center">
              <div className="p-2 rounded-full bg-emerald-100 dark:bg-emerald-900/30 text-emerald-600 group-hover:scale-110 transition-transform">
                <CreditCard className="h-5 w-5" />
              </div>
              <span className="text-xs font-medium">Collect Fees</span>
            </Link>
            <Link href="/admin/notice" className="group flex flex-col items-center justify-center gap-2 p-4 rounded-lg border bg-background hover:border-orange-200 hover:bg-orange-50/50 dark:hover:bg-orange-900/20 transition-all text-center">
              <div className="p-2 rounded-full bg-orange-100 dark:bg-orange-900/30 text-orange-600 group-hover:scale-110 transition-transform">
                <Bell className="h-5 w-5" />
              </div>
              <span className="text-xs font-medium">Post Notice</span>
            </Link>
            <Link href="/admin/tickets/kanban" className="group flex flex-col items-center justify-center gap-2 p-4 rounded-lg border bg-background hover:border-purple-200 hover:bg-purple-50/50 dark:hover:bg-purple-900/20 transition-all text-center">
              <div className="p-2 rounded-full bg-purple-100 dark:bg-purple-900/30 text-purple-600 group-hover:scale-110 transition-transform">
                <FileText className="h-5 w-5" />
              </div>
              <span className="text-xs font-medium">Tickets</span>
            </Link>
          </div>
        </motion.div>

        {/* Main Content */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          
          {/* Revenue Chart */}
          <motion.div 
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.2 }}
            className="rounded-sm border p-4"
          >
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="text-lg font-semibold">Financial Overview</h3>
                <p className="text-sm text-muted-foreground">Fee collection trends over the last 6 months</p>
              </div>
              <Link href="/admin/fees">
                <Button variant="ghost" size="sm" className="gap-1">
                  View Report <ChevronRight className="h-4 w-4" />
                </Button>
              </Link>
            </div>
            <div className="h-[300px] w-full -mx-4">
              {isLoadingRevenueChart ? (
                <div className="flex items-center justify-center h-full">
                  <div className="text-center">
                    <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-primary mb-2"></div>
                    <p className="text-sm text-muted-foreground">Loading chart data...</p>
                  </div>
                </div>
              ) : revenueChartData.length === 0 ? (
                <div className="flex items-center justify-center h-full">
                  <p className="text-sm text-muted-foreground">No revenue data available</p>
                </div>
              ) : typeof window !== 'undefined' ? (
                <Chart
                  type="area"
                  series={[
                    {
                      name: "Revenue",
                      data: revenueChartData.map(item => item.total),
                    },
                  ]}
                  options={{
                    chart: {
                      type: 'area',
                      height: 400,
                      toolbar: {
                        show: false,
                      },
                      zoom: {
                        enabled: false,
                      },
                      animations: {
                        enabled: true,
                      },
                      fontFamily: 'inherit',
                    },
                    dataLabels: {
                      enabled: false,
                    },
                    stroke: {
                      curve: 'smooth',
                      width: 3,
                      colors: ['#10b981'],
                    },
                    fill: {
                      type: 'gradient',
                      gradient: {
                        shadeIntensity: 1,
                        opacityFrom: 0.7,
                        opacityTo: 0.1,
                        stops: [0, 100],
                        colorStops: [
                          {
                            offset: 0,
                            color: '#10b981',
                            opacity: 0.7,
                          },
                          {
                            offset: 100,
                            color: '#10b981',
                            opacity: 0.1,
                          },
                        ],
                      },
                    },
                    grid: {
                      show: true,
                      borderColor: isDark ? 'rgba(255, 255, 255, 0.1)' : 'rgba(0, 0, 0, 0.05)',
                      strokeDashArray: 3,
                      xaxis: {
                        lines: {
                          show: false,
                        },
                      },
                      yaxis: {
                        lines: {
                          show: true,
                        },
                      },
                      padding: {
                        top: 0,
                        right: 0,
                        bottom: 0,
                        left: 20,
                      },
                    },
                    xaxis: {
                      categories: revenueChartData.map(item => item.name),
                      labels: {
                        style: {
                          colors: isDark ? '#a1a1aa' : '#71717a',
                          fontSize: '12px',
                          fontFamily: 'inherit',
                        },
                      },
                      axisBorder: {
                        show: false,
                      },
                      axisTicks: {
                        show: false,
                      },
                    },
                    yaxis: {
                      labels: {
                        style: {
                          colors: isDark ? '#a1a1aa' : '#71717a',
                          fontSize: '12px',
                          fontFamily: 'inherit',
                        },
                        formatter: (value: number) => {
                          if (value >= 1000000) {
                            return `₹${(value / 1000000).toFixed(1)}M`;
                          }
                          if (value >= 1000) {
                            return `₹${(value / 1000).toFixed(0)}k`;
                          }
                          return `₹${value}`;
                        },
                      },
                    },
                    tooltip: {
                      theme: isDark ? 'dark' : 'light',
                      style: {
                        fontSize: '12px',
                        fontFamily: 'inherit',
                      },
                      y: {
                        formatter: (value: number) => {
                          return `₹${value.toLocaleString('en-IN')}`;
                        },
                      },
                    },
                    colors: ['#10b981'],
                    markers: {
                      size: 4,
                      colors: ['#10b981'],
                      strokeColors: '#fff',
                      strokeWidth: 1.5,
                      hover: {
                        size: 5,
                      },
                    },
                  }}
                  height={400}
                />
              ) : null}
            </div>
          </motion.div>

          {/* Attendance Overview */}
          <motion.div 
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.25 }}
            className="rounded-sm border p-6"
          >
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-lg font-semibold">Attendance Overview</h3>
              <Button variant="outline" size="sm" className="gap-2">
                <Calendar className="h-4 w-4" />
                Today
              </Button>
            </div>
            
            {/* Semi-circular Donut Chart */}
            <div className="relative h-[200px] mb-6">
              {typeof window !== 'undefined' && (
                <Chart
                  type="donut"
                  series={attendanceData.map(item => item.value)}
                  options={{
                    chart: {
                      type: 'donut',
                      animations: {
                        enabled: true,
                        speed: 800,
                      },
                    },
                    plotOptions: {
                      pie: {
                        startAngle: -90,
                        endAngle: 90,
                        donut: {
                          size: '70%',
                          labels: {
                            show: false,
                          },
                        },
                      },
                    },
                    colors: attendanceData.map(item => item.color),
                    labels: attendanceData.map(item => item.name),
                    legend: {
                      show: false,
                    },
                    dataLabels: {
                      enabled: false,
                    },
                    tooltip: {
                      enabled: true,
                      y: {
                        formatter: (value: number) => {
                          const percentage = ((value / totalAttendance) * 100).toFixed(0);
                          return `${value} (${percentage}%)`;
                        },
                      },
                    },
                    stroke: {
                      show: true,
                      width: 2,
                      colors: ['transparent'],
                    },
                    states: {
                      hover: {
                        filter: {
                          type: 'darken',
                        },
                      },
                    },
                  }}
                  height={200}
                />
              )}
              <div className="absolute bottom-6 left-1/2 transform -translate-x-1/2 text-center pointer-events-none">
                <p className="text-xs text-muted-foreground">Total Attendance</p>
                <p className="text-2xl font-bold">{totalAttendance}</p>
              </div>
            </div>

            {/* Status Breakdown */}
            <div className="mb-6 -mt-10">
              <h4 className="text-sm font-semibold mb-3">Status</h4>
              <div className="space-y-2">
                {attendanceData.map((status, index) => (
                  <div key={index} className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <div 
                        className="w-3 h-3 rounded-full" 
                        style={{ backgroundColor: status.color }}
                      />
                      <span className="text-sm">{status.name}</span>
                    </div>
                    <span className="text-sm font-medium">{status.percentage}%</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Total Absenties */}
            <div className="flex items-center justify-between pt-4 border-t">
              <div className="flex items-center gap-2">
                <span className="text-sm font-semibold">Total Absenties</span>
                <div className="flex items-center -space-x-2">
                  {absentStudents.slice(0, 3).map((student) => (
                    <Avatar key={student.id} className="h-8 w-8 border-2 border-background">
                      <AvatarImage src={student.avatar} alt={student.name} />
                      <AvatarFallback className="text-xs">
                        {student.name.split(' ').map(n => n[0]).join('')}
                      </AvatarFallback>
                    </Avatar>
                  ))}
                  {absentStudents.length > 3 && (
                    <div className="h-8 w-8 rounded-full bg-orange-500 text-white flex items-center justify-center text-xs font-semibold border-2 border-background">
                      +{absentStudents.length - 3}
                    </div>
                  )}
                </div>
              </div>
              <Link href="#" className="text-sm text-orange-600 hover:text-orange-700 hover:underline">
                View Details
              </Link>
            </div>
          </motion.div>
        </div>

        {/* Dashboard Sections Grid - Dynamic Layout */}
        {visibleSectionsCount > 0 && (
          <div className={`grid ${getGridCols()} gap-6`}>
            {/* Staff Distribution Section */}
            {dashboardPreferences.staffDistribution && (
              <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 }}
            className="rounded-sm border bg-background overflow-hidden"
          >
            <div className="p-4 border-b">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-lg font-semibold">Staff Distribution</h3>
                  <p className="text-sm text-muted-foreground">Staff across designations</p>
                </div>
                <Link href="/admin/staff">
                  <Button variant="ghost" size="sm" className="gap-1 h-7 text-xs">
                    View All <ChevronRight className="h-3 w-3" />
                  </Button>
                </Link>
              </div>
            </div>
            <div className="p-0 max-h-[400px] overflow-y-auto [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none]">
              <Table>
                <TableHeader className="sticky top-0 bg-background z-10">
                  <TableRow>
                    <TableHead className="px-3 py-2 text-sm">Designation</TableHead>
                    <TableHead className="pl-3 pr-15 py-2 text-sm text-right">Staff</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {staffDistribution.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={2} className="px-6 text-center text-muted-foreground py-6 text-sm">
                        No staff data available
                      </TableCell>
                    </TableRow>
                  ) : (
                    staffDistribution.map((staff) => (
                      <TableRow key={staff.designation}>
                        <TableCell className="px-3 py-2">
                          <span className="font-medium text-sm">{staff.designationName}</span>
                        </TableCell>
                        <TableCell className="pl-3 pr-15 py-2 text-right">
                          <span className="font-semibold text-sm">{staff.staffCount}</span>
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </div>
          </motion.div>
            )}

            {/* Grade Distribution Section */}
            {dashboardPreferences.gradeDistribution && (
              <motion.div 
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.35 }}
                className="rounded-sm border bg-background overflow-hidden"
              >
            <div className="p-4 border-b">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-lg font-semibold">Grade Distribution</h3>
                  <p className="text-sm text-muted-foreground">Students across grades</p>
                </div>
                <Link href="/admin/grades">
                  <Button variant="ghost" size="sm" className="gap-1 h-7 text-xs">
                    View All <ChevronRight className="h-3 w-3" />
                  </Button>
                </Link>
              </div>
            </div>
            <div className="p-0 max-h-[400px] overflow-y-auto [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none]">
              <Table>
                <TableHeader className="sticky top-0 bg-background z-10">
                  <TableRow>
                    <TableHead className="px-3 py-2 text-sm">Grade</TableHead>
                    <TableHead className="px-3 py-2 text-sm">Sections</TableHead>
                    <TableHead className="pl-3 pr-15 py-2 text-sm text-right">Students</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {gradeDistribution.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={3} className="px-6 text-center text-muted-foreground py-6 text-sm">
                        No grade data available
                      </TableCell>
                    </TableRow>
                  ) : (
                    gradeDistribution.map((grade) => (
                      <TableRow key={grade.gradeId}>
                        <TableCell className="px-3 py-2">
                          <span className="font-medium text-sm">{grade.gradeName}</span>
                        </TableCell>
                        <TableCell className="px-3 py-2 text-sm text-muted-foreground">
                          {grade.sectionCount} {grade.sectionCount === 1 ? 'section' : 'sections'}
                        </TableCell>
                        <TableCell className="pl-3 pr-15 py-2 text-right">
                          <span className="font-semibold text-sm">{grade.studentCount}</span>
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </div>
          </motion.div>
            )}

            {/* Recent Activity Section */}
            {dashboardPreferences.recentActivity && (
              <motion.div 
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.4 }}
                className="rounded-sm border bg-background overflow-hidden"
              >
                <div className="p-4 border-b">
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="text-lg font-semibold">Recent Activity</h3>
                      <p className="text-sm text-muted-foreground">Latest actions across the system</p>
                    </div>
                    <Link href="/admin/audit-logs">
                      <Button variant="ghost" size="sm" className="gap-1 h-7 text-xs">
                        View All <ChevronRight className="h-3 w-3" />
                      </Button>
                    </Link>
                  </div>
                </div>
                <div className="p-0 max-h-[400px] overflow-y-auto [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none]">
                  <Table>
                    <TableHeader className="sticky top-0 bg-background z-10">
                      <TableRow>
                        <TableHead className="px-3 py-2 text-sm">User</TableHead>
                        <TableHead className="px-2 w-[100px] py-2 text-sm">Action</TableHead>
                        <TableHead className="px-3 py-2 text-sm">Description</TableHead>
                        <TableHead className="px-3 py-2 whitespace-nowrap text-sm">Time</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {recentActivities.length === 0 ? (
                        <TableRow>
                          <TableCell colSpan={4} className="px-6 text-center text-muted-foreground py-6 text-sm">
                            No recent activity
                          </TableCell>
                        </TableRow>
                      ) : (
                        recentActivities.map((activity) => (
                          <TableRow key={activity.id}>
                            <TableCell className="px-3 py-2">
                              <div className="flex items-center gap-1.5">
                                <Avatar className="h-5 w-5">
                                  <AvatarImage src={activity.user.image || undefined} />
                                  <AvatarFallback className="text-xs">{activity.user.initials}</AvatarFallback>
                                </Avatar>
                                <span className="font-medium text-sm truncate max-w-[120px]">{activity.user.name}</span>
                              </div>
                            </TableCell>
                            <TableCell className="px-2 py-2">
                              <Badge 
                                variant="outline" 
                                className={`font-normal text-xs px-1 py-0.5 whitespace-nowrap ${
                                  activity.status === "SUCCESS" 
                                    ? "bg-green-50 text-green-700 dark:bg-green-900/20 dark:text-green-400 border-green-200 dark:border-green-800"
                                    : activity.status === "FAILED"
                                    ? "bg-red-50 text-red-700 dark:bg-red-900/20 dark:text-red-400 border-red-200 dark:border-red-800"
                                    : "bg-yellow-50 text-yellow-700 dark:bg-yellow-900/20 dark:text-yellow-400 border-yellow-200 dark:border-yellow-800"
                                }`}
                              >
                                {activity.action}
                              </Badge>
                            </TableCell>
                            <TableCell className="px-3 py-2 text-muted-foreground">
                              <div 
                                className="max-w-[250px] line-clamp-2 text-sm" 
                                title={activity.details || ""}
                              >
                                {activity.details || "-"}
                              </div>
                            </TableCell>
                            <TableCell className="px-3 py-2 text-muted-foreground whitespace-nowrap text-sm">
                              {activity.time}
                            </TableCell>
                          </TableRow>
                        ))
                      )}
                    </TableBody>
                  </Table>
                </div>
              </motion.div>
            )}

            {/* Recent Tickets Section */}
            {dashboardPreferences.recentTickets && (
              <motion.div 
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.45 }}
                className="rounded-sm border bg-background overflow-hidden"
              >
                <div className="p-4 border-b">
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="text-lg font-semibold">Recent Tickets</h3>
                      <p className="text-sm text-muted-foreground">Latest help desk tickets</p>
                    </div>
                    <Link href="/admin/tickets/kanban">
                      <Button variant="ghost" size="sm" className="gap-1 h-7 text-xs">
                        View All <ChevronRight className="h-3 w-3" />
                      </Button>
                    </Link>
                  </div>
                </div>
                <div className="p-0 max-h-[400px] overflow-y-auto [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none]">
                  <Table>
                    <TableHeader className="sticky top-0 bg-background z-10">
                      <TableRow>
                        <TableHead className="px-3 py-2 text-sm">Title</TableHead>
                        <TableHead className="px-3 py-2 text-sm">Status</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {recentTickets.length === 0 ? (
                        <TableRow>
                          <TableCell colSpan={2} className="px-6 text-center text-muted-foreground py-6 text-sm">
                            No recent tickets
                          </TableCell>
                        </TableRow>
                      ) : (
                        recentTickets.map((ticket) => {
                          const studentName = ticket.createdBy 
                            ? `${ticket.createdBy.firstName} ${ticket.createdBy.lastName}`.trim()
                            : "Unknown";
                          const statusColors: Record<string, string> = {
                            OPEN: "bg-blue-100 text-blue-700 dark:bg-blue-900/20 dark:text-blue-400",
                            IN_PROGRESS: "bg-yellow-100 text-yellow-700 dark:bg-yellow-900/20 dark:text-yellow-400",
                            RESOLVED: "bg-green-100 text-green-700 dark:bg-green-900/20 dark:text-green-400",
                            CLOSED: "bg-gray-100 text-gray-700 dark:bg-gray-900/20 dark:text-gray-400",
                          };
                          return (
                            <TableRow key={ticket.id}>
                              <TableCell className="px-3 py-2">
                                <div className="flex flex-col">
                                  <span className="font-medium text-sm">{ticket.title}</span>
                                  <span className="text-xs text-muted-foreground">By {studentName}</span>
                                </div>
                              </TableCell>
                              <TableCell className="px-3 py-2">
                                <Badge 
                                  variant="outline" 
                                  className={`${statusColors[ticket.status] || "bg-gray-100 text-gray-700 dark:bg-gray-900/20 dark:text-gray-400"} border-0 font-normal text-xs px-1.5 py-0.5`}
                                >
                                  {ticket.status.replace("_", " ")}
                                </Badge>
                              </TableCell>
                            </TableRow>
                          );
                        })
                      )}
                    </TableBody>
                  </Table>
                </div>
              </motion.div>
            )}
          </div>
        )}

        {/* Upcoming Events Section */}
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4 }}
          className="pt-4"
        >
          <div className="flex items-center justify-between mb-8">
            <h2 className="text-2xl font-bold">Upcoming Events</h2>
            <Link href="/admin/events">
              <Button variant="ghost" size="sm" className="gap-1">
                View All <ChevronRight className="h-4 w-4" />
              </Button>
            </Link>
          </div>
          {upcomingEvents.length === 0 ? (
            <div className="text-center py-12 text-muted-foreground">
              <CalendarIcon className="h-12 w-12 mx-auto mb-4 opacity-50" />
              <p>No upcoming events scheduled</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {upcomingEvents.map((event) => (
                <AnimatedHikeCard
                  key={event.id}
                  title={event.title}
                  image={eventImages[event.id] || "https://images.unsplash.com/photo-1505373877841-8d25f7d46678?w=800&h=600&fit=crop"}
                  stats={[
                    {
                      icon: <CalendarIcon className="h-4 w-4" />,
                      label: formatEventDate(event.startDate),
                    },
                    ...(event.location ? [{
                      icon: <MapPin className="h-4 w-4" />,
                      label: event.location,
                    }] : []),
                  ]}
                  description={event.description || "No description available."}
                  href={`/admin/events/${event.id}`}
                />
              ))}
            </div>
          )}
        </motion.div>

      </div>
    </div>
  );
}