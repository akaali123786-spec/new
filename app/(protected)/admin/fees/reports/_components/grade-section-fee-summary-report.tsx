"use client";

import { useState, useEffect } from "react";
import { ReportTemplate } from "@/components/reports/report-template";
import { ExportButton, exportToCSV, generatePDF } from "@/components/reports/export-button";
import { getGradeSectionFeeSummaryReport, GradeSectionFeeSummaryReportItem } from "@/features/admin/fees/queries/get-grade-section-fee-summary-report";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Loader2 } from "lucide-react";

// Use this helper everywhere to ensure consistency
const formatCurrency = (value: number) =>
  new Intl.NumberFormat('en-IN', { 
    style: 'currency', 
    currency: 'INR', 
    maximumFractionDigits: 0 
  }).format(value);

export function GradeSectionFeeSummaryReport() {
  const [data, setData] = useState<GradeSectionFeeSummaryReportItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setLoading(true);
    try {
      const result = await getGradeSectionFeeSummaryReport();
      setData(result);
    } catch (error) {
      console.error("Error loading report:", error);
    } finally {
      setLoading(false);
    }
  };

  // Calculations
  const totalStudents = data.reduce((sum, item) => sum + item.totalStudents, 0);
  const totalDue = data.reduce((sum, item) => sum + item.totalDue, 0);
  const totalCollected = data.reduce((sum, item) => sum + item.totalCollected, 0);
  const totalPending = data.reduce((sum, item) => sum + item.totalPending, 0);
  const avgCollectionPercentage = data.length > 0
    ? data.reduce((sum, item) => sum + item.collectionPercentage, 0) / data.length
    : 0;

  // Define Summary Cards for UI AND PDF
  const summaryCards = [
    {
      label: "Total Students",
      value: totalStudents,
      color: "blue" as const,
    },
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
      label: "Avg Collection %",
      value: `${avgCollectionPercentage.toFixed(1)}%`,
      color: "purple" as const,
    },
  ];

  const handleExportPDF = () => {
    // Transform data for the PDF Table
    const tableData = data.map((item) => ({
      Grade: item.gradeName,
      Section: item.sectionName || "N/A",
      Students: item.totalStudents,
      "Total Due": formatCurrency(item.totalDue),
      Collected: formatCurrency(item.totalCollected),
      Pending: formatCurrency(item.totalPending),
      "Collection %": `${item.collectionPercentage.toFixed(2)}%`,
    }));

    generatePDF({
      title: "Grade/Section Wise Fee Summary",
      subtitle: "Fee collection performance by grade and section",
      filename: "grade-section-fee-summary-report",
      tableData: tableData,
      tableHeaders: ["Grade", "Section", "Students", "Total Due", "Collected", "Pending", "Collection %"],
      summaryCards: summaryCards,
      orientation: "portrait",
    });
  };

  const handleExportCSV = () => {
    const csvData = data.map((item) => ({
      Grade: item.gradeName,
      Section: item.sectionName || "N/A",
      "Total Students": item.totalStudents,
      "Total Due": item.totalDue,
      "Total Collected": item.totalCollected,
      "Total Pending": item.totalPending,
      "Collection %": `${item.collectionPercentage.toFixed(2)}%`,
    }));
    exportToCSV(csvData, "Grade-Section-Fee-Summary-Report");
  };

  return (
    <ReportTemplate
      title="Grade/Section Wise Fee Summary"
      subtitle="Fee collection performance by grade and section"
      summaryCards={summaryCards}
      reportId="grade-section-report"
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
                <TableHead className="text-sm font-medium">Grade</TableHead>
                <TableHead className="text-sm font-medium">Section</TableHead>
                <TableHead className="text-sm font-medium text-right">Students</TableHead>
                <TableHead className="text-sm font-medium text-right">Total Due</TableHead>
                <TableHead className="text-sm font-medium text-right">Collected</TableHead>
                <TableHead className="text-sm font-medium text-right">Pending</TableHead>
                <TableHead className="text-sm font-medium text-right">Collection %</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {data.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={7} className="text-center py-12 text-sm text-muted-foreground">
                    No data available
                  </TableCell>
                </TableRow>
              ) : (
                data.map((item, index) => (
                  <TableRow key={index} className="hover:bg-muted/50">
                    <TableCell className="text-sm font-medium">{item.gradeName}</TableCell>
                    <TableCell className="text-sm">{item.sectionName || "N/A"}</TableCell>
                    <TableCell className="text-sm text-right">{item.totalStudents}</TableCell>
                    <TableCell className="text-sm text-right">{formatCurrency(item.totalDue)}</TableCell>
                    <TableCell className="text-sm text-right font-medium">{formatCurrency(item.totalCollected)}</TableCell>
                    <TableCell className="text-sm text-right">{formatCurrency(item.totalPending)}</TableCell>
                    <TableCell className="text-sm text-right">{item.collectionPercentage.toFixed(2)}%</TableCell>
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

