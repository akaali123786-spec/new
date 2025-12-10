"use client";

import { useState, useEffect } from "react";
import { ReportTemplate } from "@/components/reports/report-template";
import { ExportButton, exportToCSV, generatePDF } from "@/components/reports/export-button";
import { TimeRangeFilter, TimeRange } from "@/components/reports/time-range-filter";
import { getDailyCollectionReport, DailyCollectionReportItem } from "@/features/admin/fees/queries/get-daily-collection-report";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { Loader2 } from "lucide-react";

// Use this helper everywhere to ensure consistency
const formatCurrency = (value: number) =>
  new Intl.NumberFormat('en-IN', { 
    style: 'currency', 
    currency: 'INR', 
    maximumFractionDigits: 0 
  }).format(value);

export function DailyCollectionReport() {
  const [data, setData] = useState<DailyCollectionReportItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [timeRange, setTimeRange] = useState<TimeRange>({
    from: new Date(new Date().setHours(0, 0, 0, 0)),
    to: new Date(new Date().setHours(23, 59, 59, 999)),
  });
  const [paymentMethod, setPaymentMethod] = useState<string>("all");

  useEffect(() => {
    loadData();
  }, [timeRange, paymentMethod]);

  const loadData = async () => {
    setLoading(true);
    try {
      const result = await getDailyCollectionReport(
        timeRange.from || undefined,
        timeRange.to || undefined,
        paymentMethod !== "all" ? paymentMethod : undefined
      );
      setData(result);
    } catch (error) {
      console.error("Error loading report:", error);
    } finally {
      setLoading(false);
    }
  };

  // Calculations
  const totalCollected = data.reduce((sum, item) => sum + item.amount, 0);
  const transactionCount = data.length;

  // Define Summary Cards for UI AND PDF
  const summaryCards = [
    {
      label: "Total Collected",
      value: formatCurrency(totalCollected),
      color: "green" as const,
    },
    {
      label: "Total Transactions",
      value: transactionCount,
      color: "blue" as const,
    },
  ];

  const handleExportPDF = () => {
    // Transform data for the PDF Table
    const tableData = data.map((item) => ({
      Date: new Date(item.date).toLocaleDateString(),
      "Student Name": item.studentName,
      Grade: item.grade,
      Section: item.section || "N/A",
      Amount: formatCurrency(item.amount),
      "Payment Method": item.paymentMethod,
      "Fee Category": item.feeCategory,
    }));

    generatePDF({
      title: "Daily Collection Report",
      subtitle: "Track daily fee collections and payment transactions",
      filename: "daily-collection-report",
      tableData: tableData,
      tableHeaders: ["Date", "Student Name", "Grade", "Section", "Amount", "Payment Method", "Fee Category"],
      summaryCards: summaryCards,
      orientation: "portrait",
    });
  };

  const handleExportCSV = () => {
    const csvData = data.map((item) => ({
      Date: item.date,
      "Student Name": item.studentName,
      Grade: item.grade,
      Section: item.section || "N/A",
      Amount: item.amount,
      "Payment Method": item.paymentMethod,
      "Fee Category": item.feeCategory,
    }));
    exportToCSV(csvData, "Daily-Collection-Report");
  };

  return (
    <ReportTemplate
      title="Daily Collection Report"
      subtitle="Track daily fee collections and payment transactions"
      summaryCards={summaryCards}
      reportId="daily-collection-report"
      exportButton={<ExportButton onExportPDF={handleExportPDF} onExportCSV={handleExportCSV} />}
      filters={
        <>
            <TimeRangeFilter timeRange={timeRange} onTimeRangeChange={setTimeRange} />
            <div className="flex items-center gap-2">
            <Label htmlFor="payment-method" className="text-sm text-muted-foreground">
              Payment Method:
            </Label>
              <Select value={paymentMethod} onValueChange={setPaymentMethod}>
              <SelectTrigger id="payment-method" className="w-[160px] h-9">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Methods</SelectItem>
                  <SelectItem value="Cash">Cash</SelectItem>
                  <SelectItem value="Online">Online</SelectItem>
                  <SelectItem value="Cheque">Cheque</SelectItem>
                  <SelectItem value="DD">DD</SelectItem>
                  <SelectItem value="Bank Transfer">Bank Transfer</SelectItem>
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
                <TableHead className="text-sm font-medium">Date</TableHead>
                <TableHead className="text-sm font-medium">Student Name</TableHead>
                <TableHead className="text-sm font-medium">Grade</TableHead>
                <TableHead className="text-sm font-medium">Section</TableHead>
                <TableHead className="text-sm font-medium text-right">Amount</TableHead>
                <TableHead className="text-sm font-medium">Payment Method</TableHead>
                <TableHead className="text-sm font-medium">Fee Category</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {data.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={7} className="text-center py-12 text-sm text-muted-foreground">
                    No transactions found for the selected period
                  </TableCell>
                </TableRow>
              ) : (
                data.map((item, index) => (
                  <TableRow key={index} className="hover:bg-muted/50">
                    <TableCell className="text-sm">{new Date(item.date).toLocaleDateString()}</TableCell>
                    <TableCell className="text-sm font-medium">{item.studentName}</TableCell>
                    <TableCell className="text-sm">{item.grade}</TableCell>
                    <TableCell className="text-sm">{item.section || "N/A"}</TableCell>
                    <TableCell className="text-sm font-medium text-right">{formatCurrency(item.amount)}</TableCell>
                    <TableCell className="text-sm">{item.paymentMethod}</TableCell>
                    <TableCell className="text-sm">{item.feeCategory}</TableCell>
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

