"use client";

import { useState, useEffect } from "react";
import { ReportTemplate } from "@/components/reports/report-template";
import { ExportButton, exportToCSV, generatePDF } from "@/components/reports/export-button";
import { TimeRangeFilter, TimeRange } from "@/components/reports/time-range-filter";
import { getTransportFeeReport, TransportFeeReportItem } from "@/features/admin/fees/queries/get-transport-fee-report";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { Loader2 } from "lucide-react";
import { getTransportRoutes } from "@/features/admin/transport/queries/get-transport-routes";

// Use this helper everywhere to ensure consistency
const formatCurrency = (value: number) =>
  new Intl.NumberFormat('en-IN', { 
    style: 'currency', 
    currency: 'INR', 
    maximumFractionDigits: 0 
  }).format(value);

export function TransportFeeReport() {
  const [data, setData] = useState<TransportFeeReportItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [routes, setRoutes] = useState<Array<{ id: string; name: string; routeNumber: string }>>([]);
  const [timeRange, setTimeRange] = useState<TimeRange>({
    from: null,
    to: null,
  });
  const [routeId, setRouteId] = useState<string>("all");

  useEffect(() => {
    loadRoutes();
  }, []);

  const loadRoutes = async () => {
    try {
      const result = await getTransportRoutes();
      setRoutes(result.map((r) => ({ id: r.id, name: r.name, routeNumber: r.routeNumber })));
    } catch (error) {
      console.error("Error loading routes:", error);
    }
  };

  useEffect(() => {
    loadData();
  }, [timeRange, routeId]);

  const loadData = async () => {
    setLoading(true);
    try {
      const result = await getTransportFeeReport(
        routeId !== "all" ? routeId : undefined,
        timeRange.from || undefined,
        timeRange.to || undefined
      );
      setData(result);
    } catch (error) {
      console.error("Error loading report:", error);
    } finally {
      setLoading(false);
    }
  };

  // Calculations
  const totalFeeAmount = data.reduce((sum, item) => sum + item.feeAmount, 0);
  const totalPaid = data.reduce((sum, item) => sum + item.paidAmount, 0);
  const totalBalance = data.reduce((sum, item) => sum + item.balance, 0);
  const studentsCount = data.length;

  // Define Summary Cards for UI AND PDF
  const summaryCards = [
    {
      label: "Total Students",
      value: studentsCount,
      color: "blue" as const,
    },
    {
      label: "Total Fee Amount",
      value: formatCurrency(totalFeeAmount),
      color: "blue" as const,
    },
    {
      label: "Total Paid",
      value: formatCurrency(totalPaid),
      color: "green" as const,
    },
    {
      label: "Total Balance",
      value: formatCurrency(totalBalance),
      color: "orange" as const,
    },
  ];

  const handleExportPDF = () => {
    // Transform data for the PDF Table
    const tableData = data.map((item) => ({
      "Student Name": item.studentName,
      Grade: item.grade,
      Section: item.section || "N/A",
      Route: item.routeName,
      Stop: item.stopName,
      "Fee Amount": formatCurrency(item.feeAmount),
      Paid: formatCurrency(item.paidAmount),
      Balance: formatCurrency(item.balance),
    }));

    generatePDF({
      title: "Transport Fee Report",
      subtitle: "Transport fee collection and outstanding balances",
      filename: "transport-fee-report",
      tableData: tableData,
      tableHeaders: ["Student Name", "Grade", "Section", "Route", "Stop", "Fee Amount", "Paid", "Balance"],
      summaryCards: summaryCards,
      orientation: "portrait",
    });
  };

  const handleExportCSV = () => {
    const csvData = data.map((item) => ({
      "Student Name": item.studentName,
      Grade: item.grade,
      Section: item.section || "N/A",
      "Route Name": item.routeName,
      "Route Number": item.routeNumber,
      "Stop Name": item.stopName,
      "Fee Amount": item.feeAmount,
      "Paid Amount": item.paidAmount,
      Balance: item.balance,
    }));
    exportToCSV(csvData, "Transport-Fee-Report");
  };

  return (
    <ReportTemplate
      title="Transport Fee Report"
      subtitle="Transport fee collection and outstanding balances"
      summaryCards={summaryCards}
      reportId="transport-fee-report"
      exportButton={<ExportButton onExportPDF={handleExportPDF} onExportCSV={handleExportCSV} />}
      filters={
        <div className="space-y-4">
          <div className="flex items-center gap-4 flex-wrap">
            <TimeRangeFilter timeRange={timeRange} onTimeRangeChange={setTimeRange} />
            <div className="flex items-center gap-2">
              <Label htmlFor="route">Route:</Label>
              <Select value={routeId} onValueChange={setRouteId}>
                <SelectTrigger id="route" className="w-[180px]">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Routes</SelectItem>
                  {routes.map((route) => (
                    <SelectItem key={route.id} value={route.id}>
                      {route.name} ({route.routeNumber})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
        </div>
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
                <TableHead className="text-sm font-medium">Student Name</TableHead>
                <TableHead className="text-sm font-medium">Grade</TableHead>
                <TableHead className="text-sm font-medium">Section</TableHead>
                <TableHead className="text-sm font-medium">Route</TableHead>
                <TableHead className="text-sm font-medium">Stop</TableHead>
                <TableHead className="text-sm font-medium text-right">Fee Amount</TableHead>
                <TableHead className="text-sm font-medium text-right">Paid</TableHead>
                <TableHead className="text-sm font-medium text-right">Balance</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {data.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={8} className="text-center py-12 text-sm text-muted-foreground">
                    No transport fee data found
                  </TableCell>
                </TableRow>
              ) : (
                data.map((item, index) => (
                  <TableRow key={index} className="hover:bg-muted/50">
                    <TableCell className="text-sm font-medium">{item.studentName}</TableCell>
                    <TableCell className="text-sm">{item.grade}</TableCell>
                    <TableCell className="text-sm">{item.section || "N/A"}</TableCell>
                    <TableCell className="text-sm">{item.routeName}</TableCell>
                    <TableCell className="text-sm">{item.stopName}</TableCell>
                    <TableCell className="text-sm text-right">{formatCurrency(item.feeAmount)}</TableCell>
                    <TableCell className="text-sm text-right font-medium">{formatCurrency(item.paidAmount)}</TableCell>
                    <TableCell className="text-sm text-right">{formatCurrency(item.balance)}</TableCell>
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

