"use client";

import { useState, useEffect, useMemo } from "react";
import { format, startOfMonth, endOfMonth, startOfWeek, endOfWeek, subMonths, subWeeks, subDays } from "date-fns";
import {
  Calendar,
  Clock,
  Users,
  AlertTriangle,
  TrendingUp,
  Timer,
  BarChart3,
  User,
  Loader2,
  Search,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { Combobox } from "@/components/ui/combobox";
import { cn } from "@/lib/utils";
import { ReportTemplate } from "@/components/reports/report-template";
import { ExportButton, exportToCSV, generatePDF } from "@/components/reports/export-button";
import { TimeRangeFilter, TimeRange } from "@/components/reports/time-range-filter";
import {
  getDailyAttendanceReport,
  getMonthlyAttendanceReport,
  getIndividualStaffReport,
  getLateArrivalsReport,
  getWorkHoursSummaryReport,
  getPunctualityReport,
  getStaffListForReport,
  type DailyAttendanceReport,
  type MonthlyAttendanceReport,
  type IndividualStaffReport,
  type LateArrivalsReport,
  type WorkHoursSummary,
  type PunctualityReport,
} from "@/features/admin/reports/queries/get-staff-attendance-report";

type ReportType = "daily" | "monthly" | "individual" | "late" | "workhours" | "punctuality";

// Quick date range presets
type DatePreset = "today" | "yesterday" | "thisWeek" | "lastWeek" | "thisMonth" | "lastMonth" | "custom";

function getDateRangeFromPreset(preset: DatePreset): { from: Date; to: Date } {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  
  switch (preset) {
    case "today":
      return { from: today, to: today };
    case "yesterday":
      const yesterday = subDays(today, 1);
      return { from: yesterday, to: yesterday };
    case "thisWeek":
      return { from: startOfWeek(today, { weekStartsOn: 1 }), to: endOfWeek(today, { weekStartsOn: 1 }) };
    case "lastWeek":
      const lastWeekStart = startOfWeek(subWeeks(today, 1), { weekStartsOn: 1 });
      const lastWeekEnd = endOfWeek(subWeeks(today, 1), { weekStartsOn: 1 });
      return { from: lastWeekStart, to: lastWeekEnd };
    case "thisMonth":
      return { from: startOfMonth(today), to: endOfMonth(today) };
    case "lastMonth":
      return { from: startOfMonth(subMonths(today, 1)), to: endOfMonth(subMonths(today, 1)) };
    default:
      return { from: startOfMonth(today), to: endOfMonth(today) };
  }
}

// Date preset selector component
function DatePresetSelector({
  selectedPreset,
  onPresetChange,
  timeRange,
  onTimeRangeChange,
}: {
  selectedPreset: DatePreset;
  onPresetChange: (preset: DatePreset) => void;
  timeRange: TimeRange;
  onTimeRangeChange: (range: TimeRange) => void;
}) {
  const presets: { value: DatePreset; label: string }[] = [
    { value: "today", label: "Today" },
    { value: "yesterday", label: "Yesterday" },
    { value: "thisWeek", label: "This Week" },
    { value: "lastWeek", label: "Last Week" },
    { value: "thisMonth", label: "This Month" },
    { value: "lastMonth", label: "Last Month" },
    { value: "custom", label: "Custom" },
  ];

  return (
    <div className="flex items-center gap-3 flex-wrap">
      <div className="flex items-center gap-2">
        <Label className="text-sm text-muted-foreground whitespace-nowrap">Period:</Label>
        <Select
          value={selectedPreset}
          onValueChange={(v) => {
            const preset = v as DatePreset;
            onPresetChange(preset);
            if (preset !== "custom") {
              const range = getDateRangeFromPreset(preset);
              onTimeRangeChange({ from: range.from, to: range.to });
            }
          }}
        >
          <SelectTrigger className="w-[140px] h-9">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {presets.map((preset) => (
              <SelectItem key={preset.value} value={preset.value}>
                {preset.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      {selectedPreset === "custom" && (
        <TimeRangeFilter timeRange={timeRange} onTimeRangeChange={onTimeRangeChange} />
      )}
      {selectedPreset !== "custom" && timeRange.from && timeRange.to && (
        <span className="text-xs text-muted-foreground">
          {format(timeRange.from, "MMM d")} - {format(timeRange.to, "MMM d, yyyy")}
        </span>
      )}
    </div>
  );
}

// Search input component
function SearchInput({
  value,
  onChange,
  placeholder = "Search by name...",
}: {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
}) {
  return (
    <div className="relative">
      <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
      <Input
        type="text"
        placeholder={placeholder}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="pl-9 h-9 w-[200px]"
      />
    </div>
  );
}

export function StaffAttendanceReport() {
  const [activeTab, setActiveTab] = useState<ReportType>("daily");
  const [isLoading, setIsLoading] = useState(false);
  
  // Search
  const [searchQuery, setSearchQuery] = useState("");
  
  // Date presets
  const [datePreset, setDatePreset] = useState<DatePreset>("thisMonth");
  const [dailyDatePreset, setDailyDatePreset] = useState<DatePreset>("today");
  
  // Date filters
  const [selectedDate, setSelectedDate] = useState<Date>(new Date());
  const [selectedMonth, setSelectedMonth] = useState<number>(new Date().getMonth());
  const [selectedYear, setSelectedYear] = useState<number>(new Date().getFullYear());
  const [timeRange, setTimeRange] = useState<TimeRange>({
    from: startOfMonth(new Date()),
    to: endOfMonth(new Date()),
  });
  
  // Staff selection
  const [staffList, setStaffList] = useState<Array<{ id: string; name: string; designation: string }>>([]);
  const [selectedStaffId, setSelectedStaffId] = useState<string>("");
  
  // Report data
  const [dailyReport, setDailyReport] = useState<DailyAttendanceReport | null>(null);
  const [monthlyReport, setMonthlyReport] = useState<MonthlyAttendanceReport | null>(null);
  const [individualReport, setIndividualReport] = useState<IndividualStaffReport | null>(null);
  const [lateReport, setLateReport] = useState<LateArrivalsReport | null>(null);
  const [workHoursReport, setWorkHoursReport] = useState<WorkHoursSummary | null>(null);
  const [punctualityReport, setPunctualityReport] = useState<PunctualityReport | null>(null);

  // Reset search when switching tabs
  useEffect(() => {
    setSearchQuery("");
  }, [activeTab]);

  // Fetch staff list on mount
  useEffect(() => {
    async function fetchStaffList() {
      const staff = await getStaffListForReport();
      setStaffList(staff.map(s => ({ ...s, designation: s.designation.replace(/_/g, " ") })));
      if (staff.length > 0) {
        setSelectedStaffId(staff[0].id);
      }
    }
    fetchStaffList();
  }, []);

  // Fetch report data based on active tab
  useEffect(() => {
    async function fetchReport() {
      setIsLoading(true);
      try {
        switch (activeTab) {
          case "daily":
            const daily = await getDailyAttendanceReport(selectedDate);
            setDailyReport(daily);
            break;
          case "monthly":
            const monthly = await getMonthlyAttendanceReport(selectedYear, selectedMonth);
            setMonthlyReport(monthly);
            break;
          case "individual":
            if (selectedStaffId && timeRange.from && timeRange.to) {
              const individual = await getIndividualStaffReport(
                selectedStaffId,
                timeRange.from,
                timeRange.to
              );
              setIndividualReport(individual);
            }
            break;
          case "late":
            if (timeRange.from && timeRange.to) {
              const late = await getLateArrivalsReport(timeRange.from, timeRange.to);
              setLateReport(late);
            }
            break;
          case "workhours":
            if (timeRange.from && timeRange.to) {
              const workHours = await getWorkHoursSummaryReport(timeRange.from, timeRange.to);
              setWorkHoursReport(workHours);
            }
            break;
          case "punctuality":
            if (timeRange.from && timeRange.to) {
              const punctuality = await getPunctualityReport(timeRange.from, timeRange.to);
              setPunctualityReport(punctuality);
            }
            break;
        }
      } catch (error) {
        console.error("Error fetching report:", error);
      } finally {
        setIsLoading(false);
      }
    }
    fetchReport();
  }, [activeTab, selectedDate, selectedMonth, selectedYear, selectedStaffId, timeRange]);

  // Report tabs configuration
  const reportTabs = [
    { id: "daily", label: "Daily", icon: Calendar },
    { id: "monthly", label: "Monthly", icon: BarChart3 },
    { id: "individual", label: "Individual", icon: User },
    { id: "late", label: "Late Arrivals", icon: AlertTriangle },
    { id: "workhours", label: "Work Hours", icon: Timer },
    { id: "punctuality", label: "Punctuality", icon: TrendingUp },
  ];

  return (
    <div className="space-y-6">
      {/* Report Type Selection - Horizontal pills */}
      <div className="flex items-center gap-2 flex-wrap">
        {reportTabs.map((tab) => {
          const Icon = tab.icon;
          return (
            <Button
              key={tab.id}
              variant={activeTab === tab.id ? "default" : "outline"}
              size="sm"
              onClick={() => setActiveTab(tab.id as ReportType)}
              className={cn(
                "gap-2",
                activeTab === tab.id && "bg-primary text-primary-foreground"
              )}
            >
              <Icon className="h-4 w-4" />
              {tab.label}
            </Button>
          );
        })}
      </div>

      {/* Daily Report */}
      {activeTab === "daily" && (
        <DailyReportContent
          report={dailyReport}
          loading={isLoading}
          selectedDate={selectedDate}
          onDateChange={setSelectedDate}
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          datePreset={dailyDatePreset}
          onDatePresetChange={(preset) => {
            setDailyDatePreset(preset);
            if (preset !== "custom") {
              const range = getDateRangeFromPreset(preset);
              setSelectedDate(range.from);
            }
          }}
        />
      )}

      {/* Monthly Report */}
      {activeTab === "monthly" && (
        <MonthlyReportContent
          report={monthlyReport}
          loading={isLoading}
          selectedMonth={selectedMonth}
          selectedYear={selectedYear}
          onMonthChange={setSelectedMonth}
          onYearChange={setSelectedYear}
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
        />
      )}

      {/* Individual Report */}
      {activeTab === "individual" && (
        <IndividualReportContent
          report={individualReport}
          loading={isLoading}
          staffList={staffList}
          selectedStaffId={selectedStaffId}
          onStaffChange={setSelectedStaffId}
          timeRange={timeRange}
          onTimeRangeChange={setTimeRange}
          datePreset={datePreset}
          onDatePresetChange={setDatePreset}
        />
      )}

      {/* Late Arrivals Report */}
      {activeTab === "late" && (
        <LateArrivalsReportContent
          report={lateReport}
          loading={isLoading}
          timeRange={timeRange}
          onTimeRangeChange={setTimeRange}
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          datePreset={datePreset}
          onDatePresetChange={setDatePreset}
        />
      )}

      {/* Work Hours Report */}
      {activeTab === "workhours" && (
        <WorkHoursReportContent
          report={workHoursReport}
          loading={isLoading}
          timeRange={timeRange}
          onTimeRangeChange={setTimeRange}
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          datePreset={datePreset}
          onDatePresetChange={setDatePreset}
        />
      )}

      {/* Punctuality Report */}
      {activeTab === "punctuality" && (
        <PunctualityReportContent
          report={punctualityReport}
          loading={isLoading}
          timeRange={timeRange}
          onTimeRangeChange={setTimeRange}
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          datePreset={datePreset}
          onDatePresetChange={setDatePreset}
        />
      )}
    </div>
  );
}

// ============================================================================
// Daily Report Content
// ============================================================================

function DailyReportContent({
  report,
  loading,
  selectedDate,
  onDateChange,
  searchQuery,
  onSearchChange,
  datePreset,
  onDatePresetChange,
}: {
  report: DailyAttendanceReport | null;
  loading: boolean;
  selectedDate: Date;
  onDateChange: (date: Date) => void;
  searchQuery: string;
  onSearchChange: (query: string) => void;
  datePreset: DatePreset;
  onDatePresetChange: (preset: DatePreset) => void;
}) {
  // Filter records by search query
  const filteredRecords = useMemo(() => {
    if (!report) return [];
    if (!searchQuery.trim()) return report.records;
    const query = searchQuery.toLowerCase();
    return report.records.filter(
      (r) => r.staffName.toLowerCase().includes(query) || r.designation.toLowerCase().includes(query)
    );
  }, [report, searchQuery]);

  const summaryCards = report ? [
    { label: "Total Staff", value: report.totalStaff, color: "blue" as const },
    { label: "Present", value: report.present, color: "green" as const },
    { label: "Absent", value: report.absent, color: "orange" as const },
    { label: "Late", value: report.late, color: "purple" as const },
  ] : [];

  const handleExportCSV = () => {
    if (!report) return;
    exportToCSV(filteredRecords.map(r => ({
      "Staff Name": r.staffName,
      "Designation": r.designation,
      "Check-In": r.checkInTime || "—",
      "Check-Out": r.checkOutTime || "—",
      "Status": r.status,
      "Late By (min)": r.lateMinutes || "—",
      "Work Hours": r.workHours || "—",
    })), `Daily-Attendance-${report.date}`);
  };

  const handleExportPDF = () => {
    if (!report) return;
    generatePDF({
      title: "Daily Attendance Report",
      subtitle: `Attendance for ${format(new Date(report.date), "MMMM d, yyyy")}`,
      filename: `daily-attendance-${report.date}`,
      tableData: filteredRecords.map(r => ({
        "Staff Name": r.staffName,
        "Designation": r.designation,
        "Check-In": r.checkInTime || "—",
        "Check-Out": r.checkOutTime || "—",
        "Status": r.status,
        "Late By": r.lateMinutes ? `${r.lateMinutes} min` : "—",
        "Work Hours": r.workHours ? `${r.workHours}h` : "—",
      })),
      tableHeaders: ["Staff Name", "Designation", "Check-In", "Check-Out", "Status", "Late By", "Work Hours"],
      summaryCards,
      orientation: "landscape",
    });
  };

  // Daily presets (simpler set)
  const dailyPresets: { value: DatePreset; label: string }[] = [
    { value: "today", label: "Today" },
    { value: "yesterday", label: "Yesterday" },
    { value: "custom", label: "Pick Date" },
  ];

  return (
    <ReportTemplate
      title="Daily Attendance Report"
      subtitle="Staff attendance for a specific day"
      summaryCards={summaryCards}
      reportId="daily-attendance-report"
      exportButton={<ExportButton onExportPDF={handleExportPDF} onExportCSV={handleExportCSV} />}
      filters={
        <div className="flex items-center gap-4 flex-wrap">
          <div className="flex items-center gap-2">
            <Label className="text-sm text-muted-foreground whitespace-nowrap">Date:</Label>
            <Select
              value={datePreset}
              onValueChange={(v) => {
                const preset = v as DatePreset;
                onDatePresetChange(preset);
                if (preset !== "custom") {
                  const range = getDateRangeFromPreset(preset);
                  onDateChange(range.from);
                }
              }}
            >
              <SelectTrigger className="w-[130px] h-9">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {dailyPresets.map((preset) => (
                  <SelectItem key={preset.value} value={preset.value}>
                    {preset.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          {datePreset === "custom" && (
            <TimeRangeFilter
              timeRange={{ from: selectedDate, to: selectedDate }}
              onTimeRangeChange={(range) => range.from && onDateChange(range.from)}
            />
          )}
          {datePreset !== "custom" && (
            <span className="text-xs text-muted-foreground">
              {format(selectedDate, "EEEE, MMMM d, yyyy")}
            </span>
          )}
          <SearchInput value={searchQuery} onChange={onSearchChange} placeholder="Search staff..." />
        </div>
      }
    >
      {loading ? (
        <div className="flex items-center justify-center py-12">
          <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
        </div>
      ) : report ? (
        <Table>
          <TableHeader>
            <TableRow className="bg-slate-50 dark:bg-gray-800 hover:bg-slate-50">
              <TableHead className="text-sm font-medium">Staff Name</TableHead>
              <TableHead className="text-sm font-medium">Designation</TableHead>
              <TableHead className="text-sm font-medium">Check-In</TableHead>
              <TableHead className="text-sm font-medium">Check-Out</TableHead>
              <TableHead className="text-sm font-medium">Status</TableHead>
              <TableHead className="text-sm font-medium">Late By</TableHead>
              <TableHead className="text-sm font-medium text-right">Work Hours</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filteredRecords.length === 0 ? (
              <TableRow>
                <TableCell colSpan={7} className="text-center py-12 text-muted-foreground">
                  {searchQuery ? "No staff found matching your search" : "No attendance records found"}
                </TableCell>
              </TableRow>
            ) : (
              filteredRecords.map((record) => (
                <TableRow key={record.staffId} className="hover:bg-muted/50">
                  <TableCell className="text-sm font-medium">{record.staffName}</TableCell>
                  <TableCell className="text-sm text-muted-foreground">{record.designation}</TableCell>
                  <TableCell className="text-sm">
                    {record.checkInTime ? (
                      <span className="font-mono text-emerald-600">{record.checkInTime}</span>
                    ) : "—"}
                  </TableCell>
                  <TableCell className="text-sm">
                    {record.checkOutTime ? (
                      <span className="font-mono text-amber-600">{record.checkOutTime}</span>
                    ) : "—"}
                  </TableCell>
                  <TableCell>
                    <Badge variant="outline" className={cn(
                      "text-xs",
                      record.status === "Present" && "bg-emerald-50 text-emerald-700 border-emerald-200",
                      record.status === "Late" && "bg-amber-50 text-amber-700 border-amber-200",
                      record.status === "Absent" && "bg-red-50 text-red-700 border-red-200"
                    )}>
                      {record.status}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-sm">
                    {record.lateMinutes ? (
                      <span className="text-amber-600">{record.lateMinutes} min</span>
                    ) : "—"}
                  </TableCell>
                  <TableCell className="text-sm text-right font-medium">
                    {record.workHours !== null ? `${record.workHours}h` : "—"}
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      ) : (
        <div className="text-center py-12 text-muted-foreground">No data available</div>
      )}
    </ReportTemplate>
  );
}

// ============================================================================
// Monthly Report Content
// ============================================================================

function MonthlyReportContent({
  report,
  loading,
  selectedMonth,
  selectedYear,
  onMonthChange,
  onYearChange,
  searchQuery,
  onSearchChange,
}: {
  report: MonthlyAttendanceReport | null;
  loading: boolean;
  selectedMonth: number;
  selectedYear: number;
  onMonthChange: (month: number) => void;
  onYearChange: (year: number) => void;
  searchQuery: string;
  onSearchChange: (query: string) => void;
}) {
  // Filter records by search query
  const filteredRecords = useMemo(() => {
    if (!report) return [];
    if (!searchQuery.trim()) return report.summary;
    const query = searchQuery.toLowerCase();
    return report.summary.filter(
      (r) => r.staffName.toLowerCase().includes(query) || r.designation.toLowerCase().includes(query)
    );
  }, [report, searchQuery]);

  const summaryCards = report ? [
    { label: "Working Days", value: report.workingDays, color: "blue" as const },
    { label: "Avg Attendance", value: `${report.overallStats.averageAttendanceRate}%`, color: "green" as const },
    { label: "Avg Punctuality", value: `${report.overallStats.averagePunctualityRate}%`, color: "purple" as const },
    { label: "Avg Work Hours", value: `${report.overallStats.averageWorkHours}h`, color: "orange" as const },
  ] : [];

  const handleExportCSV = () => {
    if (!report) return;
    exportToCSV(filteredRecords.map(r => ({
      "Staff Name": r.staffName,
      "Designation": r.designation,
      "Present Days": r.presentDays,
      "Absent Days": r.absentDays,
      "Late Days": r.lateDays,
      "Total Hours": r.totalWorkHours,
      "Attendance %": r.attendanceRate,
      "Punctuality %": r.punctualityRate,
    })), `Monthly-Attendance-${report.month}`);
  };

  const handleExportPDF = () => {
    if (!report) return;
    generatePDF({
      title: "Monthly Attendance Summary",
      subtitle: `${report.monthName} ${report.year}`,
      filename: `monthly-attendance-${report.month}`,
      tableData: filteredRecords.map(r => ({
        "Staff Name": r.staffName,
        "Designation": r.designation,
        "Present": r.presentDays,
        "Absent": r.absentDays,
        "Late": r.lateDays,
        "Hours": `${r.totalWorkHours}h`,
        "Attendance": `${r.attendanceRate}%`,
        "Punctuality": `${r.punctualityRate}%`,
      })),
      tableHeaders: ["Staff Name", "Designation", "Present", "Absent", "Late", "Hours", "Attendance", "Punctuality"],
      summaryCards,
      orientation: "landscape",
    });
  };

  return (
    <ReportTemplate
      title="Monthly Attendance Summary"
      subtitle="Overview of staff attendance for the month"
      summaryCards={summaryCards}
      reportId="monthly-attendance-report"
      exportButton={<ExportButton onExportPDF={handleExportPDF} onExportCSV={handleExportCSV} />}
      filters={
        <div className="flex items-center gap-4 flex-wrap">
          <div className="flex items-center gap-2">
            <Label className="text-sm text-muted-foreground">Month:</Label>
            <Select value={String(selectedMonth)} onValueChange={(v) => onMonthChange(Number(v))}>
              <SelectTrigger className="w-[130px] h-9">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {Array.from({ length: 12 }, (_, i) => (
                  <SelectItem key={i} value={String(i)}>
                    {format(new Date(2024, i, 1), "MMMM")}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="flex items-center gap-2">
            <Label className="text-sm text-muted-foreground">Year:</Label>
            <Select value={String(selectedYear)} onValueChange={(v) => onYearChange(Number(v))}>
              <SelectTrigger className="w-[100px] h-9">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {[2023, 2024, 2025].map((year) => (
                  <SelectItem key={year} value={String(year)}>{year}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <SearchInput value={searchQuery} onChange={onSearchChange} placeholder="Search staff..." />
        </div>
      }
    >
      {loading ? (
        <div className="flex items-center justify-center py-12">
          <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
        </div>
      ) : report ? (
        <Table>
          <TableHeader>
            <TableRow className="bg-slate-50 dark:bg-gray-800 hover:bg-slate-50">
              <TableHead className="text-sm font-medium">Staff Name</TableHead>
              <TableHead className="text-sm font-medium">Designation</TableHead>
              <TableHead className="text-sm font-medium text-center">Present</TableHead>
              <TableHead className="text-sm font-medium text-center">Absent</TableHead>
              <TableHead className="text-sm font-medium text-center">Late</TableHead>
              <TableHead className="text-sm font-medium text-center">Hours</TableHead>
              <TableHead className="text-sm font-medium text-center">Attendance</TableHead>
              <TableHead className="text-sm font-medium text-center">Punctuality</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filteredRecords.length === 0 ? (
              <TableRow>
                <TableCell colSpan={8} className="text-center py-12 text-muted-foreground">
                  {searchQuery ? "No staff found matching your search" : "No data available"}
                </TableCell>
              </TableRow>
            ) : (
              filteredRecords.map((record) => (
                <TableRow key={record.staffId} className="hover:bg-muted/50">
                  <TableCell className="text-sm font-medium">{record.staffName}</TableCell>
                  <TableCell className="text-sm text-muted-foreground">{record.designation}</TableCell>
                  <TableCell className="text-sm text-center text-emerald-600 font-medium">{record.presentDays}</TableCell>
                  <TableCell className="text-sm text-center text-red-600 font-medium">{record.absentDays}</TableCell>
                  <TableCell className="text-sm text-center text-amber-600 font-medium">{record.lateDays}</TableCell>
                  <TableCell className="text-sm text-center">{record.totalWorkHours}h</TableCell>
                  <TableCell className="text-center">
                    <Badge variant="outline" className={cn("text-xs",
                      record.attendanceRate >= 90 && "bg-emerald-50 text-emerald-700 border-emerald-200",
                      record.attendanceRate >= 75 && record.attendanceRate < 90 && "bg-amber-50 text-amber-700 border-amber-200",
                      record.attendanceRate < 75 && "bg-red-50 text-red-700 border-red-200"
                    )}>
                      {record.attendanceRate}%
                    </Badge>
                  </TableCell>
                  <TableCell className="text-center">
                    <Badge variant="outline" className={cn("text-xs",
                      record.punctualityRate >= 90 && "bg-emerald-50 text-emerald-700 border-emerald-200",
                      record.punctualityRate >= 75 && record.punctualityRate < 90 && "bg-amber-50 text-amber-700 border-amber-200",
                      record.punctualityRate < 75 && "bg-red-50 text-red-700 border-red-200"
                    )}>
                      {record.punctualityRate}%
                    </Badge>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      ) : (
        <div className="text-center py-12 text-muted-foreground">No data available</div>
      )}
    </ReportTemplate>
  );
}

// ============================================================================
// Individual Report Content
// ============================================================================

function IndividualReportContent({
  report,
  loading,
  staffList,
  selectedStaffId,
  onStaffChange,
  timeRange,
  onTimeRangeChange,
  datePreset,
  onDatePresetChange,
}: {
  report: IndividualStaffReport | null;
  loading: boolean;
  staffList: Array<{ id: string; name: string; designation: string }>;
  selectedStaffId: string;
  onStaffChange: (id: string) => void;
  timeRange: TimeRange;
  onTimeRangeChange: (range: TimeRange) => void;
  datePreset: DatePreset;
  onDatePresetChange: (preset: DatePreset) => void;
}) {
  const summaryCards = report ? [
    { label: "Present Days", value: report.presentDays, color: "green" as const },
    { label: "Absent Days", value: report.absentDays, color: "orange" as const },
    { label: "Attendance Rate", value: `${report.attendanceRate}%`, color: "blue" as const },
    { label: "Punctuality Rate", value: `${report.punctualityRate}%`, color: "purple" as const },
  ] : [];

  const handleExportCSV = () => {
    if (!report) return;
    exportToCSV(report.records.map(r => ({
      "Date": r.date,
      "Check-In": r.checkInTime || "—",
      "Check-Out": r.checkOutTime || "—",
      "Status": r.status,
      "Late By (min)": r.lateMinutes || "—",
      "Work Hours": r.workHours || "—",
    })), `Staff-Attendance-${report.staffName}`);
  };

  const handleExportPDF = () => {
    if (!report) return;
    generatePDF({
      title: `Attendance Report: ${report.staffName}`,
      subtitle: `${report.designation} | ${report.dateRange.from} to ${report.dateRange.to}`,
      filename: `staff-attendance-${report.staffName}`,
      tableData: report.records.map(r => ({
        "Date": format(new Date(r.date), "MMM d, yyyy"),
        "Check-In": r.checkInTime || "—",
        "Check-Out": r.checkOutTime || "—",
        "Status": r.status,
        "Late By": r.lateMinutes ? `${r.lateMinutes} min` : "—",
        "Work Hours": r.workHours ? `${r.workHours}h` : "—",
      })),
      tableHeaders: ["Date", "Check-In", "Check-Out", "Status", "Late By", "Work Hours"],
      summaryCards,
      orientation: "portrait",
    });
  };

  return (
    <ReportTemplate
      title="Individual Staff Report"
      subtitle="Detailed attendance history for a specific staff member"
      summaryCards={summaryCards}
      reportId="individual-staff-report"
      exportButton={<ExportButton onExportPDF={handleExportPDF} onExportCSV={handleExportCSV} />}
      filters={
        <div className="flex items-center gap-4 flex-wrap">
          <div className="flex items-center gap-2">
            <Label className="text-sm text-muted-foreground">Staff:</Label>
            <Combobox
              options={staffList.map((staff) => ({
                value: staff.id,
                label: staff.name,
                searchText: staff.designation,
              }))}
              value={selectedStaffId}
              onValueChange={onStaffChange}
              placeholder="Select staff..."
              searchPlaceholder="Search by name or designation..."
              emptyMessage="No staff found."
              className="w-[220px] h-9"
            />
          </div>
          <DatePresetSelector
            selectedPreset={datePreset}
            onPresetChange={onDatePresetChange}
            timeRange={timeRange}
            onTimeRangeChange={onTimeRangeChange}
          />
        </div>
      }
    >
      {loading ? (
        <div className="flex items-center justify-center py-12">
          <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
        </div>
      ) : report ? (
        <Table>
          <TableHeader>
            <TableRow className="bg-slate-50 dark:bg-gray-800 hover:bg-slate-50">
              <TableHead className="text-sm font-medium">Date</TableHead>
              <TableHead className="text-sm font-medium">Check-In</TableHead>
              <TableHead className="text-sm font-medium">Check-Out</TableHead>
              <TableHead className="text-sm font-medium">Status</TableHead>
              <TableHead className="text-sm font-medium">Late By</TableHead>
              <TableHead className="text-sm font-medium text-right">Work Hours</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {report.records.map((record) => (
              <TableRow key={record.date} className="hover:bg-muted/50">
                <TableCell className="text-sm font-medium">{format(new Date(record.date), "EEE, MMM d")}</TableCell>
                <TableCell className="text-sm">
                  {record.checkInTime ? <span className="font-mono text-emerald-600">{record.checkInTime}</span> : "—"}
                </TableCell>
                <TableCell className="text-sm">
                  {record.checkOutTime ? <span className="font-mono text-amber-600">{record.checkOutTime}</span> : "—"}
                </TableCell>
                <TableCell>
                  <Badge variant="outline" className={cn("text-xs",
                    record.status === "Present" && "bg-emerald-50 text-emerald-700 border-emerald-200",
                    record.status === "Late" && "bg-amber-50 text-amber-700 border-amber-200",
                    record.status === "Absent" && "bg-red-50 text-red-700 border-red-200"
                  )}>
                    {record.status}
                  </Badge>
                </TableCell>
                <TableCell className="text-sm">
                  {record.lateMinutes ? <span className="text-amber-600">{record.lateMinutes} min</span> : "—"}
                </TableCell>
                <TableCell className="text-sm text-right font-medium">
                  {record.workHours !== null ? `${record.workHours}h` : "—"}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      ) : (
        <div className="text-center py-12 text-muted-foreground">Select a staff member to view their report</div>
      )}
    </ReportTemplate>
  );
}

// ============================================================================
// Late Arrivals Report Content
// ============================================================================

function LateArrivalsReportContent({
  report,
  loading,
  timeRange,
  onTimeRangeChange,
  searchQuery,
  onSearchChange,
  datePreset,
  onDatePresetChange,
}: {
  report: LateArrivalsReport | null;
  loading: boolean;
  timeRange: TimeRange;
  onTimeRangeChange: (range: TimeRange) => void;
  searchQuery: string;
  onSearchChange: (query: string) => void;
  datePreset: DatePreset;
  onDatePresetChange: (preset: DatePreset) => void;
}) {
  // Filter records by search query
  const filteredRecords = useMemo(() => {
    if (!report) return [];
    if (!searchQuery.trim()) return report.records;
    const query = searchQuery.toLowerCase();
    return report.records.filter(
      (r) => r.staffName.toLowerCase().includes(query) || r.designation.toLowerCase().includes(query)
    );
  }, [report, searchQuery]);

  const summaryCards = report ? [
    { label: "Total Late Arrivals", value: report.summary.totalLateArrivals, color: "orange" as const },
    { label: "Staff Affected", value: report.summary.uniqueStaffLate, color: "blue" as const },
    { label: "Total Late Minutes", value: report.summary.totalLateMinutes, color: "purple" as const },
    { label: "Avg Late Minutes", value: report.summary.averageLateMinutes, color: "green" as const },
  ] : [];

  const handleExportCSV = () => {
    if (!report) return;
    exportToCSV(filteredRecords.map(r => ({
      "Date": r.date,
      "Staff Name": r.staffName,
      "Designation": r.designation,
      "Check-In Time": r.checkInTime,
      "Late By (min)": r.lateMinutes,
    })), "Late-Arrivals-Report");
  };

  const handleExportPDF = () => {
    if (!report) return;
    generatePDF({
      title: "Late Arrivals Report",
      subtitle: `${report.dateRange.from} to ${report.dateRange.to}`,
      filename: "late-arrivals-report",
      tableData: filteredRecords.map(r => ({
        "Date": format(new Date(r.date), "MMM d, yyyy"),
        "Staff Name": r.staffName,
        "Designation": r.designation,
        "Check-In": r.checkInTime,
        "Late By": `${r.lateMinutes} min`,
      })),
      tableHeaders: ["Date", "Staff Name", "Designation", "Check-In", "Late By"],
      summaryCards,
      orientation: "portrait",
    });
  };

  return (
    <ReportTemplate
      title="Late Arrivals Report"
      subtitle="Staff who arrived after the threshold time"
      summaryCards={summaryCards}
      reportId="late-arrivals-report"
      exportButton={<ExportButton onExportPDF={handleExportPDF} onExportCSV={handleExportCSV} />}
      filters={
        <div className="flex items-center gap-4 flex-wrap">
          <DatePresetSelector
            selectedPreset={datePreset}
            onPresetChange={onDatePresetChange}
            timeRange={timeRange}
            onTimeRangeChange={onTimeRangeChange}
          />
          <SearchInput value={searchQuery} onChange={onSearchChange} placeholder="Search staff..." />
        </div>
      }
    >
      {loading ? (
        <div className="flex items-center justify-center py-12">
          <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
        </div>
      ) : report ? (
        <Table>
          <TableHeader>
            <TableRow className="bg-slate-50 dark:bg-gray-800 hover:bg-slate-50">
              <TableHead className="text-sm font-medium">Date</TableHead>
              <TableHead className="text-sm font-medium">Staff Name</TableHead>
              <TableHead className="text-sm font-medium">Designation</TableHead>
              <TableHead className="text-sm font-medium">Check-In Time</TableHead>
              <TableHead className="text-sm font-medium text-right">Late By</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filteredRecords.length === 0 ? (
              <TableRow>
                <TableCell colSpan={5} className="text-center py-12 text-muted-foreground">
                  {searchQuery ? "No staff found matching your search" : "No late arrivals found for the selected period"}
                </TableCell>
              </TableRow>
            ) : (
              filteredRecords.map((record, idx) => (
                <TableRow key={`${record.staffId}-${record.date}-${idx}`} className="hover:bg-muted/50">
                  <TableCell className="text-sm font-medium">{format(new Date(record.date), "EEE, MMM d")}</TableCell>
                  <TableCell className="text-sm">{record.staffName}</TableCell>
                  <TableCell className="text-sm text-muted-foreground">{record.designation}</TableCell>
                  <TableCell className="text-sm font-mono">{record.checkInTime}</TableCell>
                  <TableCell className="text-sm text-right">
                    <span className="text-amber-600 font-medium">{record.lateMinutes} min</span>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      ) : (
        <div className="text-center py-12 text-muted-foreground">No data available</div>
      )}
    </ReportTemplate>
  );
}

// ============================================================================
// Work Hours Report Content
// ============================================================================

function WorkHoursReportContent({
  report,
  loading,
  timeRange,
  onTimeRangeChange,
  searchQuery,
  onSearchChange,
  datePreset,
  onDatePresetChange,
}: {
  report: WorkHoursSummary | null;
  loading: boolean;
  timeRange: TimeRange;
  onTimeRangeChange: (range: TimeRange) => void;
  searchQuery: string;
  onSearchChange: (query: string) => void;
  datePreset: DatePreset;
  onDatePresetChange: (preset: DatePreset) => void;
}) {
  // Filter records by search query
  const filteredRecords = useMemo(() => {
    if (!report) return [];
    if (!searchQuery.trim()) return report.records;
    const query = searchQuery.toLowerCase();
    return report.records.filter(
      (r) => r.staffName.toLowerCase().includes(query) || r.designation.toLowerCase().includes(query)
    );
  }, [report, searchQuery]);

  const summaryCards = report ? [
    { label: "Total Work Hours", value: `${report.overallStats.totalWorkHours}h`, color: "blue" as const },
    { label: "Avg Hours/Staff", value: `${report.overallStats.averageWorkHours}h`, color: "green" as const },
    { label: "Above Average", value: report.overallStats.staffAboveAverage, color: "purple" as const },
    { label: "Below Average", value: report.overallStats.staffBelowAverage, color: "orange" as const },
  ] : [];

  const handleExportCSV = () => {
    if (!report) return;
    exportToCSV(filteredRecords.map(r => ({
      "Staff Name": r.staffName,
      "Designation": r.designation,
      "Days Worked": r.daysWorked,
      "Total Hours": r.totalWorkHours,
      "Avg Hours/Day": r.averageWorkHours,
      "Shortest Day": r.shortestDay || "—",
      "Longest Day": r.longestDay || "—",
    })), "Work-Hours-Summary");
  };

  const handleExportPDF = () => {
    if (!report) return;
    generatePDF({
      title: "Work Hours Summary",
      subtitle: `${report.dateRange.from} to ${report.dateRange.to}`,
      filename: "work-hours-summary",
      tableData: filteredRecords.map(r => ({
        "Staff Name": r.staffName,
        "Designation": r.designation,
        "Days": r.daysWorked,
        "Total": `${r.totalWorkHours}h`,
        "Avg/Day": `${r.averageWorkHours}h`,
        "Min": r.shortestDay ? `${r.shortestDay}h` : "—",
        "Max": r.longestDay ? `${r.longestDay}h` : "—",
      })),
      tableHeaders: ["Staff Name", "Designation", "Days", "Total", "Avg/Day", "Min", "Max"],
      summaryCards,
      orientation: "landscape",
    });
  };

  return (
    <ReportTemplate
      title="Work Hours Summary"
      subtitle="Total work hours analysis for all staff"
      summaryCards={summaryCards}
      reportId="work-hours-report"
      exportButton={<ExportButton onExportPDF={handleExportPDF} onExportCSV={handleExportCSV} />}
      filters={
        <div className="flex items-center gap-4 flex-wrap">
          <DatePresetSelector
            selectedPreset={datePreset}
            onPresetChange={onDatePresetChange}
            timeRange={timeRange}
            onTimeRangeChange={onTimeRangeChange}
          />
          <SearchInput value={searchQuery} onChange={onSearchChange} placeholder="Search staff..." />
        </div>
      }
    >
      {loading ? (
        <div className="flex items-center justify-center py-12">
          <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
        </div>
      ) : report ? (
        <Table>
          <TableHeader>
            <TableRow className="bg-slate-50 dark:bg-gray-800 hover:bg-slate-50">
              <TableHead className="text-sm font-medium">Staff Name</TableHead>
              <TableHead className="text-sm font-medium">Designation</TableHead>
              <TableHead className="text-sm font-medium text-center">Days Worked</TableHead>
              <TableHead className="text-sm font-medium text-center">Total Hours</TableHead>
              <TableHead className="text-sm font-medium text-center">Avg Hours/Day</TableHead>
              <TableHead className="text-sm font-medium text-center">Shortest</TableHead>
              <TableHead className="text-sm font-medium text-center">Longest</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filteredRecords.length === 0 ? (
              <TableRow>
                <TableCell colSpan={7} className="text-center py-12 text-muted-foreground">
                  {searchQuery ? "No staff found matching your search" : "No data available"}
                </TableCell>
              </TableRow>
            ) : (
              filteredRecords.map((record) => (
                <TableRow key={record.staffId} className="hover:bg-muted/50">
                  <TableCell className="text-sm font-medium">{record.staffName}</TableCell>
                  <TableCell className="text-sm text-muted-foreground">{record.designation}</TableCell>
                  <TableCell className="text-sm text-center">{record.daysWorked}</TableCell>
                  <TableCell className="text-sm text-center font-medium">{record.totalWorkHours}h</TableCell>
                  <TableCell className="text-center">
                    <Badge variant="outline" className={cn("text-xs",
                      record.averageWorkHours >= (report?.overallStats.averageWorkHours || 0)
                        ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                        : "bg-amber-50 text-amber-700 border-amber-200"
                    )}>
                      {record.averageWorkHours}h
                    </Badge>
                  </TableCell>
                  <TableCell className="text-sm text-center text-muted-foreground">
                    {record.shortestDay !== null ? `${record.shortestDay}h` : "—"}
                  </TableCell>
                  <TableCell className="text-sm text-center text-muted-foreground">
                    {record.longestDay !== null ? `${record.longestDay}h` : "—"}
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      ) : (
        <div className="text-center py-12 text-muted-foreground">No data available</div>
      )}
    </ReportTemplate>
  );
}

// ============================================================================
// Punctuality Report Content
// ============================================================================

function PunctualityReportContent({
  report,
  loading,
  timeRange,
  onTimeRangeChange,
  searchQuery,
  onSearchChange,
  datePreset,
  onDatePresetChange,
}: {
  report: PunctualityReport | null;
  loading: boolean;
  timeRange: TimeRange;
  onTimeRangeChange: (range: TimeRange) => void;
  searchQuery: string;
  onSearchChange: (query: string) => void;
  datePreset: DatePreset;
  onDatePresetChange: (preset: DatePreset) => void;
}) {
  // Filter records by search query
  const filteredRecords = useMemo(() => {
    if (!report) return [];
    const records = report.records.filter(r => r.totalDays > 0);
    if (!searchQuery.trim()) return records;
    const query = searchQuery.toLowerCase();
    return records.filter(
      (r) => r.staffName.toLowerCase().includes(query) || r.designation.toLowerCase().includes(query)
    );
  }, [report, searchQuery]);

  const summaryCards = report ? [
    { label: "Avg Punctuality Rate", value: `${report.overallStats.averagePunctualityRate}%`, color: "blue" as const },
    { label: "Always On Time", value: report.overallStats.staffAlwaysOnTime, color: "green" as const },
    { label: "Frequently Late (>20%)", value: report.overallStats.staffFrequentlyLate, color: "orange" as const },
  ] : [];

  const handleExportCSV = () => {
    if (!report) return;
    exportToCSV(filteredRecords.map(r => ({
      "Staff Name": r.staffName,
      "Designation": r.designation,
      "Days Present": r.totalDays,
      "On Time": r.onTimeDays,
      "Late": r.lateDays,
      "Total Late Minutes": r.totalLateMinutes,
      "Punctuality %": r.punctualityRate,
    })), "Punctuality-Report");
  };

  const handleExportPDF = () => {
    if (!report) return;
    generatePDF({
      title: "Punctuality Analysis",
      subtitle: `${report.dateRange.from} to ${report.dateRange.to}`,
      filename: "punctuality-report",
      tableData: filteredRecords.map(r => ({
        "Staff Name": r.staffName,
        "Designation": r.designation,
        "Present": r.totalDays,
        "On Time": r.onTimeDays,
        "Late": r.lateDays,
        "Late Min": r.totalLateMinutes,
        "Rate": `${r.punctualityRate}%`,
      })),
      tableHeaders: ["Staff Name", "Designation", "Present", "On Time", "Late", "Late Min", "Rate"],
      summaryCards,
      orientation: "landscape",
    });
  };

  return (
    <ReportTemplate
      title="Punctuality Analysis"
      subtitle="On-time vs late arrival analysis for all staff"
      summaryCards={summaryCards}
      reportId="punctuality-report"
      exportButton={<ExportButton onExportPDF={handleExportPDF} onExportCSV={handleExportCSV} />}
      filters={
        <div className="flex items-center gap-4 flex-wrap">
          <DatePresetSelector
            selectedPreset={datePreset}
            onPresetChange={onDatePresetChange}
            timeRange={timeRange}
            onTimeRangeChange={onTimeRangeChange}
          />
          <SearchInput value={searchQuery} onChange={onSearchChange} placeholder="Search staff..." />
        </div>
      }
    >
      {loading ? (
        <div className="flex items-center justify-center py-12">
          <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
        </div>
      ) : report ? (
        <Table>
          <TableHeader>
            <TableRow className="bg-slate-50 dark:bg-gray-800 hover:bg-slate-50">
              <TableHead className="text-sm font-medium">Staff Name</TableHead>
              <TableHead className="text-sm font-medium">Designation</TableHead>
              <TableHead className="text-sm font-medium text-center">Days Present</TableHead>
              <TableHead className="text-sm font-medium text-center">On Time</TableHead>
              <TableHead className="text-sm font-medium text-center">Late</TableHead>
              <TableHead className="text-sm font-medium text-center">Late Minutes</TableHead>
              <TableHead className="text-sm font-medium text-center">Punctuality</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filteredRecords.length === 0 ? (
              <TableRow>
                <TableCell colSpan={7} className="text-center py-12 text-muted-foreground">
                  {searchQuery ? "No staff found matching your search" : "No data available"}
                </TableCell>
              </TableRow>
            ) : (
              filteredRecords.map((record) => (
                <TableRow key={record.staffId} className="hover:bg-muted/50">
                  <TableCell className="text-sm font-medium">{record.staffName}</TableCell>
                  <TableCell className="text-sm text-muted-foreground">{record.designation}</TableCell>
                  <TableCell className="text-sm text-center">{record.totalDays}</TableCell>
                  <TableCell className="text-sm text-center text-emerald-600 font-medium">{record.onTimeDays}</TableCell>
                  <TableCell className="text-sm text-center text-amber-600 font-medium">{record.lateDays}</TableCell>
                  <TableCell className="text-sm text-center text-muted-foreground">{record.totalLateMinutes}</TableCell>
                  <TableCell className="text-center">
                    <Badge variant="outline" className={cn("text-xs",
                      record.punctualityRate === 100 && "bg-emerald-50 text-emerald-700 border-emerald-200",
                      record.punctualityRate >= 80 && record.punctualityRate < 100 && "bg-blue-50 text-blue-700 border-blue-200",
                      record.punctualityRate >= 60 && record.punctualityRate < 80 && "bg-amber-50 text-amber-700 border-amber-200",
                      record.punctualityRate < 60 && "bg-red-50 text-red-700 border-red-200"
                    )}>
                      {record.punctualityRate}%
                    </Badge>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      ) : (
        <div className="text-center py-12 text-muted-foreground">No data available</div>
      )}
    </ReportTemplate>
  );
}
