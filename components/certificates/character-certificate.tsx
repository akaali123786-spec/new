"use client";

import React from "react";
import { Button } from "@/components/ui/button";
import { Download } from "lucide-react";
import jsPDF from "jspdf";
import { SCHOOL_NAME, SCHOOL_ADDRESS } from "@/lib/school_constants";

interface CharacterCertificateProps {
  student: {
    id: string;
    firstName: string;
    lastName: string;
    middleName?: string | null;
    fatherName: string | null;
    grade: string | null;
    section: string | null;
    academicYear: string | null;
    createdAt: string;
    gender?: string | null;
  };
  conduct?: string;
}

export function CharacterCertificate({
  student,
  conduct = "EXCELLENT",
}: CharacterCertificateProps) {
  // Prepare student data
  const getStudentName = () => {
    const parts = [student.firstName];
    if (student.middleName) parts.push(student.middleName);
    parts.push(student.lastName);
    return parts.join(" ").toUpperCase();
  };

  const getParentName = () => {
    return student.fatherName ? `MR. ${student.fatherName.toUpperCase()}` : "N/A";
  };

  const getGenderPrefix = () => {
    if (!student.gender) return "Master/Miss";
    const gender = student.gender.toUpperCase();
    if (gender === "MALE" || gender === "M") return "Master";
    if (gender === "FEMALE" || gender === "F") return "Miss";
    return "Master/Miss";
  };

  const DATA = {
    name: getStudentName(),
    parentName: getParentName(),
    admissionNo: student.id.slice(-8).toUpperCase(),
    class: student.grade || "N/A",
    section: student.section || "N/A",
    session: student.academicYear || `${new Date().getFullYear()}-${new Date().getFullYear() + 1}`,
    conduct: conduct.toUpperCase(),
  };

  const generatePDF = () => {
    const doc = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });

    // 1. Double Border
    doc.setLineWidth(1);
    doc.rect(10, 10, 190, 277); // Outer
    doc.setLineWidth(0.5);
    doc.rect(12, 12, 186, 273); // Inner

    // 2. Header
    let y = 35;
    doc.setFont("times", "bold");
    doc.setFontSize(26);
    doc.text(SCHOOL_NAME, 105, y, { align: "center" });

    y += 8;
    doc.setFontSize(11);
    doc.setFont("times", "normal");
    doc.text(SCHOOL_ADDRESS, 105, y, { align: "center" });

    // 3. Title
    y += 35;
    doc.setFont("times", "bold");
    doc.setFontSize(22);
    doc.text("CHARACTER CERTIFICATE", 105, y, { align: "center" });
    doc.setLineWidth(0.5);
    doc.line(65, y + 2, 145, y + 2); // Underline

    // 4. Body
    y += 30;
    doc.setFont("times", "normal");
    doc.setFontSize(14);
    doc.setLineHeightFactor(1.6);

    const para1 = `This is to certify that ${getGenderPrefix()} ${DATA.name}, Son/Daughter of ${DATA.parentName}, Admission No. ${DATA.admissionNo}, was a bonafide student of this school studying in Class ${DATA.class} (${DATA.section}) during the academic session ${DATA.session}.`;

    const splitPara1 = doc.splitTextToSize(para1, 160);
    doc.text(splitPara1, 25, y);

    y += splitPara1.length * 9 + 10;

    const para2 = `During his/her stay in this school, to the best of my knowledge, he/she bears a Good Moral Character and his/her general conduct has been ${DATA.conduct}.`;

    const splitPara2 = doc.splitTextToSize(para2, 160);
    doc.text(splitPara2, 25, y);

    y += 25;
    doc.text("We wish him/her all the success in future endeavors.", 25, y);

    // 5. Footer
    const footerY = 240;
    doc.setFont("times", "bold");
    doc.setFontSize(12);
    doc.text(`Date: ${new Date().toLocaleDateString("en-GB")}`, 25, footerY);

    doc.text("Principal", 165, footerY, { align: "center" });
    doc.setFont("times", "normal");
    doc.setFontSize(10);
    doc.text("(Signature & Seal)", 165, footerY + 5, { align: "center" });

    doc.save(`Character_Certificate_${DATA.name.replace(/\s+/g, "_")}.pdf`);
  };

  return (
    <div className="flex flex-col items-center gap-6 p-6 bg-gray-50 min-h-screen">
      <div className="w-full max-w-[210mm] flex justify-between items-center">
        <h2 className="text-xl font-bold">Character Certificate</h2>
        <Button onClick={generatePDF}>
          <Download className="mr-2 h-4 w-4" /> Download PDF
        </Button>
      </div>

      {/* WYSIWYG HTML Preview - Matches PDF exactly */}
      <div className="w-[210mm] h-[297mm] bg-white text-black shadow-2xl relative p-[25mm] font-serif border-box">
        {/* Borders */}
        <div className="absolute inset-[10mm] border-2 border-black pointer-events-none"></div>
        <div className="absolute inset-[12mm] border border-black pointer-events-none"></div>

        {/* Header */}
        <div className="text-center mb-12 mt-4">
          <h1 className="text-4xl font-bold text-slate-900 mb-2 uppercase">{SCHOOL_NAME}</h1>
          <p className="text-lg text-slate-600">{SCHOOL_ADDRESS}</p>
        </div>

        {/* Title */}
        <div className="text-center mb-16 relative">
          <h2 className="text-3xl font-bold inline-block border-b-2 border-black pb-1">CHARACTER CERTIFICATE</h2>
        </div>

        {/* Body */}
        <div className="text-xl leading-relaxed text-justify space-y-8 px-4">
          <p>
            This is to certify that {getGenderPrefix()} <strong>{DATA.name}</strong>, Son/Daughter of <strong>{DATA.parentName}</strong>, Admission No.{" "}
            <strong>{DATA.admissionNo}</strong>, was a bonafide student of this school studying in Class <strong>{DATA.class} ({DATA.section})</strong> during the academic session{" "}
            <strong>{DATA.session}</strong>.
          </p>
          <p>
            During his/her stay in this school, to the best of my knowledge, he/she bears a <strong>Good Moral Character</strong> and his/her general conduct has been{" "}
            <strong>{DATA.conduct}</strong>.
          </p>
          <p>We wish him/her all the success in future endeavors.</p>
        </div>

        {/* Footer */}
        <div className="absolute bottom-[50mm] left-[25mm] right-[25mm] flex justify-between items-end">
          <div className="font-bold text-lg">Date: {new Date().toLocaleDateString("en-GB")}</div>
          <div className="text-center">
            <div className="font-bold text-lg mb-1">Principal</div>
            <div className="text-sm">(Signature & Seal)</div>
          </div>
        </div>
      </div>
    </div>
  );
}
