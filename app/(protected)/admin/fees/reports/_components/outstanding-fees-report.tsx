"use client";

import { useState, useEffect } from "react";
import { ReportTemplate } from "@/components/reports/report-template";
import { ExportButton, exportToCSV, generatePDF } from "@/components/reports/export-button";
import { getOutstandingFeesReport, OutstandingFeesReportItem } from "@/features/admin/fees/queries/get-outstanding-fees-report";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Loader2 } from "lucide-react";
import { getAllGradesWithSections } from "@/features/admin/grades/queries/get-all-grades-with-sections";

// Use this helper everywhere to ensure consistency
const formatCurrency = (value: number) =>
  new Intl.NumberFormat('en-IN', { 
    style: 'currency', 
    currency: 'INR', 
    maximumFractionDigits: 0 
  }).format(value);

export function OutstandingFeesReport() {
  const [data, setData] = useState<OutstandingFeesReportItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [gradeId, setGradeId] = useState<string>("all");
  const [sectionId, setSectionId] = useState<string>("all");
  const [overdueThreshold, setOverdueThreshold] = useState<string>("0");
  const [grades, setGrades] = useState<Array<{ id: string; name: string; sections: Array<{ id: string; section: string }> }>>([]);

  useEffect(() => {
    loadGrades();
  }, []);

  useEffect(() => {
    loadData();
  }, [gradeId, sectionId, overdueThreshold]);

  const loadGrades = async () => {
    try {
      const result = await getAllGradesWithSections();
      setGrades(result);
    } catch (error) {
      console.error("Error loading grades:", error);
    }
  };

  const loadData = async () => {
    setLoading(true);
    try {
      const result = await getOutstandingFeesReport(
        gradeId !== "all" ? gradeId : undefined,
        sectionId !== "all" ? sectionId : undefined,
        parseInt(overdueThreshold) || undefined
      );
      setData(result);
    } catch (error) {
      console.error("Error loading report:", error);
    } finally {
      setLoading(false);
    }
  };

  // Calculations
  const totalOutstanding = data.reduce((sum, item) => sum + item.totalOutstanding, 0);
  const totalOverdue = data.reduce((sum, item) => sum + item.overdueAmount, 0);
  const defaultersCount = data.length;

  const selectedGrade = grades.find((g) => g.id === gradeId);
  const sections = selectedGrade?.sections || [];

  // Define Summary Cards for UI AND PDF
  const summaryCards = [
    {
      label: "Total Outstanding",
      value: formatCurrency(totalOutstanding),
      color: "orange" as const,
    },
    {
      label: "Overdue Amount",
      value: formatCurrency(totalOverdue),
      color: "orange" as const,
    },
    {
      label: "Total Defaulters",
      value: defaultersCount,
      color: "blue" as const,
    },
  ];

  const handleExportPDF = () => {
    // Transform data for the PDF Table
    const tableData = data.map((item) => ({
      "Student Name": item.studentName,
      "Parent Name": item.parentName,
      Grade: item.grade,
      Section: item.section || "N/A",
      "Total Outstanding": formatCurrency(item.totalOutstanding),
      "Overdue Amount": formatCurrency(item.overdueAmount),
      "Days Overdue": item.daysOverdue,
    }));

    generatePDF({
      title: "Outstanding Fees / Defaulters Report",
      subtitle: "Identify students with pending fees",
      filename: "outstanding-fees-report",
      tableData: tableData,
      tableHeaders: ["Student Name", "Parent Name", "Grade", "Section", "Total Outstanding", "Overdue Amount", "Days Overdue"],
      summaryCards: summaryCards,
      orientation: "portrait",
    });
  };

  const handleExportCSV = () => {
    const csvData = data.map((item) => ({
      "Student Name": item.studentName,
      "Parent Name": item.parentName,
      Email: item.email,
      Phone: item.phone,
      Grade: item.grade,
      Section: item.section || "N/A",
      "Total Outstanding": item.totalOutstanding,
      "Overdue Amount": item.overdueAmount,
      "Days Overdue": item.daysOverdue,
    }));
    exportToCSV(csvData, "Outstanding-Fees-Report");
  };

  return (
    <ReportTemplate
      title="Outstanding Fees / Defaulters Report"
      subtitle="Identify students with pending fees"
      summaryCards={summaryCards}
      reportId="outstanding-fees-report"
      exportButton={<ExportButton onExportPDF={handleExportPDF} onExportCSV={handleExportCSV} />}
      filters={
        <>
            <div className="flex items-center gap-2">
            <Label htmlFor="grade" className="text-sm text-muted-foreground">Grade:</Label>
              <Select value={gradeId} onValueChange={(value) => { setGradeId(value); setSectionId("all"); }}>
              <SelectTrigger id="grade" className="w-[160px] h-9">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Grades</SelectItem>
                  {grades.map((grade) => (
                    <SelectItem key={grade.id} value={grade.id}>
                      {grade.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            {sections.length > 0 && (
              <div className="flex items-center gap-2">
              <Label htmlFor="section" className="text-sm text-muted-foreground">Section:</Label>
                <Select value={sectionId} onValueChange={setSectionId}>
                <SelectTrigger id="section" className="w-[160px] h-9">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Sections</SelectItem>
                    {sections.map((section) => (
                      <SelectItem key={section.id} value={section.id}>
                        {section.section}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}
            <div className="flex items-center gap-2">
            <Label htmlFor="overdue" className="text-sm text-muted-foreground">Min Days Overdue:</Label>
              <Input
                id="overdue"
                type="number"
                value={overdueThreshold}
                onChange={(e) => setOverdueThreshold(e.target.value)}
              className="w-[100px] h-9"
                min="0"
              />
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
                <TableHead className="text-sm font-medium">Student Name</TableHead>
                <TableHead className="text-sm font-medium">Parent Name</TableHead>
                <TableHead className="text-sm font-medium">Grade</TableHead>
                <TableHead className="text-sm font-medium">Section</TableHead>
                <TableHead className="text-sm font-medium text-right">Total Outstanding</TableHead>
                <TableHead className="text-sm font-medium text-right">Overdue Amount</TableHead>
                <TableHead className="text-sm font-medium text-right">Days Overdue</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {data.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={7} className="text-center py-12 text-sm text-muted-foreground">
                    No outstanding fees found
                  </TableCell>
                </TableRow>
              ) : (
                data.map((item, index) => (
                  <TableRow key={index} className="hover:bg-muted/50">
                    <TableCell className="text-sm font-medium">{item.studentName}</TableCell>
                    <TableCell className="text-sm">{item.parentName}</TableCell>
                    <TableCell className="text-sm">{item.grade}</TableCell>
                    <TableCell className="text-sm">{item.section || "N/A"}</TableCell>
                    <TableCell className="text-sm text-right font-medium">{formatCurrency(item.totalOutstanding)}</TableCell>
                    <TableCell className="text-sm text-right font-medium text-orange-600 dark:text-orange-400">
                      {formatCurrency(item.overdueAmount)}
                    </TableCell>
                    <TableCell className="text-sm text-right">{item.daysOverdue}</TableCell>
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

