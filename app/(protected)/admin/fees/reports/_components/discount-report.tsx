"use client";

import { useState, useEffect } from "react";
import { ReportTemplate } from "@/components/reports/report-template";
import { ExportButton, exportToCSV, generatePDF } from "@/components/reports/export-button";
import { getDiscountReport, DiscountReportItem, DiscountSummary } from "@/features/admin/fees/queries/get-discount-report";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Loader2, Search, TrendingDown } from "lucide-react";
import { getAllGradesWithSections } from "@/features/admin/grades/queries/get-all-grades-with-sections";

const formatCurrency = (value: number) =>
  new Intl.NumberFormat('en-IN', { 
    style: 'currency', 
    currency: 'INR', 
    maximumFractionDigits: 0 
  }).format(value);

export function DiscountReport() {
  const [items, setItems] = useState<DiscountReportItem[]>([]);
  const [summary, setSummary] = useState<DiscountSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [gradeId, setGradeId] = useState<string>("all");
  const [activeOnly, setActiveOnly] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [grades, setGrades] = useState<Array<{ id: string; name: string; sections: Array<{ id: string; section: string }> }>>([]);

  useEffect(() => {
    loadGrades();
  }, []);

  useEffect(() => {
    loadData();
  }, [gradeId, activeOnly]);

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
      const result = await getDiscountReport(
        gradeId !== "all" ? gradeId : undefined,
        activeOnly === "active" ? true : undefined
      );
      setItems(result.items);
      setSummary(result.summary);
    } catch (error) {
      console.error("Error loading report:", error);
    } finally {
      setLoading(false);
    }
  };

  // Filter items by search query
  const filterItemsBySearch = (itemsToFilter: DiscountReportItem[], query: string): DiscountReportItem[] => {
    if (!query.trim()) return itemsToFilter;
    const lowerQuery = query.toLowerCase();
    return itemsToFilter.filter((item) =>
      item.studentName.toLowerCase().includes(lowerQuery) ||
      item.parentName.toLowerCase().includes(lowerQuery) ||
      item.phone.toLowerCase().includes(lowerQuery) ||
      item.grade.toLowerCase().includes(lowerQuery) ||
      (item.section && item.section.toLowerCase().includes(lowerQuery)) ||
      item.discountName.toLowerCase().includes(lowerQuery)
    );
  };

  // Define Summary Cards for UI AND PDF
  const summaryCards = [
    {
      label: "Total Discounts",
      value: summary?.totalDiscountsGiven || 0,
      color: "blue" as const,
    },
    {
      label: "Students with Discounts",
      value: summary?.studentsWithDiscounts || 0,
      color: "orange" as const,
    },
    {
      label: "Active Discount Amount",
      value: formatCurrency(summary?.activeDiscountAmount || 0),
      color: "green" as const,
    },
  ];

  const handleExportPDF = () => {
    // Filter items based on search query for export
    const filteredItems = filterItemsBySearch(items, searchQuery);
    const tableData = filteredItems.map((item) => ({
      "Student Name": item.studentName,
      "Grade": item.grade,
      "Section": item.section || "N/A",
      "Discount Name": item.discountName,
      "Amount": formatCurrency(item.discountAmount),
      "Reason": item.reason || "-",
      "Status": item.isActive ? "Active" : "Inactive",
      "Applied Date": item.appliedDate,
    }));

    generatePDF({
      title: "Student Discounts & Scholarships Report",
      subtitle: "Overview of discounts and scholarships applied to students",
      filename: "discount-report",
      tableData: tableData,
      tableHeaders: ["Student Name", "Grade", "Section", "Discount Name", "Amount", "Reason", "Status", "Applied Date"],
      summaryCards: summaryCards,
      orientation: "landscape",
    });
  };

  const handleExportCSV = () => {
    // Filter items based on search query for export
    const filteredItems = filterItemsBySearch(items, searchQuery);
    const csvData = filteredItems.map((item) => ({
      "Student Name": item.studentName,
      "Parent Name": item.parentName,
      "Phone": item.phone,
      "Grade": item.grade,
      "Section": item.section || "N/A",
      "Discount Name": item.discountName,
      "Amount": item.discountAmount,
      "Reason": item.reason || "",
      "Status": item.isActive ? "Active" : "Inactive",
      "Applied Date": item.appliedDate,
    }));
    exportToCSV(csvData, "Discount-Report");
  };

  const filteredItems = filterItemsBySearch(items, searchQuery);

  return (
    <ReportTemplate
      title="Student Discounts & Scholarships Report"
      subtitle="Overview of discounts and scholarships applied to students"
      summaryCards={summaryCards}
      reportId="discount-report"
      exportButton={<ExportButton onExportPDF={handleExportPDF} onExportCSV={handleExportCSV} />}
      filters={
        <>
          <div className="flex items-center gap-2">
            <Label htmlFor="search" className="text-sm text-muted-foreground">Search:</Label>
            <div className="relative">
              <Search className="absolute left-2 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                id="search"
                type="text"
                placeholder="Search by student name, parent, phone, grade..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-[250px] h-9 pl-8"
              />
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Label htmlFor="grade" className="text-sm text-muted-foreground">Grade:</Label>
            <Select value={gradeId} onValueChange={setGradeId}>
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
          <div className="flex items-center gap-2">
            <Label htmlFor="status" className="text-sm text-muted-foreground">Status:</Label>
            <Select value={activeOnly} onValueChange={setActiveOnly}>
              <SelectTrigger id="status" className="w-[160px] h-9">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Discounts</SelectItem>
                <SelectItem value="active">Active Only</SelectItem>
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
                <TableHead className="text-sm font-medium">Student Name</TableHead>
                <TableHead className="text-sm font-medium">Grade</TableHead>
                <TableHead className="text-sm font-medium">Discount Name</TableHead>
                <TableHead className="text-sm font-medium text-right">Amount</TableHead>
                <TableHead className="text-sm font-medium">Reason</TableHead>
                <TableHead className="text-sm font-medium">Status</TableHead>
                <TableHead className="text-sm font-medium">Applied Date</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredItems.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={7} className="text-center py-12 text-sm text-muted-foreground">
                    <div className="flex flex-col items-center gap-2">
                      <TrendingDown className="w-8 h-8 opacity-50" />
                      <p>{searchQuery ? "No discounts found matching your search" : "No discounts found"}</p>
                    </div>
                  </TableCell>
                </TableRow>
              ) : (
                filteredItems.map((item) => (
                  <TableRow key={item.id} className="hover:bg-muted/50">
                    <TableCell className="text-sm">
                      <div>
                        <p className="font-medium">{item.studentName}</p>
                        <p className="text-xs text-muted-foreground">{item.parentName}</p>
                      </div>
                    </TableCell>
                    <TableCell className="text-sm">
                      {item.grade}{item.section && ` - ${item.section}`}
                    </TableCell>
                    <TableCell className="text-sm font-medium">{item.discountName}</TableCell>
                    <TableCell className="text-sm text-right font-semibold text-emerald-600 dark:text-emerald-400">
                      {formatCurrency(item.discountAmount)}
                    </TableCell>
                    <TableCell className="text-sm text-muted-foreground max-w-[200px] truncate">
                      {item.reason || "-"}
                    </TableCell>
                    <TableCell>
                      <Badge 
                        variant={item.isActive ? "default" : "secondary"}
                        className={item.isActive 
                          ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400 border-0" 
                          : ""}
                      >
                        {item.isActive ? "Active" : "Inactive"}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-sm">{item.appliedDate}</TableCell>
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

