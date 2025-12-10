"use client";

import { useState, useEffect } from "react";
import { ReportTemplate } from "@/components/reports/report-template";
import { ExportButton, exportToCSV, generatePDF } from "@/components/reports/export-button";
import { getMonthlyRevenueReport, MonthlyRevenueReportItem } from "@/features/admin/fees/queries/get-monthly-revenue-report";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Loader2, TrendingUp, TrendingDown } from "lucide-react";

// Use this helper everywhere to ensure consistency
const formatCurrency = (value: number) =>
  new Intl.NumberFormat('en-IN', { 
    style: 'currency', 
    currency: 'INR', 
    maximumFractionDigits: 0 
  }).format(value);

export function MonthlyRevenueReport() {
  const [data, setData] = useState<MonthlyRevenueReportItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setLoading(true);
    try {
      const result = await getMonthlyRevenueReport();
      setData(result);
    } catch (error) {
      console.error("Error loading report:", error);
    } finally {
      setLoading(false);
    }
  };

  // Calculations
  const totalCollected = data.reduce((sum, item) => sum + item.totalCollected, 0);
  const totalDue = data.reduce((sum, item) => sum + item.totalDue, 0);
  const avgCollectionPercentage = data.length > 0
    ? data.reduce((sum, item) => sum + item.collectionPercentage, 0) / data.length
    : 0;
  const latestGrowth = data.length > 0 ? data[data.length - 1].growthPercentage : null;

  // Define Summary Cards for UI AND PDF
  const summaryCards = [
    {
      label: "Total Collected",
      value: formatCurrency(totalCollected),
      color: "green" as const,
    },
    {
      label: "Total Due",
      value: formatCurrency(totalDue),
      color: "blue" as const,
    },
    {
      label: "Avg Collection %",
      value: `${avgCollectionPercentage.toFixed(1)}%`,
      color: "purple" as const,
    },
    {
      label: "Latest Growth",
      value: latestGrowth !== null ? `${latestGrowth > 0 ? "+" : ""}${latestGrowth.toFixed(1)}%` : "N/A",
      color: latestGrowth !== null && latestGrowth > 0 ? "green" : "orange",
    },
  ];

  const handleExportPDF = () => {
    // Transform data for the PDF Table
    const tableData = data.map((item) => ({
      Month: `${item.month} ${item.year}`,
      "Total Collected": formatCurrency(item.totalCollected),
      "Total Due": formatCurrency(item.totalDue),
      "Collection %": `${item.collectionPercentage.toFixed(2)}%`,
      "Previous Month": item.previousMonthCollected !== null ? formatCurrency(item.previousMonthCollected) : "N/A",
      "Growth %": item.growthPercentage !== null ? `${item.growthPercentage > 0 ? "+" : ""}${item.growthPercentage.toFixed(2)}%` : "N/A",
    }));

    generatePDF({
      title: "Monthly Revenue Report",
      subtitle: "Monthly collection trends and growth analysis",
      filename: "monthly-revenue-report",
      tableData: tableData,
      tableHeaders: ["Month", "Total Collected", "Total Due", "Collection %", "Previous Month", "Growth %"],
      summaryCards: summaryCards,
      orientation: "portrait",
    });
  };

  const handleExportCSV = () => {
    const csvData = data.map((item) => ({
      Month: `${item.month} ${item.year}`,
      "Total Collected": item.totalCollected,
      "Total Due": item.totalDue,
      "Collection %": `${item.collectionPercentage.toFixed(2)}%`,
      "Previous Month": item.previousMonthCollected || "N/A",
      "Growth %": item.growthPercentage !== null ? `${item.growthPercentage.toFixed(2)}%` : "N/A",
    }));
    exportToCSV(csvData, "Monthly-Revenue-Report");
  };

  return (
    <ReportTemplate
      title="Monthly Revenue Report"
      subtitle="Monthly collection trends and growth analysis"
      summaryCards={summaryCards}
      reportId="monthly-revenue-report"
      exportButton={<ExportButton onExportPDF={handleExportPDF} onExportCSV={handleExportCSV} />}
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
                <TableHead className="text-sm font-medium">Month</TableHead>
                <TableHead className="text-sm font-medium text-right">Total Collected</TableHead>
                <TableHead className="text-sm font-medium text-right">Total Due</TableHead>
                <TableHead className="text-sm font-medium text-right">Collection %</TableHead>
                <TableHead className="text-sm font-medium text-right">Previous Month</TableHead>
                <TableHead className="text-sm font-medium text-right">Growth %</TableHead>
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
                    <TableCell className="text-sm font-medium">{item.month} {item.year}</TableCell>
                    <TableCell className="text-sm text-right font-medium">{formatCurrency(item.totalCollected)}</TableCell>
                    <TableCell className="text-sm text-right">{formatCurrency(item.totalDue)}</TableCell>
                    <TableCell className="text-sm text-right">{item.collectionPercentage.toFixed(2)}%</TableCell>
                    <TableCell className="text-sm text-right">
                      {item.previousMonthCollected !== null
                        ? formatCurrency(item.previousMonthCollected)
                        : "N/A"}
                    </TableCell>
                    <TableCell className="text-sm text-right">
                      {item.growthPercentage !== null ? (
                        <div className="flex items-center justify-end gap-1">
                          {item.growthPercentage > 0 ? (
                            <TrendingUp className="h-3.5 w-3.5 text-emerald-600" />
                          ) : (
                            <TrendingDown className="h-3.5 w-3.5 text-red-600" />
                          )}
                          <span className={item.growthPercentage > 0 ? "text-emerald-600" : "text-red-600"}>
                            {item.growthPercentage.toFixed(2)}%
                          </span>
                        </div>
                      ) : (
                        "N/A"
                      )}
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

