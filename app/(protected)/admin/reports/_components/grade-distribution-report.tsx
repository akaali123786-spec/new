"use client";

import { useState, useEffect } from "react";
import { ReportTemplate } from "@/components/reports/report-template";
import { ExportButton, exportToCSV, generatePDF } from "@/components/reports/export-button";
import { getGradeDistributionReport, GradeDistributionReportItem } from "@/features/admin/reports/queries/get-grade-distribution-report";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Loader2 } from "lucide-react";

export function GradeDistributionReport() {
  const [data, setData] = useState<GradeDistributionReportItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setLoading(true);
    try {
      const result = await getGradeDistributionReport();
      setData(result);
    } catch (error) {
      console.error("Error loading report:", error);
    } finally {
      setLoading(false);
    }
  };

  const totalStudents = data.reduce((sum, item) => sum + item.studentCount, 0);
  const totalSections = data.reduce((sum, item) => sum + item.sectionCount, 0);
  const totalGrades = data.length;

  const summaryCards = [
    {
      label: "Total Grades",
      value: totalGrades,
      color: "blue" as const,
    },
    {
      label: "Total Sections",
      value: totalSections,
      color: "purple" as const,
    },
    {
      label: "Total Students",
      value: totalStudents,
      color: "green" as const,
    },
  ];

  const handleExportPDF = () => {
    const tableData = data.flatMap((grade) =>
      grade.sections.map((section) => ({
        Grade: grade.gradeName,
        Section: section.section,
        "Students": section.studentCount,
      }))
    );

    generatePDF({
      title: "Grade Distribution Report",
      subtitle: "Student distribution across grades and sections",
      filename: "grade-distribution-report",
      tableData: tableData,
      tableHeaders: ["Grade", "Section", "Students"],
      summaryCards: summaryCards,
      orientation: "portrait",
    });
  };

  const handleExportCSV = () => {
    const csvData = data.flatMap((grade) =>
      grade.sections.map((section) => ({
        Grade: grade.gradeName,
        Section: section.section,
        Students: section.studentCount,
      }))
    );
    exportToCSV(csvData, "Grade-Distribution-Report");
  };

  return (
    <ReportTemplate
      title="Grade Distribution Report"
      subtitle="Student distribution across grades and sections"
      summaryCards={summaryCards}
      reportId="grade-distribution-report"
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
                <TableHead className="text-sm font-medium">Sections</TableHead>
                <TableHead className="text-sm font-medium text-right">Total Sections</TableHead>
                <TableHead className="text-sm font-medium text-right">Total Students</TableHead>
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
                data.map((grade) => (
                  <TableRow key={grade.gradeId} className="hover:bg-muted/50">
                    <TableCell className="text-sm font-medium">{grade.gradeName}</TableCell>
                    <TableCell className="text-sm">{grade.sections.map(s => s.section).join(", ")}</TableCell>
                    <TableCell className="text-sm text-right font-medium">{grade.sectionCount}</TableCell>
                    <TableCell className="text-sm text-right font-medium">{grade.studentCount}</TableCell>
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





