"use client";

import { useState, useEffect } from "react";
import { ReportTemplate } from "@/components/reports/report-template";
import { ExportButton, exportToCSV, generatePDF } from "@/components/reports/export-button";
import { TimeRangeFilter, TimeRange } from "@/components/reports/time-range-filter";
import { getTicketAnalyticsReport, TicketAnalyticsReportItem } from "@/features/admin/reports/queries/get-ticket-analytics-report";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { Loader2 } from "lucide-react";
import { TicketStatus, TicketType, TicketPriority } from "@prisma/client";

export function TicketAnalyticsReport() {
  const [data, setData] = useState<TicketAnalyticsReportItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [timeRange, setTimeRange] = useState<TimeRange>({
    from: null,
    to: null,
  });
  const [status, setStatus] = useState<string>("all");
  const [type, setType] = useState<string>("all");
  const [priority, setPriority] = useState<string>("all");

  useEffect(() => {
    loadData();
  }, [timeRange, status, type, priority]);

  const loadData = async () => {
    setLoading(true);
    try {
      const result = await getTicketAnalyticsReport(
        timeRange.from || undefined,
        timeRange.to || undefined,
        status !== "all" ? (status as TicketStatus) : undefined,
        type !== "all" ? (type as TicketType) : undefined,
        priority !== "all" ? (priority as TicketPriority) : undefined
      );
      setData(result);
    } catch (error) {
      console.error("Error loading report:", error);
    } finally {
      setLoading(false);
    }
  };

  const totalTickets = data.length;
  const resolvedTickets = data.filter(t => t.status === "RESOLVED").length;
  const pendingTickets = data.filter(t => t.status === "PENDING" || t.status === "IN_PROGRESS").length;
  const avgResolutionTime = data.filter(t => t.resolutionTime !== null).length > 0
    ? Math.round(data.filter(t => t.resolutionTime !== null).reduce((sum, t) => sum + (t.resolutionTime || 0), 0) / data.filter(t => t.resolutionTime !== null).length)
    : 0;

  const summaryCards = [
    {
      label: "Total Tickets",
      value: totalTickets,
      color: "blue" as const,
    },
    {
      label: "Resolved",
      value: resolvedTickets,
      color: "green" as const,
    },
    {
      label: "Pending",
      value: pendingTickets,
      color: "orange" as const,
    },
    {
      label: "Avg Resolution (Days)",
      value: avgResolutionTime,
      color: "purple" as const,
    },
  ];

  const handleExportPDF = () => {
    const tableData = data.map((item) => ({
      "Title": item.title,
      "Type": item.type,
      "Status": item.status,
      "Priority": item.priority,
      "Created By": item.createdBy,
      "Created Date": new Date(item.createdDate).toLocaleDateString(),
      "Assigned To": item.assignedTo || "Unassigned",
      "Resolved Date": item.resolvedDate ? new Date(item.resolvedDate).toLocaleDateString() : "N/A",
      "Resolution Time (Days)": item.resolutionTime !== null ? item.resolutionTime : "N/A",
    }));

    generatePDF({
      title: "Ticket/Help Desk Analytics Report",
      subtitle: "Support ticket trends and resolution metrics",
      filename: "ticket-analytics-report",
      tableData: tableData,
      tableHeaders: ["Title", "Type", "Status", "Priority", "Created By", "Created Date", "Assigned To", "Resolved Date", "Resolution Time (Days)"],
      summaryCards: summaryCards,
      orientation: "portrait",
    });
  };

  const handleExportCSV = () => {
    const csvData = data.map((item) => ({
      Title: item.title,
      Type: item.type,
      Status: item.status,
      Priority: item.priority,
      "Created By": item.createdBy,
      "Created Date": new Date(item.createdDate).toISOString(),
      "Assigned To": item.assignedTo || "Unassigned",
      "Resolved Date": item.resolvedDate ? new Date(item.resolvedDate).toISOString() : "N/A",
      "Resolution Time (Days)": item.resolutionTime !== null ? item.resolutionTime : "N/A",
    }));
    exportToCSV(csvData, "Ticket-Analytics-Report");
  };

  return (
    <ReportTemplate
      title="Ticket/Help Desk Analytics Report"
      subtitle="Support ticket trends and resolution metrics"
      summaryCards={summaryCards}
      reportId="ticket-analytics-report"
      exportButton={<ExportButton onExportPDF={handleExportPDF} onExportCSV={handleExportCSV} />}
      filters={
        <>
          <TimeRangeFilter timeRange={timeRange} onTimeRangeChange={setTimeRange} />
          <div className="flex items-center gap-2">
            <Label htmlFor="status" className="text-sm text-muted-foreground">Status:</Label>
            <Select value={status} onValueChange={setStatus}>
              <SelectTrigger id="status" className="w-[140px] h-9">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Status</SelectItem>
                <SelectItem value="PENDING">Pending</SelectItem>
                <SelectItem value="IN_PROGRESS">In Progress</SelectItem>
                <SelectItem value="RESOLVED">Resolved</SelectItem>
                <SelectItem value="CLOSED">Closed</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="flex items-center gap-2">
            <Label htmlFor="type" className="text-sm text-muted-foreground">Type:</Label>
            <Select value={type} onValueChange={setType}>
              <SelectTrigger id="type" className="w-[140px] h-9">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Types</SelectItem>
                <SelectItem value="ACADEMIC">Academic</SelectItem>
                <SelectItem value="FINANCE">Finance</SelectItem>
                <SelectItem value="TRANSPORT">Transport</SelectItem>
                <SelectItem value="GENERAL">General</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="flex items-center gap-2">
            <Label htmlFor="priority" className="text-sm text-muted-foreground">Priority:</Label>
            <Select value={priority} onValueChange={setPriority}>
              <SelectTrigger id="priority" className="w-[140px] h-9">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Priorities</SelectItem>
                <SelectItem value="LOW">Low</SelectItem>
                <SelectItem value="MEDIUM">Medium</SelectItem>
                <SelectItem value="HIGH">High</SelectItem>
                <SelectItem value="URGENT">Urgent</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </>
      }
    >
      {loading ? (
        <div className="flex items-center justify-center py-12">
          <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
        </div>
      ) : (
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow className="bg-slate-50 dark:bg-gray-800 hover:bg-slate-50 dark:hover:bg-gray-800">
                <TableHead className="text-sm font-medium">Title</TableHead>
                <TableHead className="text-sm font-medium">Type</TableHead>
                <TableHead className="text-sm font-medium">Status</TableHead>
                <TableHead className="text-sm font-medium">Priority</TableHead>
                <TableHead className="text-sm font-medium">Created By</TableHead>
                <TableHead className="text-sm font-medium">Created Date</TableHead>
                <TableHead className="text-sm font-medium">Assigned To</TableHead>
                <TableHead className="text-sm font-medium">Resolution Time</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {data.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={8} className="text-center py-12 text-sm text-muted-foreground">
                    No tickets found
                  </TableCell>
                </TableRow>
              ) : (
                data.map((item) => (
                  <TableRow key={item.id} className="hover:bg-muted/50">
                    <TableCell className="text-sm font-medium">{item.title}</TableCell>
                    <TableCell className="text-sm">{item.type}</TableCell>
                    <TableCell className="text-sm">
                      <span className={
                        item.status === "RESOLVED" ? "text-emerald-600" :
                        item.status === "PENDING" ? "text-orange-600" :
                        item.status === "IN_PROGRESS" ? "text-blue-600" :
                        "text-gray-600"
                      }>
                        {item.status}
                      </span>
                    </TableCell>
                    <TableCell className="text-sm">{item.priority}</TableCell>
                    <TableCell className="text-sm">{item.createdBy}</TableCell>
                    <TableCell className="text-sm">{new Date(item.createdDate).toLocaleDateString()}</TableCell>
                    <TableCell className="text-sm">{item.assignedTo || "Unassigned"}</TableCell>
                    <TableCell className="text-sm text-right">
                      {item.resolutionTime !== null ? `${item.resolutionTime} days` : "N/A"}
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>
      )}
    </ReportTemplate>
  );
}





