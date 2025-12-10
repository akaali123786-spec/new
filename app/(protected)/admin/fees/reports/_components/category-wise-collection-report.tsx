"use client";

import { useState, useEffect } from "react";
import { ReportTemplate } from "@/components/reports/report-template";
import { 
  ExportButton, 
  exportToCSV, 
  generatePDF // Import the new generator
} from "@/components/reports/export-button";
import { TimeRangeFilter, TimeRange } from "@/components/reports/time-range-filter";
import { getCategoryWiseCollectionReport, CategoryWiseCollectionReportItem } from "@/features/admin/fees/queries/get-category-wise-collection-report";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Loader2 } from "lucide-react";

// Use this helper everywhere to ensure consistency
const formatCurrency = (value: number) =>
  new Intl.NumberFormat('en-IN', { 
    style: 'currency', 
    currency: 'INR', 
    maximumFractionDigits: 0 
  }).format(value);

export function CategoryWiseCollectionReport() {
  const [data, setData] = useState<CategoryWiseCollectionReportItem[]>([]);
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
      const result = await getCategoryWiseCollectionReport(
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
  const totalDue = data.reduce((sum, item) => sum + item.totalDue, 0);
  const totalCollected = data.reduce((sum, item) => sum + item.totalCollected, 0);
  const totalPending = data.reduce((sum, item) => sum + item.totalPending, 0);
  const avgCollectionPercentage = data.length > 0
    ? data.reduce((sum, item) => sum + item.collectionPercentage, 0) / data.length
    : 0;

  // Define Summary Cards for UI AND PDF
  const summaryCards = [
    {
      label: "Total Due",
      value: formatCurrency(totalDue),
      color: "blue" as const,
    },
    {
      label: "Total Collected",
      value: formatCurrency(totalCollected),
      color: "green" as const,
    },
    {
      label: "Total Pending",
      value: formatCurrency(totalPending),
      color: "orange" as const,
    },
    {
      label: "Avg Collection %",
      value: `${avgCollectionPercentage.toFixed(1)}%`,
      color: "purple" as const,
    },
  ];

  const handleExportPDF = () => {
    // Transform data for the PDF Table
    const tableData = data.map((item) => ({
      "Category": item.category,
      "Total Due": formatCurrency(item.totalDue),
      "Total Collected": formatCurrency(item.totalCollected),
      "Total Pending": formatCurrency(item.totalPending),
      "Collection %": `${item.collectionPercentage.toFixed(2)}%`,
      "Transactions": item.transactionCount,
    }));

    generatePDF({
      title: "Category Wise Collection Report",
      subtitle: "Revenue breakdown by fee category",
      filename: "category-wise-report",
      tableData: tableData,
      tableHeaders: ["Category", "Total Due", "Total Collected", "Total Pending", "Collection %", "Transactions"],
      summaryCards: summaryCards, // Pass the cards here!
      orientation: "portrait",
    });
  };

  const handleExportCSV = () => {
    const csvData = data.map((item) => ({
      Category: item.category,
      "Total Due": item.totalDue,
      "Total Collected": item.totalCollected,
      "Total Pending": item.totalPending,
      "Collection %": `${item.collectionPercentage.toFixed(2)}%`,
      "Transaction Count": item.transactionCount,
    }));
    exportToCSV(csvData, "Category-Wise-Collection-Report");
  };

  return (
    <ReportTemplate
      title="Category Wise Collection Report"
      subtitle="Revenue breakdown by fee category"
      summaryCards={summaryCards}
      reportId="category-wise-report"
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
                <TableHead className="text-sm font-medium">Category</TableHead>
                <TableHead className="text-sm font-medium text-right">Total Due</TableHead>
                <TableHead className="text-sm font-medium text-right">Total Collected</TableHead>
                <TableHead className="text-sm font-medium text-right">Total Pending</TableHead>
                <TableHead className="text-sm font-medium text-right">Collection %</TableHead>
                <TableHead className="text-sm font-medium text-right">Transactions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {data.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} className="text-center py-12 text-sm text-muted-foreground">
                    No data available
                  </TableCell>
                </TableRow>
              ) : (
                data.map((item, index) => (
                  <TableRow key={index} className="hover:bg-muted/50">
                    <TableCell className="text-sm font-medium">{item.category}</TableCell>
                    <TableCell className="text-sm text-right">{formatCurrency(item.totalDue)}</TableCell>
                    <TableCell className="text-sm text-right font-medium">{formatCurrency(item.totalCollected)}</TableCell>
                    <TableCell className="text-sm text-right">{formatCurrency(item.totalPending)}</TableCell>
                    <TableCell className="text-sm text-right">{item.collectionPercentage.toFixed(2)}%</TableCell>
                    <TableCell className="text-sm text-right">{item.transactionCount}</TableCell>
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