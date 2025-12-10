"use client";

import React from "react";
import { Button } from "@/components/ui/button";
import { Download } from "lucide-react";
import jsPDF from "jspdf";
import { SCHOOL_NAME, SCHOOL_ADDRESS } from "@/lib/school_constants";

interface StudentIDCardProps {
  student: {
    id: string;
    firstName: string;
    lastName: string;
    middleName?: string | null;
    dateOfBirth: string | null;
    grade: string | null;
    section: string | null;
    bloodGroup: string | null;
    guardianPhoneNumber: string | null;
    residentialAddress: string | null;
  };
  students?: Array<{
    id: string;
    firstName: string;
    lastName: string;
    middleName?: string | null;
    dateOfBirth: string | null;
    grade: string | null;
    section: string | null;
    bloodGroup: string | null;
    guardianPhoneNumber: string | null;
    residentialAddress: string | null;
  }>;
}

export function IDCardGenerator({ student, students }: StudentIDCardProps) {
  const formatDate = (dateString: string | null) => {
    if (!dateString) return "N/A";
    return new Date(dateString).toLocaleDateString("en-GB");
  };

  const getStudentName = (s: typeof student) => {
    const parts = [s.firstName];
    if (s.middleName) parts.push(s.middleName);
    parts.push(s.lastName);
    return parts.join(" ").toUpperCase();
  };

  const getStudentData = (s: typeof student) => ({
    name: getStudentName(s),
    class: `${s.grade || "N/A"}-${s.section || "N/A"}`,
    admNo: s.id.slice(-8).toUpperCase(),
    dob: formatDate(s.dateOfBirth),
    bloodGroup: s.bloodGroup || "N/A",
    emergency: s.guardianPhoneNumber || "N/A",
  });

  const generatePDF = () => {
    const doc = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });

    const cardW = 85.6;
    const cardH = 54;
    const marginX = 15;
    const marginY = 15;
    const gapX = 10;
    const gapY = 5;

    const studentList = students && students.length > 0 ? students : [student];
    const cards = studentList.map((s) => getStudentData(s));

    cards.forEach((studentData, index) => {
      if (index > 0 && index % 8 === 0) {
        doc.addPage();
      }

      const pageIndex = index % 8;
      const col = pageIndex % 2;
      const row = Math.floor(pageIndex / 2);

      const x = marginX + col * (cardW + gapX);
      const y = marginY + row * (cardH + gapY);

      // Draw Background
      doc.setDrawColor(0);
      doc.setLineWidth(0.2);
      doc.roundedRect(x, y, cardW, cardH, 3, 3, "S");

      // Header
      doc.setFillColor(30, 58, 138);
      doc.roundedRect(x, y, cardW, 12, 3, 3, "F");
      // Fix square corners at bottom of header
      doc.rect(x, y + 9, cardW, 3, "F");

      doc.setTextColor(255, 255, 255);
      doc.setFontSize(8);
      doc.setFont("helvetica", "bold");
      doc.text(SCHOOL_NAME, x + cardW / 2, y + 5, { align: "center" });

      // Photo
      doc.setFillColor(220, 220, 220);
      doc.rect(x + 5, y + 16, 20, 24, "F");

      // Text
      doc.setTextColor(0, 0, 0);
      doc.setFontSize(10);
      doc.setFont("helvetica", "bold");
      doc.text(studentData.name, x + 30, y + 20);

      doc.setFontSize(8);
      doc.setFont("helvetica", "normal");
      doc.text(`Class: ${studentData.class}`, x + 30, y + 26);
      doc.text(`Adm No: ${studentData.admNo}`, x + 30, y + 30);
      doc.text(`DOB: ${studentData.dob}`, x + 30, y + 34);

      // Footer
      doc.setFillColor(240, 240, 240);
      doc.rect(x, y + cardH - 8, cardW, 8, "F");
      // Redraw border on top to clean up
      doc.roundedRect(x, y, cardW, cardH, 3, 3, "S");
    });

    doc.save("Student_ID_Cards.pdf");
  };

  const studentData = getStudentData(student);

  return (
    <div className="p-6 flex flex-col items-center">
      <div className="mb-4 flex gap-4">
        <h2 className="font-bold text-xl">ID Card Preview</h2>
        <Button onClick={generatePDF}>
          <Download className="h-4 w-4 mr-2" /> Download
        </Button>
      </div>

      {/* HTML Preview - Fixed Border Visibility */}
      <div className="p-10 bg-gray-200 rounded">
        <div className="w-[85.6mm] h-[54mm] bg-white rounded-xl shadow-lg relative overflow-hidden border border-black box-border">
          {/* Header */}
          <div className="bg-blue-900 h-10 flex items-center justify-center text-white w-full">
            <span className="text-[10px] font-bold">{SCHOOL_NAME}</span>
          </div>

          <div className="p-3 flex gap-3">
            {/* Photo */}
            <div className="w-16 h-20 bg-gray-200 border border-gray-300 flex items-center justify-center text-[8px] text-gray-500">
              PHOTO
            </div>

            {/* Details */}
            <div className="flex-1 space-y-1 pt-1">
              <div className="font-bold text-sm text-blue-900">{studentData.name}</div>
              <div className="text-[10px] space-y-0.5 text-black">
                <p>
                  Class: <strong>{studentData.class}</strong>
                </p>
                <p>
                  Adm No: <strong>{studentData.admNo}</strong>
                </p>
                <p>
                  DOB: <strong>{studentData.dob}</strong>
                </p>
              </div>
            </div>
          </div>

          {/* Footer */}
          <div className="absolute bottom-0 w-full h-6 bg-gray-100 border-t border-gray-200 flex items-center justify-end px-4">
            <span className="text-[8px] text-black">Principal Sign</span>
          </div>
        </div>
      </div>
    </div>
  );
}
