"use client";

import { useState, useEffect } from "react";
import { ReportTemplate } from "@/components/reports/report-template";
import { ExportButton, exportToCSV, generatePDF } from "@/components/reports/export-button";
import { getStaffDistributionReport, StaffDistributionReportItem } from "@/features/admin/reports/queries/get-staff-distribution-report";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { Loader2 } from "lucide-react";
import { StaffDesignation, StaffStatus } from "@prisma/client";

export function StaffDistributionReport() {
  const [data, setData] = useState<StaffDistributionReportItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [designation, setDesignation] = useState<string>("all");
  const [status, setStatus] = useState<string>("all");

  useEffect(() => {
    loadData();
  }, [designation, status]);

  const loadData = async () => {
    setLoading(true);
    try {
      const result = await getStaffDistributionReport(
        designation !== "all" ? (designation as StaffDesignation) : undefined,
        status !== "all" ? (status as StaffStatus) : undefined
      );
      setData(result);
    } catch (error) {
      console.error("Error loading report:", error);
    } finally {
      setLoading(false);
    }
  };

  const totalStaff = data.reduce((sum, item) => sum + item.staffCount, 0);
  const totalDesignations = data.length;

  const summaryCards = [
    {
      label: "Total Designations",
      value: totalDesignations,
      color: "blue" as const,
    },
    {
      label: "Total Staff",
      value: totalStaff,
      color: "green" as const,
    },
  ];

  const handleExportPDF = () => {
    const tableData = data.flatMap((item) =>
      item.staff.map((staff) => ({
        "Designation": item.designationName,
        "Name": staff.name,
        "Email": staff.email,
        "Phone": staff.phone,
        "Status": staff.status,
      }))
    );

    generatePDF({
      title: "Staff Distribution Report",
      subtitle: "Complete staff directory by designation",
      filename: "staff-distribution-report",
      tableData: tableData,
      tableHeaders: ["Designation", "Name", "Email", "Phone", "Status"],
      summaryCards: summaryCards,
      orientation: "portrait",
    });
  };

  const handleExportCSV = () => {
    const csvData = data.flatMap((item) =>
      item.staff.map((staff) => ({
        Designation: item.designationName,
        Name: staff.name,
        Email: staff.email,
        Phone: staff.phone,
        Status: staff.status,
      }))
    );
    exportToCSV(csvData, "Staff-Distribution-Report");
  };

  return (
    <ReportTemplate
      title="Staff Distribution Report"
      subtitle="Complete staff directory by designation"
      summaryCards={summaryCards}
      reportId="staff-distribution-report"
      exportButton={<ExportButton onExportPDF={handleExportPDF} onExportCSV={handleExportCSV} />}
      filters={
        <>
          <div className="flex items-center gap-2">
            <Label htmlFor="status" className="text-sm text-muted-foreground">Status:</Label>
            <Select value={status} onValueChange={setStatus}>
              <SelectTrigger id="status" className="w-[140px] h-9">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Status</SelectItem>
                <SelectItem value="ACTIVE">Active</SelectItem>
                <SelectItem value="ON_LEAVE">On Leave</SelectItem>
                <SelectItem value="RESIGNED">Resigned</SelectItem>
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
                <TableHead className="text-sm font-medium">Designation</TableHead>
                <TableHead className="text-sm font-medium">Name</TableHead>
                <TableHead className="text-sm font-medium">Email</TableHead>
                <TableHead className="text-sm font-medium">Phone</TableHead>
                <TableHead className="text-sm font-medium">Status</TableHead>
                <TableHead className="text-sm font-medium text-right">Total Count</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {data.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} className="text-center py-12 text-sm text-muted-foreground">
                    No staff data available
                  </TableCell>
                </TableRow>
              ) : (
                data.flatMap((item) =>
                  item.staff.map((staff, index) => (
                    <TableRow key={`${item.designation}-${staff.id}`} className="hover:bg-muted/50">
                      {index === 0 && (
                        <TableCell className="text-sm font-medium" rowSpan={item.staff.length}>
                          {item.designationName}
                        </TableCell>
                      )}
                      <TableCell className="text-sm font-medium">{staff.name}</TableCell>
                      <TableCell className="text-sm">{staff.email}</TableCell>
                      <TableCell className="text-sm">{staff.phone}</TableCell>
                      <TableCell className="text-sm">
                        <span className={staff.status === "Active" ? "text-emerald-600" : "text-orange-600"}>
                          {staff.status}
                        </span>
                      </TableCell>
                      {index === 0 && (
                        <TableCell className="text-sm text-right font-medium" rowSpan={item.staff.length}>
                          {item.staffCount}
                        </TableCell>
                      )}
                    </TableRow>
                  ))
                )
              )}
            </TableBody>
          </Table>
        </div>
      )}
    </ReportTemplate>
  );
}





