"use client";

import React from "react";
import { Button } from "@/components/ui/button";
import { Download } from "lucide-react";
import jsPDF from "jspdf";
import { SCHOOL_NAME, SCHOOL_ADDRESS } from "@/lib/school_constants";

interface MigrationCertificateProps {
  student: {
    id: string;
    firstName: string;
    lastName: string;
    middleName?: string | null;
    motherName: string | null;
    fatherName: string | null;
    grade: string | null;
  };
  migrationData?: {
    serialNo?: string;
    regNo?: string;
    exam?: string;
    board?: string;
  };
}

export function MigrationCertificate({
  student,
  migrationData,
}: MigrationCertificateProps) {
  const getStudentName = () => {
    const parts = [student.firstName];
    if (student.middleName) parts.push(student.middleName);
    parts.push(student.lastName);
    return parts.join(" ").toUpperCase();
  };

  const getMotherName = () => {
    return student.motherName ? student.motherName.toUpperCase() : "N/A";
  };

  const getFatherName = () => {
    return student.fatherName ? student.fatherName.toUpperCase() : "N/A";
  };

  const currentYear = new Date().getFullYear();
  const serialNo = migrationData?.serialNo || `MIG/${currentYear}/001`;
  const regNo = migrationData?.regNo || `CBSE/${currentYear - 2}/998`;
  const exam = migrationData?.exam || `ALL INDIA SECONDARY SCHOOL EXAMINATION ${currentYear}`;
  const board = migrationData?.board || "CBSE";

  const generatePDF = () => {
    const doc = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });

    // Decorative Borders
    doc.setLineWidth(1.5);
    doc.rect(10, 10, 190, 277);
    doc.setLineWidth(0.5);
    doc.rect(13, 13, 184, 271);
    // Corner flourishes (Simple lines)
    doc.line(10, 10, 20, 20);
    doc.line(200, 10, 190, 20);
    doc.line(10, 287, 20, 277);
    doc.line(200, 287, 190, 277);

    // Header
    doc.setFont("times", "bold");
    doc.setFontSize(28);
    doc.text(SCHOOL_NAME, 105, 40, { align: "center" });
    doc.setFontSize(12);
    doc.setFont("times", "normal");
    doc.text(`(Affiliated to ${board}, New Delhi)`, 105, 48, { align: "center" });

    // Title
    doc.setFont("times", "bold");
    doc.setFontSize(26);
    doc.setTextColor(50, 50, 50);
    doc.text("MIGRATION CERTIFICATE", 105, 75, { align: "center" });

    // Meta
    doc.setFontSize(12);
    doc.setFont("times", "normal");
    doc.setTextColor(0, 0, 0);
    doc.text(`Serial No: ${serialNo}`, 25, 95);
    doc.text(`Regn No: ${regNo}`, 185, 95, { align: "right" });

    // Body
    let y = 120;
    const lineHeight = 14;
    doc.setFontSize(16);

    const centerText = (text: string, isBold = false) => {
      doc.setFont("times", isBold ? "bold" : "normal");
      doc.text(text, 105, y, { align: "center" });
      y += lineHeight;
    };

    centerText("This is to certify that");
    centerText(getStudentName(), true);
    centerText(`Son/Daughter of Smt. ${getMotherName()}`);
    centerText(`and Shri ${getFatherName()}`);
    y += 4;
    centerText(`student of ${SCHOOL_NAME}`);
    centerText("has appeared for the");
    centerText(exam, true);
    centerText("conducted by the Board and has passed.");

    y += 10;
    centerText("The School/Board has no objection in his/her joining");
    centerText("any other College/Institute/University.");

    // Footer - Added more space before footer
    const footerY = 260;
    doc.setFontSize(12);
    doc.setFont("times", "bold");
    doc.text(`Dated: ${new Date().toLocaleDateString("en-GB")}`, 25, footerY);
    doc.text("PRINCIPAL", 175, footerY, { align: "center" });
    doc.setFontSize(10);
    doc.setFont("times", "normal");
    doc.text("(School Seal)", 175, footerY + 5, { align: "center" });

    doc.save(`Migration_Certificate_${getStudentName().replace(/\s+/g, "_")}.pdf`);
  };

  return (
    <div className="flex flex-col items-center gap-6 p-6 bg-gray-50 min-h-screen">
      <div className="w-full max-w-[210mm] flex justify-between items-center">
        <h2 className="text-xl font-bold">Migration Certificate</h2>
        <Button onClick={generatePDF}>
          <Download className="mr-2 h-4 w-4" /> Download PDF
        </Button>
      </div>

      <div className="w-[210mm] h-[297mm] bg-white shadow-2xl relative p-[20mm] font-serif flex flex-col items-center text-center">
        {/* Fancy Borders */}
        <div className="absolute inset-[10mm] border-[3px] border-black pointer-events-none"></div>
        <div className="absolute inset-[13mm] border border-black pointer-events-none"></div>

        {/* Corner Lines (CSS Trick) */}
        <div className="absolute top-[10mm] left-[10mm] w-[10mm] h-[10mm] border-l-[3px] border-t-[3px] border-black"></div>
        <div className="absolute top-[10mm] right-[10mm] w-[10mm] h-[10mm] border-r-[3px] border-t-[3px] border-black"></div>
        <div className="absolute bottom-[10mm] left-[10mm] w-[10mm] h-[10mm] border-l-[3px] border-b-[3px] border-black"></div>
        <div className="absolute bottom-[10mm] right-[10mm] w-[10mm] h-[10mm] border-r-[3px] border-b-[3px] border-black"></div>

        <div className="mt-8 mb-2">
          <h1 className="text-4xl font-bold uppercase">{SCHOOL_NAME}</h1>
          <p className="text-lg mt-2">(Affiliated to {board}, New Delhi)</p>
        </div>

        <div className="mt-12 mb-10">
          <h2 className="text-3xl font-bold tracking-wide text-gray-800">MIGRATION CERTIFICATE</h2>
        </div>

        <div className="w-full flex justify-between px-4 mb-12 text-lg font-medium">
          <span>Serial No: {serialNo}</span>
          <span>Regn No: {regNo}</span>
        </div>

        <div className="text-xl leading-loose space-y-2">
          <p>This is to certify that</p>
          <p className="font-bold text-2xl">{getStudentName()}</p>
          <p>Son/Daughter of Smt. {getMotherName()}</p>
          <p>and Shri {getFatherName()}</p>
          <p className="pt-2">student of {SCHOOL_NAME}</p>
          <p>has appeared for the</p>
          <p className="font-bold">{exam}</p>
          <p>conducted by the Board and has passed.</p>

          <p className="pt-6">The School/Board has no objection in his/her joining</p>
          <p>any other College/Institute/University.</p>
        </div>

        <div className="absolute bottom-[40mm] w-full px-[20mm] flex justify-between items-end">
          <div className="font-bold text-lg">Dated: {new Date().toLocaleDateString("en-GB")}</div>
          <div className="text-center">
            <div className="font-bold text-lg">PRINCIPAL</div>
            <div className="text-sm">(School Seal)</div>
          </div>
        </div>
      </div>
    </div>
  );
}
