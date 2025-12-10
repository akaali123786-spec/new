"use client";

import { useState, useEffect } from "react";
import { ReportTemplate } from "@/components/reports/report-template";
import { ExportButton, exportToCSV, generatePDF } from "@/components/reports/export-button";
import { getStudentWiseCollectionReport, StudentWiseCollectionReportItem } from "@/features/admin/fees/queries/get-student-wise-collection-report";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Loader2, Ticket } from "lucide-react";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { ChevronDown, ChevronRight } from "lucide-react";
import { getAllGradesWithSections } from "@/features/admin/grades/queries/get-all-grades-with-sections";

// Use this helper everywhere to ensure consistency
const formatCurrency = (value: number) =>
  new Intl.NumberFormat('en-IN', { 
    style: 'currency', 
    currency: 'INR', 
    maximumFractionDigits: 0 
  }).format(value);

export function StudentWiseCollectionReport() {
  const [data, setData] = useState<StudentWiseCollectionReportItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [gradeId, setGradeId] = useState<string>("all");
  const [sectionId, setSectionId] = useState<string>("all");
  const [studentId, setStudentId] = useState("");
  const [expandedStudents, setExpandedStudents] = useState<Set<string>>(new Set());
  const [grades, setGrades] = useState<Array<{ id: string; name: string; sections: Array<{ id: string; section: string }> }>>([]);

  useEffect(() => {
    loadGrades();
  }, []);

  useEffect(() => {
    loadData();
  }, [gradeId, sectionId, studentId]);

  const loadGrades = async () => {
    try {
      const result = await getAllGradesWithSections();
      // Filter sections by active academic year - for now use all sections
      const gradesMap = new Map<string, { id: string; name: string; sections: Array<{ id: string; section: string }> }>();
      
      result.forEach((grade) => {
        if (!gradesMap.has(grade.id)) {
          gradesMap.set(grade.id, {
            id: grade.id,
            name: grade.name,
            sections: [],
          });
        }
        grade.sections.forEach((section) => {
          const gradeData = gradesMap.get(grade.id)!;
          if (!gradeData.sections.find(s => s.id === section.id)) {
            gradeData.sections.push({
              id: section.id,
              section: section.section,
            });
          }
        });
      });
      
      setGrades(Array.from(gradesMap.values()));
    } catch (error) {
      console.error("Error loading grades:", error);
    }
  };

  const loadData = async () => {
    setLoading(true);
    try {
      const result = await getStudentWiseCollectionReport(
        studentId || undefined,
        gradeId !== "all" ? gradeId : undefined,
        sectionId !== "all" ? sectionId : undefined
      );
      setData(result);
    } catch (error) {
      console.error("Error loading report:", error);
    } finally {
      setLoading(false);
    }
  };

  const toggleStudent = (studentId: string) => {
    const newExpanded = new Set(expandedStudents);
    if (newExpanded.has(studentId)) {
      newExpanded.delete(studentId);
    } else {
      newExpanded.add(studentId);
    }
    setExpandedStudents(newExpanded);
  };

  // Calculations
  const totalDue = data.reduce((sum, item) => sum + item.totalDue, 0);
  const totalPaid = data.reduce((sum, item) => sum + item.totalPaid, 0);
  const totalBalance = data.reduce((sum, item) => sum + item.totalBalance, 0);
  const totalDiscount = data.reduce((sum, item) => sum + item.totalDiscount, 0);
  const studentsWithDiscounts = data.filter(item => item.hasDiscount).length;
  const studentsCount = data.length;

  const selectedGrade = grades.find((g) => g.id === gradeId);
  const sections = selectedGrade?.sections || [];

  // Define Summary Cards for UI AND PDF
  const summaryCards = [
    {
      label: "Total Students",
      value: studentsCount,
      color: "blue" as const,
    },
    {
      label: "Total Due",
      value: formatCurrency(totalDue),
      color: "blue" as const,
    },
    {
      label: "Total Paid",
      value: formatCurrency(totalPaid),
      color: "green" as const,
    },
    {
      label: "Total Balance",
      value: formatCurrency(totalBalance),
      color: "orange" as const,
    },
    ...(totalDiscount > 0 ? [{
      label: "Total Discounts",
      value: formatCurrency(totalDiscount),
      color: "green" as const,
    }] : []),
  ];

  const handleExportPDF = () => {
    // Transform data for the PDF Table - flatten the structure
    const tableData = data.map((item) => ({
      "Student Name": item.studentName,
      "Parent Name": item.parentName,
      Grade: item.grade,
      Section: item.section || "N/A",
      "Total Due": formatCurrency(item.totalDue),
      "Total Paid": formatCurrency(item.totalPaid),
      "Total Balance": formatCurrency(item.totalBalance),
      "Discount": item.totalDiscount > 0 ? formatCurrency(item.totalDiscount) : "-",
    }));

    generatePDF({
      title: "Student Wise Collection Report",
      subtitle: "Individual student payment history and fee details",
      filename: "student-wise-collection-report",
      tableData: tableData,
      tableHeaders: ["Student Name", "Parent Name", "Grade", "Section", "Total Due", "Total Paid", "Total Balance", "Discount"],
      summaryCards: summaryCards,
      orientation: "portrait",
    });
  };

  const handleExportCSV = () => {
    const csvData: any[] = [];
    data.forEach((item) => {
      csvData.push({
        "Student Name": item.studentName,
        "Parent Name": item.parentName,
        Email: item.email,
        Phone: item.phone,
        Grade: item.grade,
        Section: item.section || "N/A",
        "Total Due": item.totalDue,
        "Total Paid": item.totalPaid,
        "Total Balance": item.totalBalance,
        "Total Discount": item.totalDiscount,
        "Has Discount": item.hasDiscount ? "Yes" : "No",
        "Discount Details": item.discounts.map(d => `${d.name}: ₹${d.amount}`).join("; "),
      });
    });
    exportToCSV(csvData, "Student-Wise-Collection-Report");
  };

  return (
    <ReportTemplate
      title="Student Wise Collection Report"
      subtitle="Individual student payment history and fee details"
      summaryCards={summaryCards}
      reportId="student-wise-report"
      exportButton={<ExportButton onExportPDF={handleExportPDF} onExportCSV={handleExportCSV} />}
      filters={
        <div className="space-y-4">
          <div className="flex items-center gap-4 flex-wrap">
            <div className="flex items-center gap-2">
              <Label htmlFor="student-search">Student ID:</Label>
              <Input
                id="student-search"
                value={studentId}
                onChange={(e) => setStudentId(e.target.value)}
                placeholder="Search by student ID..."
                className="w-[200px]"
              />
            </div>
            <div className="flex items-center gap-2">
              <Label htmlFor="grade">Grade:</Label>
              <Select value={gradeId} onValueChange={(value) => { setGradeId(value); setSectionId("all"); }}>
                <SelectTrigger id="grade" className="w-[180px]">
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
                <Label htmlFor="section">Section:</Label>
                <Select value={sectionId} onValueChange={setSectionId}>
                  <SelectTrigger id="section" className="w-[180px]">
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
          </div>
        </div>
      }
    >
      {loading ? (
        <div className="flex items-center justify-center py-12">
          <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
        </div>
      ) : (
        <div className="space-y-2">
          {data.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              No students found
            </div>
          ) : (
            data.map((item) => (
              <Collapsible
                key={item.studentId}
                open={expandedStudents.has(item.studentId)}
                onOpenChange={() => toggleStudent(item.studentId)}
              >
                <CollapsibleTrigger className="w-full">
                  <div className="flex items-center justify-between p-4 border rounded-lg hover:bg-muted/50">
                    <div className="flex items-center gap-2">
                      {expandedStudents.has(item.studentId) ? (
                        <ChevronDown className="h-4 w-4" />
                      ) : (
                        <ChevronRight className="h-4 w-4" />
                      )}
                      <span className="font-semibold">{item.studentName}</span>
                      <span className="text-sm text-muted-foreground">
                        {item.grade} {item.section || ""}
                      </span>
                      {item.hasDiscount && (
                        <Badge variant="secondary" className="bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400 border-0 text-xs flex items-center gap-1">
                          <Ticket className="w-3 h-3" />
                          Discount
                        </Badge>
                      )}
                    </div>
                    <div className="flex items-center gap-4">
                      <div className="text-right">
                        <div className="text-sm text-muted-foreground">Due: {formatCurrency(item.totalDue)}</div>
                        <div className="text-sm font-medium">Paid: {formatCurrency(item.totalPaid)}</div>
                        <div className="text-sm text-orange-600">Balance: {formatCurrency(item.totalBalance)}</div>
                        {item.totalDiscount > 0 && (
                          <div className="text-sm text-emerald-600">Discount: {formatCurrency(item.totalDiscount)}</div>
                        )}
                      </div>
                    </div>
                  </div>
                </CollapsibleTrigger>
                <CollapsibleContent>
                  <div className="mt-2 space-y-4">
                    {/* Discounts Section */}
                    {item.discounts.length > 0 && (
                      <div className="border rounded-lg overflow-hidden">
                        <div className="p-3 bg-emerald-50 dark:bg-emerald-900/20 font-semibold flex items-center gap-2 text-emerald-700 dark:text-emerald-400">
                          <Ticket className="w-4 h-4" />
                          Scholarships & Discounts
                        </div>
                        <div className="p-3 space-y-2">
                          {item.discounts.map((discount, index) => (
                            <div key={index} className="flex items-center justify-between py-2 border-b last:border-0">
                              <div className="flex items-center gap-2">
                                <span className="font-medium">{discount.name}</span>
                                {!discount.isActive && (
                                  <Badge variant="secondary" className="text-xs">Inactive</Badge>
                                )}
                              </div>
                              <span className="font-semibold text-emerald-600 dark:text-emerald-400">
                                {formatCurrency(discount.amount)}
                              </span>
                            </div>
                          ))}
                          <div className="flex items-center justify-between pt-2 border-t font-semibold">
                            <span>Total Active Discount</span>
                            <span className="text-emerald-600 dark:text-emerald-400">
                              {formatCurrency(item.totalDiscount)}
                            </span>
                          </div>
                        </div>
                      </div>
                    )}

                    {/* Fees Table */}
                    <div className="border rounded-lg overflow-hidden">
                      <div className="p-3 bg-muted font-semibold">Fee Details</div>
                      <Table>
                        <TableHeader>
                          <TableRow>
                            <TableHead>Category</TableHead>
                            {item.fees.some(f => f.termNumber) && <TableHead>Term</TableHead>}
                            <TableHead className="text-right">Amount</TableHead>
                            {item.fees.some(f => f.discountAmount > 0) && <TableHead className="text-right">Discount</TableHead>}
                            <TableHead className="text-right">Paid</TableHead>
                            <TableHead className="text-right">Balance</TableHead>
                            <TableHead>Due Date</TableHead>
                            <TableHead>Status</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {item.fees.map((fee, index) => (
                            <TableRow key={index}>
                              <TableCell>{fee.category}</TableCell>
                              {item.fees.some(f => f.termNumber) && (
                                <TableCell>{fee.termNumber ? `Term ${fee.termNumber}` : "-"}</TableCell>
                              )}
                              <TableCell className="text-right">
                                {fee.originalAmount && fee.originalAmount > fee.amount ? (
                                  <div>
                                    <span className="line-through text-muted-foreground text-xs mr-1">
                                      {formatCurrency(fee.originalAmount)}
                                    </span>
                                    <span>{formatCurrency(fee.amount)}</span>
                                  </div>
                                ) : (
                                  formatCurrency(fee.amount)
                                )}
                              </TableCell>
                              {item.fees.some(f => f.discountAmount > 0) && (
                                <TableCell className="text-right text-emerald-600">
                                  {fee.discountAmount > 0 ? `-${formatCurrency(fee.discountAmount)}` : "-"}
                                </TableCell>
                              )}
                              <TableCell className="text-right">{formatCurrency(fee.paidAmount)}</TableCell>
                              <TableCell className="text-right">{formatCurrency(fee.balance)}</TableCell>
                              <TableCell>{new Date(fee.dueDate).toLocaleDateString()}</TableCell>
                              <TableCell>
                                <span className={`px-2 py-1 rounded text-xs ${
                                  fee.status === "PAID" ? "bg-green-100 text-green-800" : "bg-orange-100 text-orange-800"
                                }`}>
                                  {fee.status}
                                </span>
                              </TableCell>
                            </TableRow>
                          ))}
                        </TableBody>
                      </Table>
                    </div>

                    {/* Payment History */}
                    {item.paymentHistory.length > 0 && (
                      <div className="border rounded-lg overflow-hidden">
                        <div className="p-3 bg-muted font-semibold">Payment History</div>
                        <Table>
                          <TableHeader>
                            <TableRow>
                              <TableHead>Date</TableHead>
                              <TableHead>Category</TableHead>
                              <TableHead className="text-right">Amount</TableHead>
                              <TableHead>Method</TableHead>
                            </TableRow>
                          </TableHeader>
                          <TableBody>
                            {item.paymentHistory.map((payment, index) => (
                              <TableRow key={index}>
                                <TableCell>{new Date(payment.date).toLocaleDateString()}</TableCell>
                                <TableCell>{payment.category}</TableCell>
                                <TableCell className="text-right">{formatCurrency(payment.amount)}</TableCell>
                                <TableCell>{payment.method}</TableCell>
                              </TableRow>
                            ))}
                          </TableBody>
                        </Table>
                      </div>
                    )}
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

