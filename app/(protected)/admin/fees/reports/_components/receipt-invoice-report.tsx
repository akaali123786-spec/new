"use client";

import { useState, useEffect } from "react";
import { ReportTemplate } from "@/components/reports/report-template";
import { ExportButton, exportToCSV, generatePDF } from "@/components/reports/export-button";
import { TimeRangeFilter, TimeRange } from "@/components/reports/time-range-filter";
import { getReceiptInvoiceReport, ReceiptInvoiceReportItem } from "@/features/admin/fees/queries/get-receipt-invoice-report";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Loader2 } from "lucide-react";

// Use this helper everywhere to ensure consistency
const formatCurrency = (value: number) =>
  new Intl.NumberFormat('en-IN', { 
    style: 'currency', 
    currency: 'INR', 
    maximumFractionDigits: 0 
  }).format(value);

export function ReceiptInvoiceReport() {
  const [data, setData] = useState<ReceiptInvoiceReportItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [timeRange, setTimeRange] = useState<TimeRange>({
    from: null,
    to: null,
  });
  const [receiptNumber, setReceiptNumber] = useState("");
  const [studentId, setStudentId] = useState("");

  useEffect(() => {
    loadData();
  }, [timeRange, receiptNumber, studentId]);

  const loadData = async () => {
    setLoading(true);
    try {
      const result = await getReceiptInvoiceReport(
        receiptNumber || undefined,
        studentId || undefined,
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
  const totalAmount = data.reduce((sum, item) => sum + item.amount, 0);
  const receiptCount = data.length;

  // Define Summary Cards for UI AND PDF
  const summaryCards = [
    {
      label: "Total Receipts",
      value: receiptCount,
      color: "blue" as const,
    },
    {
      label: "Total Amount",
      value: formatCurrency(totalAmount),
      color: "green" as const,
    },
  ];

  const handleExportPDF = () => {
    // Transform data for the PDF Table
    const tableData = data.map((item) => ({
      "Receipt Number": item.receiptNumber,
      Date: new Date(item.date).toLocaleDateString(),
      "Student Name": item.studentName,
      Grade: item.grade,
      Section: item.section || "N/A",
      Amount: formatCurrency(item.amount),
      "Payment Method": item.paymentMethod,
      "Fee Category": item.feeCategory,
    }));

    generatePDF({
      title: "Receipt/Invoice Report",
      subtitle: "Generate receipts and invoices for payments",
      filename: "receipt-invoice-report",
      tableData: tableData,
      tableHeaders: ["Receipt Number", "Date", "Student Name", "Grade", "Section", "Amount", "Payment Method", "Fee Category"],
      summaryCards: summaryCards,
      orientation: "portrait",
    });
  };

  const handleExportCSV = () => {
    const csvData = data.map((item) => ({
      "Receipt Number": item.receiptNumber,
      Date: item.date,
      "Student Name": item.studentName,
      Grade: item.grade,
      Section: item.section || "N/A",
      Amount: item.amount,
      "Payment Method": item.paymentMethod,
      "Fee Category": item.feeCategory,
    }));
    exportToCSV(csvData, "Receipt-Invoice-Report");
  };

  return (
    <ReportTemplate
      title="Receipt/Invoice Report"
      subtitle="Generate receipts and invoices for payments"
      summaryCards={summaryCards}
      reportId="receipt-invoice-report"
      exportButton={<ExportButton onExportPDF={handleExportPDF} onExportCSV={handleExportCSV} />}
      filters={
        <div className="space-y-4">
          <div className="flex items-center gap-4 flex-wrap">
            <TimeRangeFilter timeRange={timeRange} onTimeRangeChange={setTimeRange} />
            <div className="flex items-center gap-2">
              <Label htmlFor="receipt">Receipt Number:</Label>
              <Input
                id="receipt"
                value={receiptNumber}
                onChange={(e) => setReceiptNumber(e.target.value)}
                placeholder="Search receipt..."
                className="w-[200px]"
              />
            </div>
            <div className="flex items-center gap-2">
              <Label htmlFor="student">Student ID:</Label>
              <Input
                id="student"
                value={studentId}
                onChange={(e) => setStudentId(e.target.value)}
                placeholder="Search student..."
                className="w-[200px]"
              />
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
                <TableHead className="text-sm font-medium">Receipt Number</TableHead>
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
                  <TableCell colSpan={8} className="text-center py-12 text-sm text-muted-foreground">
                    No receipts found
                  </TableCell>
                </TableRow>
              ) : (
                data.map((item, index) => (
                  <TableRow key={index} className="hover:bg-muted/50">
                    <TableCell className="text-sm font-medium">{item.receiptNumber}</TableCell>
                    <TableCell className="text-sm">{new Date(item.date).toLocaleDateString()}</TableCell>
                    <TableCell className="text-sm">{item.studentName}</TableCell>
                    <TableCell className="text-sm">{item.grade}</TableCell>
                    <TableCell className="text-sm">{item.section || "N/A"}</TableCell>
                    <TableCell className="text-sm text-right font-medium">{formatCurrency(item.amount)}</TableCell>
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

