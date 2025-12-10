"use client";

import React from "react";
import { Button } from "@/components/ui/button";
import { Download } from "lucide-react";
import jsPDF from "jspdf";
import { SCHOOL_NAME, SCHOOL_ADDRESS } from "@/lib/school_constants";

interface FeeComponent {
  name: string;
  amount: number;
}

interface FeeCertificateProps {
  student: {
    id: string;
    firstName: string;
    lastName: string;
    middleName?: string | null;
    fatherName: string | null;
    grade: string | null;
    section: string | null;
    academicYear: string | null;
  };
  feeData?: {
    components?: FeeComponent[];
    totalAmount?: number;
    financialYear?: string;
  };
}

export function FeeCertificate({ student, feeData }: FeeCertificateProps) {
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

  const getFinancialYear = () => {
    if (feeData?.financialYear) return feeData.financialYear;
    const currentYear = new Date().getFullYear();
    return `${currentYear}-${currentYear + 1}`;
  };

  const components: FeeComponent[] =
    feeData?.components || [
      { name: "Tuition Fee", amount: 0 },
      { name: "Annual Charges", amount: 0 },
      { name: "Activity Fee", amount: 0 },
      { name: "Computer Fee", amount: 0 },
    ];

  const totalAmount = feeData?.totalAmount || components.reduce((sum, comp) => sum + comp.amount, 0);

  const DATA = {
    parent: getParentName(),
    student: getStudentName(),
    admNo: student.id.slice(-8).toUpperCase(),
    class: `${student.grade || "N/A"}-${student.section || "N/A"}`,
    total: totalAmount,
    breakdown: components.filter((c) => c.amount > 0).map((c) => ({
      name: c.name,
      val: c.amount,
    })),
  };

  const generatePDF = () => {
    const doc = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });

    // Header
    doc.setFont("times", "bold");
    doc.setFontSize(22);
    doc.text(SCHOOL_NAME, 105, 20, { align: "center" });
    doc.setFontSize(10);
    doc.setFont("times", "normal");
    doc.text(SCHOOL_ADDRESS, 105, 26, { align: "center" });

    doc.setFont("times", "bold");
    doc.setFontSize(18);
    doc.text("FEE CERTIFICATE (Sec 80C)", 105, 45, { align: "center" });
    doc.line(70, 47, 140, 47);

    // Text
    let y = 65;
    doc.setFont("times", "normal");
    doc.setFontSize(12);
    const text = `This is to certify that a sum of Rs. ${DATA.total}/- has been paid towards school fees for the Financial Year ${getFinancialYear()} by ${DATA.parent} for his ward ${DATA.student} (Adm No: ${DATA.admNo}).`;

    doc.text(doc.splitTextToSize(text, 170), 20, y);

    // Table
    y += 25;
    doc.setFont("times", "bold");
    doc.text("Fee Details:", 20, y);
    y += 5;

    // Header
    doc.setFillColor(220, 220, 220);
    doc.rect(20, y, 170, 10, "F");
    doc.rect(20, y, 170, 10, "S");
    doc.text("Component", 25, y + 7);
    doc.text("Amount (Rs.)", 185, y + 7, { align: "right" });

    y += 10;
    doc.setFont("times", "normal");
    DATA.breakdown.forEach((item) => {
      doc.rect(20, y, 170, 10, "S");
      doc.text(item.name, 25, y + 7);
      doc.text(String(item.val), 185, y + 7, { align: "right" });
      y += 10;
    });

    // Total
    doc.setFont("times", "bold");
    doc.rect(20, y, 170, 10, "S");
    doc.text("TOTAL PAID", 25, y + 7);
    doc.text(String(DATA.total), 185, y + 7, { align: "right" });

    y += 20;
    doc.setFont("times", "italic");
    doc.setFontSize(10);
    doc.text("* Issued for Income Tax Rebate purpose.", 20, y);

    // Footer
    doc.setFont("times", "bold");
    doc.setFontSize(12);
    doc.text("Accounts Officer", 20, 240);
    doc.text("Principal", 170, 240, { align: "center" });

    doc.save(`Fee_Certificate_${DATA.student.replace(/\s+/g, "_")}.pdf`);
  };

  return (
    <div className="flex flex-col items-center gap-6 p-6 bg-gray-50 min-h-screen">
      <div className="w-full max-w-[210mm] flex justify-between items-center">
        <h2 className="text-xl font-bold">Fee Certificate</h2>
        <Button onClick={generatePDF}>
          <Download className="mr-2 h-4 w-4" /> Download PDF
        </Button>
      </div>

      <div className="w-[210mm] min-h-[297mm] bg-white shadow-2xl p-[20mm] font-serif text-black relative">
        <div className="text-center mb-10">
          <h1 className="text-3xl font-bold mb-2 uppercase">{SCHOOL_NAME}</h1>
          <p className="text-sm">{SCHOOL_ADDRESS}</p>
        </div>

        <div className="text-center mb-10">
          <h2 className="text-xl font-bold underline underline-offset-4">FEE CERTIFICATE (Sec 80C)</h2>
        </div>

        <p className="text-lg text-justify mb-8 leading-relaxed">
          This is to certify that a sum of <strong>Rs. {DATA.total.toLocaleString("en-IN")}/-</strong> has been paid towards school fees for the Financial Year{" "}
          <strong>{getFinancialYear()}</strong> by <strong>{DATA.parent}</strong> for his ward <strong>{DATA.student}</strong> (Adm No: {DATA.admNo}).
        </p>

        <h3 className="font-bold mb-2">Fee Details:</h3>
        <table className="w-full border-collapse border border-black mb-6 text-sm">
          <thead>
            <tr className="bg-gray-200">
              <th className="border border-black p-2 text-left">Component</th>
              <th className="border border-black p-2 text-right">Amount (Rs.)</th>
            </tr>
          </thead>
          <tbody>
            {DATA.breakdown.map((row, i) => (
              <tr key={i}>
                <td className="border border-black p-2">{row.name}</td>
                <td className="border border-black p-2 text-right">{row.val.toLocaleString("en-IN")}</td>
              </tr>
            ))}
            <tr className="font-bold">
              <td className="border border-black p-2">TOTAL PAID</td>
              <td className="border border-black p-2 text-right">{DATA.total.toLocaleString("en-IN")}</td>
            </tr>
          </tbody>
        </table>

        <p className="italic text-sm mb-20">* Issued for Income Tax Rebate purpose.</p>

        <div className="flex justify-between items-end">
          <div className="font-bold">Accounts Officer</div>
          <div className="font-bold">Principal</div>
        </div>
      </div>
    </div>
  );
}
