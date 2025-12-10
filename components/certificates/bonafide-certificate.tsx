"use client";

import React, { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Download, Printer } from "lucide-react";
import jsPDF from "jspdf";
import { SCHOOL_NAME, SCHOOL_ADDRESS } from "@/lib/school_constants";

interface BonafideCertificateGeneratorProps {
  student: {
    id: string;
    firstName: string;
    lastName: string;
    middleName?: string | null;
    dateOfBirth: string | null;
    grade: string | null;
    section: string | null;
    academicYear: string | null;
    fatherName: string | null;
    gender?: string | null;
  };
  purpose?: string;
}

export function BonafideCertificateGenerator({
  student,
  purpose: initialPurpose,
}: BonafideCertificateGeneratorProps) {
  const [purpose, setPurpose] = useState(initialPurpose || "VISA APPLICATION");

  // Prepare student data
  const getStudentName = () => {
    const parts = [student.firstName];
    if (student.middleName) parts.push(student.middleName);
    parts.push(student.lastName);
    return parts.join(" ").toUpperCase();
  };

  const getFatherName = () => {
    return student.fatherName ? `MR. ${student.fatherName.toUpperCase()}` : "N/A";
  };

  const getGenderPrefix = () => {
    if (!student.gender) return "Master/Miss";
    const gender = student.gender.toUpperCase();
    if (gender === "MALE" || gender === "M") return "Master";
    if (gender === "FEMALE" || gender === "F") return "Miss";
    return "Master/Miss";
  };

  const formatDate = (dateString: string | null) => {
    if (!dateString) return "N/A";
    return new Date(dateString).toLocaleDateString("en-GB");
  };

  const STUDENT = {
    name: getStudentName(),
    father: getFatherName(),
    dob: formatDate(student.dateOfBirth),
    class: `${student.grade || "N/A"}-${student.section || "N/A"}`,
    admNo: student.id.slice(-8).toUpperCase(),
  };

  const generatePDF = () => {
    const doc = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });

    // Border
    doc.setLineWidth(1);
    doc.rect(10, 10, 190, 277);
    doc.setLineWidth(0.5);
    doc.rect(12, 12, 186, 273);

    // Header
    // Note: Adjusted X position or Width to avoid overlap with Photo
    doc.setFont("times", "bold");
    doc.setFontSize(24);
    doc.text(SCHOOL_NAME, 95, 30, { align: "center" }); // Center slightly left to make room

    doc.setFontSize(10);
    doc.setFont("times", "normal");
    doc.text(SCHOOL_ADDRESS, 95, 36, { align: "center" });

    // Photo Box (Right Aligned)
    doc.setDrawColor(0);
    doc.rect(160, 20, 30, 35);
    doc.setFontSize(8);
    doc.text("Paste Photo", 175, 36, { align: "center" });

    // Title
    doc.setFont("times", "bold");
    doc.setFontSize(20);
    doc.text("TO WHOMSOEVER IT MAY CONCERN", 105, 75, { align: "center" });
    doc.line(60, 77, 150, 77);

    // Body
    let y = 95;
    doc.setFont("times", "normal");
    doc.setFontSize(14);
    doc.setLineHeightFactor(1.5);

    const text = `This is to certify that ${getGenderPrefix()} ${STUDENT.name}, Son/Daughter of ${STUDENT.father}, is a bonafide student of this school.`;

    doc.text(doc.splitTextToSize(text, 160), 25, y);

    y += 25;
    doc.setFont("times", "bold");
    doc.text("Particulars:", 25, y);
    y += 10;

    doc.setFont("times", "normal");
    const details = [
      `Admission No : ${STUDENT.admNo}`,
      `Date of Birth : ${STUDENT.dob}`,
      `Class : ${STUDENT.class}`,
      `Academic Year : ${student.academicYear || `${new Date().getFullYear()}-${new Date().getFullYear() + 1}`}`,
    ];

    details.forEach((line) => {
      doc.text(line, 35, y);
      y += 10;
    });

    y += 10;
    doc.text("This certificate is issued upon request for the purpose of:", 25, y);
    y += 10;
    doc.setFont("times", "bold");
    doc.text(purpose.toUpperCase(), 105, y, { align: "center" });
    doc.line(40, y + 2, 170, y + 2);

    // Footer
    doc.setFont("times", "bold");
    doc.text(`Date: ${new Date().toLocaleDateString("en-GB")}`, 25, 240);
    doc.text("Principal", 170, 240, { align: "center" });

    doc.save(`Bonafide_Certificate_${STUDENT.name.replace(/\s+/g, "_")}.pdf`);
  };

  return (
    <div className="flex flex-col items-center gap-6 p-6 bg-gray-50 min-h-screen">
      <div className="w-full max-w-[210mm] flex justify-between items-end gap-4">
        <div className="w-1/2">
          <Label htmlFor="purpose" className="text-sm font-bold">Purpose</Label>
          <Input id="purpose" value={purpose} onChange={(e) => setPurpose(e.target.value)} />
        </div>
        <Button onClick={generatePDF}>
          <Download className="mr-2 h-4 w-4" /> Download PDF
        </Button>
      </div>

      <div className="w-[210mm] h-[297mm] bg-white shadow-2xl relative p-[20mm] font-serif">
        {/* Borders */}
        <div className="absolute inset-[10mm] border-2 border-black pointer-events-none"></div>
        <div className="absolute inset-[12mm] border border-black pointer-events-none"></div>

        {/* Header - Using Grid to separate Text and Photo */}
        <div className="grid grid-cols-[1fr_40mm] mb-12 mt-4 gap-4">
          <div className="text-center pt-4">
            <h1 className="text-3xl font-bold uppercase mb-2 leading-tight">{SCHOOL_NAME}</h1>
            <p className="text-sm text-gray-600">{SCHOOL_ADDRESS}</p>
          </div>
          <div className="w-[30mm] h-[35mm] border border-black bg-gray-50 flex items-center justify-center text-[10px] text-gray-400">
            Paste Photo
          </div>
        </div>

        <div className="text-center mb-12">
          <h2 className="text-2xl font-bold underline underline-offset-4 decoration-2">TO WHOMSOEVER IT MAY CONCERN</h2>
        </div>

        <div className="text-lg leading-relaxed space-y-8 px-4">
          <p>
            This is to certify that {getGenderPrefix()} <strong>{STUDENT.name}</strong>, Son/Daughter of <strong>{STUDENT.father}</strong>, is a bonafide student of this school.
          </p>

          <div className="pl-8">
            <h3 className="font-bold mb-4 underline">Particulars:</h3>
            <div className="space-y-3">
              <p>
                Admission No : <strong>{STUDENT.admNo}</strong>
              </p>
              <p>
                Date of Birth : <strong>{STUDENT.dob}</strong>
              </p>
              <p>
                Class : <strong>{STUDENT.class}</strong>
              </p>
              <p>
                Academic Year : <strong>{student.academicYear || `${new Date().getFullYear()}-${new Date().getFullYear() + 1}`}</strong>
              </p>
            </div>
          </div>

          <div>
            <p className="mb-2">This certificate is issued upon request for the purpose of:</p>
            <div className="text-center font-bold text-xl border-b-2 border-black pb-1 mx-8 uppercase">{purpose}</div>
          </div>
        </div>

        <div className="absolute bottom-[50mm] left-[20mm] right-[20mm] flex justify-between items-end">
          <div className="font-bold">Date: {new Date().toLocaleDateString("en-GB")}</div>
          <div className="text-center">
            <div className="font-bold text-lg">Principal</div>
          </div>
        </div>
      </div>
    </div>
  );
}
