"use client";

import { useState, useEffect } from "react";
import { ReportTemplate } from "@/components/reports/report-template";
import { ExportButton, exportToCSV, generatePDF } from "@/components/reports/export-button";
import { getStudentDirectoryReport, StudentDirectoryReportItem } from "@/features/admin/reports/queries/get-student-directory-report";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { Loader2 } from "lucide-react";
import { getAllGradesWithSections } from "@/features/admin/grades/queries/get-all-grades-with-sections";

export function StudentDirectoryReport() {
  const [data, setData] = useState<StudentDirectoryReportItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [gradeId, setGradeId] = useState<string>("all");
  const [sectionId, setSectionId] = useState<string>("all");
  const [status, setStatus] = useState<string>("all");
  const [grades, setGrades] = useState<Array<{ id: string; name: string; sections: Array<{ id: string; section: string }> }>>([]);

  useEffect(() => {
    loadGrades();
  }, []);

  useEffect(() => {
    loadData();
  }, [gradeId, sectionId, status]);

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
      const result = await getStudentDirectoryReport(
        gradeId !== "all" ? gradeId : undefined,
        sectionId !== "all" ? sectionId : undefined,
        status !== "all" ? (status as "ACTIVE" | "SUSPENDED") : undefined
      );
      setData(result);
    } catch (error) {
      console.error("Error loading report:", error);
    } finally {
      setLoading(false);
    }
  };

  const totalStudents = data.length;
  const activeStudents = data.filter(s => s.status === "ACTIVE").length;
  const suspendedStudents = data.filter(s => s.status === "SUSPENDED").length;

  const summaryCards = [
    {
      label: "Total Students",
      value: totalStudents,
      color: "blue" as const,
    },
    {
      label: "Active Students",
      value: activeStudents,
      color: "green" as const,
    },
    {
      label: "Suspended Students",
      value: suspendedStudents,
      color: "orange" as const,
    },
  ];

  const handleExportPDF = () => {
    const tableData = data.map((item) => ({
      "Roll Number": item.rollNumber || "N/A",
      "Student Name": item.studentName,
      "Grade": item.grade,
      "Section": item.section,
      "Email": item.email,
      "Mobile": item.mobileNumber,
      "Address": item.address,
      "Status": item.status,
    }));

    generatePDF({
      title: "Student Directory Report",
      subtitle: "Complete student directory with contact information",
      filename: "student-directory-report",
      tableData: tableData,
      tableHeaders: ["Roll Number", "Student Name", "Grade", "Section", "Email", "Mobile", "Address", "Status"],
      summaryCards: summaryCards,
      orientation: "portrait",
    });
  };

  const handleExportCSV = () => {
    const csvData = data.map((item) => ({
      "Roll Number": item.rollNumber || "N/A",
      "Student Name": item.studentName,
      "Grade": item.grade,
      "Section": item.section,
      "Email": item.email,
      "Mobile": item.mobileNumber,
      "Address": item.address,
      "Status": item.status,
    }));
    exportToCSV(csvData, "Student-Directory-Report");
  };

  const selectedGrade = grades.find((g) => g.id === gradeId);
  const sections = selectedGrade?.sections || [];

  return (
    <ReportTemplate
      title="Student Directory Report"
      subtitle="Complete student directory with contact information"
      summaryCards={summaryCards}
      reportId="student-directory-report"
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
            <Label htmlFor="status" className="text-sm text-muted-foreground">Status:</Label>
            <Select value={status} onValueChange={setStatus}>
              <SelectTrigger id="status" className="w-[140px] h-9">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Status</SelectItem>
                <SelectItem value="ACTIVE">Active</SelectItem>
                <SelectItem value="SUSPENDED">Suspended</SelectItem>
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
                <TableHead className="text-sm font-medium">Roll No</TableHead>
                <TableHead className="text-sm font-medium">Student Name</TableHead>
                <TableHead className="text-sm font-medium">Grade</TableHead>
                <TableHead className="text-sm font-medium">Section</TableHead>
                <TableHead className="text-sm font-medium">Email</TableHead>
                <TableHead className="text-sm font-medium">Mobile</TableHead>
                <TableHead className="text-sm font-medium">Address</TableHead>
                <TableHead className="text-sm font-medium">Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {data.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={8} className="text-center py-12 text-sm text-muted-foreground">
                    No students found
                  </TableCell>
                </TableRow>
              ) : (
                data.map((item) => (
                  <TableRow key={item.id} className="hover:bg-muted/50">
                    <TableCell className="text-sm">{item.rollNumber || "N/A"}</TableCell>
                    <TableCell className="text-sm font-medium">{item.studentName}</TableCell>
                    <TableCell className="text-sm">{item.grade}</TableCell>
                    <TableCell className="text-sm">{item.section}</TableCell>
                    <TableCell className="text-sm">{item.email}</TableCell>
                    <TableCell className="text-sm">{item.mobileNumber}</TableCell>
                    <TableCell className="text-sm max-w-[200px] truncate" title={item.address}>
                      {item.address}
                    </TableCell>
                    <TableCell className="text-sm">
                      <span className={item.status === "ACTIVE" ? "text-emerald-600" : "text-orange-600"}>
                        {item.status}
                      </span>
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





