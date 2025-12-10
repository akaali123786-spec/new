"use client";

import { useState, useEffect } from "react";
import { ReportTemplate } from "@/components/reports/report-template";
import { ExportButton, exportToCSV, generatePDF } from "@/components/reports/export-button";
import { TimeRangeFilter, TimeRange } from "@/components/reports/time-range-filter";
import { getPaymentMethodAnalysisReport, PaymentMethodAnalysisReportItem } from "@/features/admin/fees/queries/get-payment-method-analysis-report";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Loader2 } from "lucide-react";

// Use this helper everywhere to ensure consistency
const formatCurrency = (value: number) =>
  new Intl.NumberFormat('en-IN', { 
    style: 'currency', 
    currency: 'INR', 
    maximumFractionDigits: 0 
  }).format(value);

export function PaymentMethodAnalysisReport() {
  const [data, setData] = useState<PaymentMethodAnalysisReportItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [timeRange, setTimeRange] = useState<TimeRange>({
    from: null,
    to: null,
  });

  useEffect(() => {
    loadData();
  }, [timeRange]);

  const loadData = async () => {
    setLoading(true);
    try {
      const result = await getPaymentMethodAnalysisReport(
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
  const totalAmount = data.reduce((sum, item) => sum + item.totalAmount, 0);
  const totalTransactions = data.reduce((sum, item) => sum + item.transactionCount, 0);

  // Define Summary Cards for UI AND PDF
  const summaryCards = [
    {
      label: "Total Amount",
      value: formatCurrency(totalAmount),
      color: "green" as const,
    },
    {
      label: "Total Transactions",
      value: totalTransactions,
      color: "blue" as const,
    },
    {
      label: "Payment Methods",
      value: data.length,
      color: "purple" as const,
    },
  ];

  const handleExportPDF = () => {
    // Transform data for the PDF Table
    const tableData = data.map((item) => ({
      "Payment Method": item.method,
      "Transaction Count": item.transactionCount,
      "Total Amount": formatCurrency(item.totalAmount),
      "Percentage": `${item.percentage.toFixed(2)}%`,
    }));

    generatePDF({
      title: "Payment Method Analysis Report",
      subtitle: "Track payment methods and trends",
      filename: "payment-method-analysis-report",
      tableData: tableData,
      tableHeaders: ["Payment Method", "Transaction Count", "Total Amount", "Percentage"],
      summaryCards: summaryCards,
      orientation: "portrait",
    });
  };

  const handleExportCSV = () => {
    const csvData = data.map((item) => ({
      "Payment Method": item.method,
      "Transaction Count": item.transactionCount,
      "Total Amount": item.totalAmount,
      "Percentage": `${item.percentage.toFixed(2)}%`,
    }));
    exportToCSV(csvData, "Payment-Method-Analysis-Report");
  };

  return (
    <ReportTemplate
      title="Payment Method Analysis Report"
      subtitle="Track payment methods and trends"
      summaryCards={summaryCards}
      reportId="payment-method-report"
      exportButton={<ExportButton onExportPDF={handleExportPDF} onExportCSV={handleExportCSV} />}
      filters={
        <TimeRangeFilter timeRange={timeRange} onTimeRangeChange={setTimeRange} />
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
                <TableHead className="text-sm font-medium">Payment Method</TableHead>
                <TableHead className="text-sm font-medium text-right">Transaction Count</TableHead>
                <TableHead className="text-sm font-medium text-right">Total Amount</TableHead>
                <TableHead className="text-sm font-medium text-right">Percentage</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {data.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={4} className="text-center py-12 text-sm text-muted-foreground">
                    No data available
                  </TableCell>
                </TableRow>
              ) : (
                data.map((item, index) => (
                  <TableRow key={index} className="hover:bg-muted/50">
                    <TableCell className="text-sm font-medium">{item.method}</TableCell>
                    <TableCell className="text-sm text-right">{item.transactionCount}</TableCell>
                    <TableCell className="text-sm text-right font-medium">{formatCurrency(item.totalAmount)}</TableCell>
                    <TableCell className="text-sm text-right">{item.percentage.toFixed(2)}%</TableCell>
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

