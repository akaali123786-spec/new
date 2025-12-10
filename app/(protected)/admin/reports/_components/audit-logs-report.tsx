"use client";

import { useState, useEffect } from "react";
import { ReportTemplate } from "@/components/reports/report-template";
import { ExportButton, exportToCSV, generatePDF } from "@/components/reports/export-button";
import { TimeRangeFilter, TimeRange } from "@/components/reports/time-range-filter";
import { getAuditLogsReport, AuditLogsReportItem } from "@/features/admin/reports/queries/get-audit-logs-report";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { Loader2 } from "lucide-react";
import { AuditLogStatus } from "@prisma/client";

export function AuditLogsReport() {
  const [data, setData] = useState<AuditLogsReportItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [timeRange, setTimeRange] = useState<TimeRange>({
    from: null,
    to: null,
  });
  const [action, setAction] = useState<string>("all");
  const [resource, setResource] = useState<string>("all");
  const [status, setStatus] = useState<string>("all");

  useEffect(() => {
    loadData();
  }, [timeRange, action, resource, status]);

  const loadData = async () => {
    setLoading(true);
    try {
      const result = await getAuditLogsReport(
        timeRange.from || undefined,
        timeRange.to || undefined,
        action !== "all" ? action : undefined,
        resource !== "all" ? resource : undefined,
        status !== "all" ? (status as AuditLogStatus) : undefined
      );
      setData(result);
    } catch (error) {
      console.error("Error loading report:", error);
    } finally {
      setLoading(false);
    }
  };

  const totalLogs = data.length;
  const successLogs = data.filter(l => l.status === "SUCCESS").length;
  const failedLogs = data.filter(l => l.status === "FAILED").length;

  const summaryCards = [
    {
      label: "Total Logs",
      value: totalLogs,
      color: "blue" as const,
    },
    {
      label: "Successful",
      value: successLogs,
      color: "green" as const,
    },
    {
      label: "Failed",
      value: failedLogs,
      color: "orange" as const,
    },
  ];

  const handleExportPDF = () => {
    const tableData = data.map((item) => ({
      "Timestamp": new Date(item.timestamp).toLocaleString(),
      "User": item.user,
      "Action": item.action,
      "Resource": item.resource,
      "Status": item.status,
      "Details": item.details || "N/A",
    }));

    generatePDF({
      title: "Audit Logs Summary Report",
      subtitle: "System activity and change logs",
      filename: "audit-logs-report",
      tableData: tableData,
      tableHeaders: ["Timestamp", "User", "Action", "Resource", "Status", "Details"],
      summaryCards: summaryCards,
      orientation: "portrait",
    });
  };

  const handleExportCSV = () => {
    const csvData = data.map((item) => ({
      Timestamp: new Date(item.timestamp).toISOString(),
      User: item.user,
      "User Email": item.userEmail || "N/A",
      Action: item.action,
      Resource: item.resource,
      Status: item.status,
      Details: item.details || "N/A",
      "IP Address": item.ipAddress || "N/A",
    }));
    exportToCSV(csvData, "Audit-Logs-Report");
  };

  // Get unique actions and resources for filters (load initial data first)
  const [uniqueActions, setUniqueActions] = useState<string[]>([]);
  const [uniqueResources, setUniqueResources] = useState<string[]>([]);

  useEffect(() => {
    if (data.length > 0) {
      setUniqueActions(Array.from(new Set(data.map(item => item.action))).sort());
      setUniqueResources(Array.from(new Set(data.map(item => item.resource))).sort());
    }
  }, [data]);

  return (
    <ReportTemplate
      title="Audit Logs Summary Report"
      subtitle="System activity and change logs"
      summaryCards={summaryCards}
      reportId="audit-logs-report"
      exportButton={<ExportButton onExportPDF={handleExportPDF} onExportCSV={handleExportCSV} />}
      filters={
        <>
          <TimeRangeFilter timeRange={timeRange} onTimeRangeChange={setTimeRange} />
          <div className="flex items-center gap-2">
            <Label htmlFor="action" className="text-sm text-muted-foreground">Action:</Label>
            <Select value={action} onValueChange={setAction}>
              <SelectTrigger id="action" className="w-[160px] h-9">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Actions</SelectItem>
                {uniqueActions.map((act) => (
                  <SelectItem key={act} value={act}>
                    {act}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="flex items-center gap-2">
            <Label htmlFor="resource" className="text-sm text-muted-foreground">Resource:</Label>
            <Select value={resource} onValueChange={setResource}>
              <SelectTrigger id="resource" className="w-[160px] h-9">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Resources</SelectItem>
                {uniqueResources.map((res) => (
                  <SelectItem key={res} value={res}>
                    {res}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="flex items-center gap-2">
            <Label htmlFor="status" className="text-sm text-muted-foreground">Status:</Label>
            <Select value={status} onValueChange={setStatus}>
              <SelectTrigger id="status" className="w-[140px] h-9">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Status</SelectItem>
                <SelectItem value="SUCCESS">Success</SelectItem>
                <SelectItem value="FAILED">Failed</SelectItem>
                <SelectItem value="PENDING">Pending</SelectItem>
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
                <TableHead className="text-sm font-medium">Timestamp</TableHead>
                <TableHead className="text-sm font-medium">User</TableHead>
                <TableHead className="text-sm font-medium">Action</TableHead>
                <TableHead className="text-sm font-medium">Resource</TableHead>
                <TableHead className="text-sm font-medium">Status</TableHead>
                <TableHead className="text-sm font-medium">Details</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {data.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} className="text-center py-12 text-sm text-muted-foreground">
                    No audit logs found
                  </TableCell>
                </TableRow>
              ) : (
                data.map((item) => (
                  <TableRow key={item.id} className="hover:bg-muted/50">
                    <TableCell className="text-sm">{new Date(item.timestamp).toLocaleString()}</TableCell>
                    <TableCell className="text-sm font-medium">{item.user}</TableCell>
                    <TableCell className="text-sm">{item.action}</TableCell>
                    <TableCell className="text-sm">{item.resource}</TableCell>
                    <TableCell className="text-sm">
                      <span className={
                        item.status === "SUCCESS" ? "text-emerald-600" :
                        item.status === "FAILED" ? "text-red-600" :
                        "text-orange-600"
                      }>
                        {item.status}
                      </span>
                    </TableCell>
                    <TableCell className="text-sm max-w-[200px] truncate" title={item.details || ""}>
                      {item.details || "N/A"}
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





