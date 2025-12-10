"use client";

import { useState, useEffect } from "react";
import { ReportTemplate } from "@/components/reports/report-template";
import { ExportButton, exportToCSV, generatePDF } from "@/components/reports/export-button";
import { getFeeStructureReport, FeeStructureReportItem } from "@/features/admin/fees/queries/get-fee-structure-report";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Loader2 } from "lucide-react";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { ChevronDown, ChevronRight } from "lucide-react";

// Use this helper everywhere to ensure consistency
const formatCurrency = (value: number) =>
  new Intl.NumberFormat('en-IN', { 
    style: 'currency', 
    currency: 'INR', 
    maximumFractionDigits: 0 
  }).format(value);

export function FeeStructureReport() {
  const [data, setData] = useState<FeeStructureReportItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [expandedGrades, setExpandedGrades] = useState<Set<string>>(new Set());

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setLoading(true);
    try {
      const result = await getFeeStructureReport();
      setData(result);
      // Expand all by default
      setExpandedGrades(new Set(result.map((item) => item.gradeId)));
    } catch (error) {
      console.error("Error loading report:", error);
    } finally {
      setLoading(false);
    }
  };

  const toggleGrade = (gradeId: string) => {
    const newExpanded = new Set(expandedGrades);
    if (newExpanded.has(gradeId)) {
      newExpanded.delete(gradeId);
    } else {
      newExpanded.add(gradeId);
    }
    setExpandedGrades(newExpanded);
  };

  // Calculations
  const totalAmount = data.reduce((sum, item) => sum + item.totalAmount, 0);
  const totalCategories = data.reduce((sum, item) => sum + item.categories.length, 0);

  // Define Summary Cards for UI AND PDF
  const summaryCards = [
    {
      label: "Total Grades",
      value: data.length,
      color: "blue" as const,
    },
    {
      label: "Total Categories",
      value: totalCategories,
      color: "purple" as const,
    },
    {
      label: "Total Fee Amount",
      value: formatCurrency(totalAmount),
      color: "green" as const,
    },
  ];

  const handleExportPDF = () => {
    // Flatten the nested structure for PDF table
    const tableData: any[] = [];
    data.forEach((item) => {
      item.categories.forEach((cat) => {
        tableData.push({
          Grade: item.gradeName,
          Category: cat.category,
          Amount: formatCurrency(cat.amount),
          "Due Date": new Date(cat.dueDate).toLocaleDateString(),
        });
      });
    });

    generatePDF({
      title: "Fee Structure Report",
      subtitle: "Fee structure by grade and category",
      filename: "fee-structure-report",
      tableData: tableData,
      tableHeaders: ["Grade", "Category", "Amount", "Due Date"],
      summaryCards: summaryCards,
      orientation: "portrait",
    });
  };

  const handleExportCSV = () => {
    const csvData: any[] = [];
    data.forEach((item) => {
      item.categories.forEach((cat) => {
        csvData.push({
          Grade: item.gradeName,
          Category: cat.category,
          Amount: cat.amount,
          "Due Date": cat.dueDate,
        });
      });
    });
    exportToCSV(csvData, "Fee-Structure-Report");
  };

  return (
    <ReportTemplate
      title="Fee Structure Report"
      subtitle="Fee structure by grade and category"
      summaryCards={summaryCards}
      reportId="fee-structure-report"
      exportButton={<ExportButton onExportPDF={handleExportPDF} onExportCSV={handleExportCSV} />}
    >
      {loading ? (
        <div className="flex items-center justify-center py-12">
          <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
        </div>
      ) : (
        <div className="space-y-2">
          {data.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              No fee structures found
            </div>
          ) : (
            data.map((item) => (
              <Collapsible
                key={item.gradeId}
                open={expandedGrades.has(item.gradeId)}
                onOpenChange={() => toggleGrade(item.gradeId)}
              >
                <CollapsibleTrigger className="w-full">
                  <div className="flex items-center justify-between p-4 border rounded-lg hover:bg-muted/50">
                    <div className="flex items-center gap-2">
                      {expandedGrades.has(item.gradeId) ? (
                        <ChevronDown className="h-4 w-4" />
                      ) : (
                        <ChevronRight className="h-4 w-4" />
                      )}
                      <span className="font-semibold">{item.gradeName}</span>
                      <span className="text-sm text-muted-foreground">
                        ({item.categories.length} categories)
                      </span>
                    </div>
                    <span className="font-medium">{formatCurrency(item.totalAmount)}</span>
                  </div>
                </CollapsibleTrigger>
                <CollapsibleContent>
                  <div className="mt-2 border rounded-lg overflow-hidden">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Category</TableHead>
                          <TableHead className="text-right">Amount</TableHead>
                          <TableHead>Due Date</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {item.categories.map((cat, index) => (
                          <TableRow key={index}>
                            <TableCell>{cat.category}</TableCell>
                            <TableCell className="text-right">{formatCurrency(cat.amount)}</TableCell>
                            <TableCell>{new Date(cat.dueDate).toLocaleDateString()}</TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>
                </CollapsibleContent>
              </Collapsible>
            ))
          )}
        </div>
      )}
    </ReportTemplate>
  );
}

