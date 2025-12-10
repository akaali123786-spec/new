"use client";

import React from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Download, Printer } from "lucide-react";
import jsPDF from "jspdf";
import { SCHOOL_NAME, SCHOOL_ADDRESS } from "@/lib/school_constants";

// --- Types ---
interface SchoolDetails {
  name: string;
  address: string;
  affiliationNo?: string;
  schoolCode?: string;
  logoUrl?: string;
  phone?: string;
  email?: string;
}

interface StudentTCDetails {
  tcNumber: string;
  admissionNo: string;
  studentName: string;
  fatherName: string;
  motherName: string;
  dob: Date;
  nationality: string;
  casteCategory: string;
  classJoined: string;
  dateJoined: Date;
  lastClassPassed: string;
  failedStatus: string;
  subjects: string[];
  qualifiedForPromotion: string;
  feesPaidMonth: string;
  feeConcession: string;
  totalWorkingDays: number;
  daysPresent: number;
  nccCadet: string;
  extraCurricular: string;
  generalConduct: string;
  dateOfApplication: Date;
  dateOfIssue: Date;
  reasonForLeaving: string;
  remarks: string;
}

interface TransferCertificateGeneratorProps {
  student: {
    id: string;
    firstName: string;
    lastName: string;
    middleName?: string | null;
    dateOfBirth: string | null;
    nationality: string | null;
    category: string | null;
    admissionClass: string;
    createdAt: string;
    grade: string | null;
    fatherName: string | null;
    motherName: string | null;
    previousSchoolName?: string | null;
    previousSchoolStandardPassed?: string | null;
  };
  schoolDetails?: Partial<SchoolDetails>;
  tcData?: Partial<StudentTCDetails>;
}

// --- Helper: Format Date ---
const formatDateToWords = (date: Date | string): string => {
  const dateObj = typeof date === "string" ? new Date(date) : date;
  return dateObj.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
};

export function TransferCertificateGenerator({
  student,
  schoolDetails,
  tcData,
}: TransferCertificateGeneratorProps) {

  // Prepare school data
  const SCHOOL_DATA: SchoolDetails = {
    name: schoolDetails?.name || SCHOOL_NAME,
    address: schoolDetails?.address || SCHOOL_ADDRESS,
    affiliationNo: schoolDetails?.affiliationNo || "2130000",
    schoolCode: schoolDetails?.schoolCode || "60000",
    phone: schoolDetails?.phone || "0120-4567890",
    email: schoolDetails?.email || "info@school.com",
  };

  // Prepare student TC data with defaults
  const getStudentName = () => {
    const parts = [student.firstName];
    if (student.middleName) parts.push(student.middleName);
    parts.push(student.lastName);
    return parts.join(" ").toUpperCase();
  };

  const getFatherName = () => {
    return student.fatherName ? `MR. ${student.fatherName.toUpperCase()}` : "N/A";
  };

  const getMotherName = () => {
    return student.motherName ? `MRS. ${student.motherName.toUpperCase()}` : "N/A";
  };

  const getCategory = () => {
    if (!student.category) return "GENERAL";
    const cat = student.category.toUpperCase();
    if (cat.includes("SC")) return "SC";
    if (cat.includes("ST")) return "ST";
    if (cat.includes("OBC")) return "OBC";
    return "GENERAL";
  };

  const STUDENT_DATA: StudentTCDetails = {
    tcNumber: tcData?.tcNumber || `TC/${new Date().getFullYear()}/${student.id.slice(-6).toUpperCase()}`,
    admissionNo: tcData?.admissionNo || student.id.slice(-8).toUpperCase(),
    studentName: tcData?.studentName || getStudentName(),
    fatherName: tcData?.fatherName || getFatherName(),
    motherName: tcData?.motherName || getMotherName(),
    dob: tcData?.dob || (student.dateOfBirth ? new Date(student.dateOfBirth) : new Date()),
    nationality: tcData?.nationality || (student.nationality?.toUpperCase() || "INDIAN"),
    casteCategory: tcData?.casteCategory || getCategory(),
    classJoined: tcData?.classJoined || student.admissionClass || "N/A",
    dateJoined: tcData?.dateJoined || (student.createdAt ? new Date(student.createdAt) : new Date()),
    lastClassPassed: tcData?.lastClassPassed || student.grade || student.previousSchoolStandardPassed || "N/A",
    failedStatus: tcData?.failedStatus || "NO",
    subjects: tcData?.subjects || ["ENGLISH", "HINDI", "MATHEMATICS", "SCIENCE", "SOCIAL SCIENCE"],
    qualifiedForPromotion: tcData?.qualifiedForPromotion || "YES",
    feesPaidMonth: tcData?.feesPaidMonth || new Date().toLocaleDateString("en-IN", { month: "long", year: "numeric" }).toUpperCase(),
    feeConcession: tcData?.feeConcession || "NO",
    totalWorkingDays: tcData?.totalWorkingDays || 210,
    daysPresent: tcData?.daysPresent || 195,
    nccCadet: tcData?.nccCadet || "NO",
    extraCurricular: tcData?.extraCurricular || "N/A",
    generalConduct: tcData?.generalConduct || "GOOD",
    dateOfApplication: tcData?.dateOfApplication || new Date(),
    dateOfIssue: tcData?.dateOfIssue || new Date(),
    reasonForLeaving: tcData?.reasonForLeaving || "PARENT'S REQUEST",
    remarks: tcData?.remarks || "N/A",
  };

  // --- PDF Generation Logic ---
  const handleGeneratePDF = async () => {
    const doc = new jsPDF({
      orientation: "portrait",
      unit: "mm",
      format: "a4",
    });

    // 1. Decorative Borders
    doc.setLineWidth(1);
    doc.rect(5, 5, 200, 287); // Outer Border
    doc.setLineWidth(0.5);
    doc.rect(7, 7, 196, 283); // Inner Border

    // Corner Designs (Simple Lines)
    doc.line(5, 5, 15, 15);
    doc.line(205, 5, 195, 15);
    doc.line(5, 292, 15, 282);
    doc.line(205, 292, 195, 282);

    let yPos = 20;

    // 2. Header Section
    doc.setFont("times", "bold");
    doc.setFontSize(24);
    doc.setTextColor(15, 23, 42); // Dark Blue/Black
    doc.text(SCHOOL_DATA.name, 105, yPos, { align: "center" });

    yPos += 7;
    doc.setFont("times", "normal");
    doc.setFontSize(10);
    doc.text(SCHOOL_DATA.address, 105, yPos, { align: "center" });

    yPos += 5;
    doc.text(
      `Affiliation No: ${SCHOOL_DATA.affiliationNo} | School Code: ${SCHOOL_DATA.schoolCode}`,
      105,
      yPos,
      { align: "center" }
    );
    doc.text(
      `Phone: ${SCHOOL_DATA.phone} | Email: ${SCHOOL_DATA.email}`,
      105,
      yPos + 5,
      { align: "center" }
    );
    yPos += 15;

    // 3. Document Title
    doc.setFont("times", "bold");
    doc.setFontSize(18);
    doc.text("TRANSFER CERTIFICATE", 105, yPos, { align: "center" });
    doc.setLineWidth(0.5);
    doc.line(70, yPos + 2, 140, yPos + 2); // Underline
    yPos += 15;

    // 4. Meta Data (TC No and Admission No)
    doc.setFontSize(11);
    doc.setFont("times", "bold");
    doc.text(`Book No: 01`, 15, yPos);
    doc.text(`TC Number: ${STUDENT_DATA.tcNumber}`, 105, yPos, { align: "center" });
    doc.text(`Admission No: ${STUDENT_DATA.admissionNo}`, 195, yPos, { align: "right" });
    yPos += 10;
    doc.setLineWidth(0.2);
    doc.line(10, yPos, 200, yPos); // Horizontal Separator
    yPos += 10;

    // 5. The Question List
    const startX = 15;
    const valueX = 90; // Where the answer starts
    const lineGap = 9; // Spacing between lines

    const drawRow = (label: string, value: string, showLine = true) => {
      // Check for page break
      if (yPos > 270) {
        doc.addPage();
        doc.rect(5, 5, 200, 287);
        yPos = 20;
      }
      doc.setFont("times", "bold");
      doc.text(label, startX, yPos);

      doc.setFont("times", "normal");
      // Handle long text wrapping
      const splitTitle = doc.splitTextToSize(value, 110);
      doc.text(splitTitle, valueX, yPos);

      // Draw dotted line under the value
      if (showLine) {
        doc.setLineDash([1, 1], 0);
        doc.line(valueX, yPos + 1, 195, yPos + 1);
        doc.setLineDash([], 0); // Reset to solid
      }

      // Increase Y based on number of lines in value
      yPos += lineGap * Math.max(1, splitTitle.length);
    };

    // --- Content Rows ---
    drawRow("1.  Name of Pupil:", STUDENT_DATA.studentName);
    drawRow("2.  Father's / Guardian's Name:", STUDENT_DATA.fatherName);
    drawRow("3.  Mother's Name:", STUDENT_DATA.motherName);
    drawRow("4.  Nationality:", STUDENT_DATA.nationality);
    drawRow("5.  Whether belongs to SC/ST/OBC:", STUDENT_DATA.casteCategory);
    drawRow(
      "6.  Date of first admission in School:",
      `${formatDateToWords(STUDENT_DATA.dateJoined)} (Class: ${STUDENT_DATA.classJoined})`
    );
    drawRow("7.  Date of Birth (Christian Era):", formatDateToWords(STUDENT_DATA.dob));
    drawRow("8.  Class in which pupil last studied:", STUDENT_DATA.lastClassPassed);
    drawRow("9.  School/Board Annual Exam taken:", "Passed School Annual Examination");
    drawRow("10. Whether failed, if so once/twice:", STUDENT_DATA.failedStatus);
    drawRow("11. Subjects Studied:", STUDENT_DATA.subjects.join(", "));
    drawRow("12. Qualified for promotion to higher class:", STUDENT_DATA.qualifiedForPromotion);
    drawRow("13. Month upto which fees paid:", STUDENT_DATA.feesPaidMonth);
    drawRow("14. Any fee concession availed of:", STUDENT_DATA.feeConcession);
    drawRow("15. Total No. of working days:", STUDENT_DATA.totalWorkingDays.toString());
    drawRow("16. Total No. of days present:", STUDENT_DATA.daysPresent.toString());
    drawRow("17. General Conduct:", STUDENT_DATA.generalConduct);
    drawRow("18. Date of application for certificate:", formatDateToWords(STUDENT_DATA.dateOfApplication));
    drawRow("19. Date of issue of certificate:", formatDateToWords(STUDENT_DATA.dateOfIssue));
    drawRow("20. Reason for leaving the school:", STUDENT_DATA.reasonForLeaving);
    drawRow("21. Any other remarks:", STUDENT_DATA.remarks);

    yPos += 15;

    // 6. Signatures (Footer)
    const sigY = yPos + 10;
    doc.setFont("times", "bold");
    doc.setFontSize(11);

    // Signature 1
    doc.text("Prepared By", 30, sigY);
    doc.setFont("times", "normal");
    doc.setFontSize(9);
    doc.text("(Name & Designation)", 30, sigY + 5);

    // Signature 2
    doc.text("Checked By", 105, sigY, { align: "center" });
    doc.text("(State full name)", 105, sigY + 5, { align: "center" });

    // Signature 3
    doc.text("Principal", 180, sigY, { align: "right" });
    doc.text("(Sign & School Seal)", 180, sigY + 5, { align: "right" });

    // Save
    doc.save(`${STUDENT_DATA.studentName.replace(/\s+/g, "_")}_TC.pdf`);
  };

  return (
    <div className="space-y-6 max-w-5xl mx-auto p-4">
      {/* Controls */}
      <div className="flex justify-between items-center bg-muted/50 p-4 rounded-lg border">
        <div>
          <h2 className="text-lg font-semibold">Generate Transfer Certificate</h2>
          <p className="text-sm text-muted-foreground">Preview the certificate before printing.</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={() => window.print()}>
            <Printer className="mr-2 h-4 w-4" /> Print Preview
          </Button>
          <Button onClick={handleGeneratePDF}>
            <Download className="mr-2 h-4 w-4" /> Download PDF
          </Button>
        </div>
      </div>

      {/* Visual Preview (HTML Representation) */}
      <div className="flex justify-center bg-gray-100 py-8 overflow-auto">
        <Card
          id="tc-preview"
          className="w-[210mm] min-h-[297mm] bg-white text-black p-[15mm] shadow-2xl relative box-border font-serif"
        >
          {/* Decorative Border Layer */}
          <div className="absolute inset-[5mm] border-2 border-slate-800 pointer-events-none" />
          <div className="absolute inset-[7mm] border border-slate-400 pointer-events-none" />

          {/* Header */}
          <div className="text-center space-y-2 mb-8">
            <h1 className="text-3xl font-bold text-slate-900 tracking-wide uppercase">
              {SCHOOL_DATA.name}
            </h1>
            <p className="text-sm text-slate-600 font-medium">{SCHOOL_DATA.address}</p>
            <div className="flex justify-center gap-4 text-xs font-bold text-slate-500 uppercase">
              <span>Affiliation No: {SCHOOL_DATA.affiliationNo}</span>
              <span>•</span>
              <span>School Code: {SCHOOL_DATA.schoolCode}</span>
            </div>

            <div className="pt-6 pb-2">
              <span className="text-2xl font-bold uppercase border-b-2 border-black pb-1 inline-block">
                Transfer Certificate
              </span>
            </div>
          </div>

          {/* Meta Info */}
          <div className="flex justify-between text-sm font-bold mb-6 px-2">
            <div>Book No: 01</div>
            <div>TC No: {STUDENT_DATA.tcNumber}</div>
            <div>Adm No: {STUDENT_DATA.admissionNo}</div>
          </div>

          {/* List Content */}
          <div className="space-y-3 text-[15px] leading-relaxed relative z-10">
            <TCRow number="1." label="Name of Pupil" value={STUDENT_DATA.studentName} />
            <TCRow number="2." label="Father's Name" value={STUDENT_DATA.fatherName} />
            <TCRow number="3." label="Mother's Name" value={STUDENT_DATA.motherName} />
            <TCRow number="4." label="Nationality" value={STUDENT_DATA.nationality} />
            <TCRow number="5." label="Category (Gen/SC/ST/OBC)" value={STUDENT_DATA.casteCategory} />
            <TCRow
              number="6."
              label="Date of first admission"
              value={`${formatDateToWords(STUDENT_DATA.dateJoined)} (Class: ${STUDENT_DATA.classJoined})`}
            />
            <TCRow number="7." label="Date of Birth" value={formatDateToWords(STUDENT_DATA.dob)} />
            <TCRow number="8." label="Class last studied" value={STUDENT_DATA.lastClassPassed} />
            <TCRow number="9." label="Result Status" value="Passed Annual Examination" />
            <TCRow number="10." label="Subjects Studied" value={STUDENT_DATA.subjects.join(", ")} />
            <TCRow number="11." label="Promotion granted" value={STUDENT_DATA.qualifiedForPromotion} />
            <TCRow number="12." label="Fees paid upto" value={STUDENT_DATA.feesPaidMonth} />
            <TCRow number="13." label="Total Working Days" value={STUDENT_DATA.totalWorkingDays.toString()} />
            <TCRow number="14." label="Total Days Present" value={STUDENT_DATA.daysPresent.toString()} />
            <TCRow number="15." label="General Conduct" value={STUDENT_DATA.generalConduct} />
            <TCRow number="16." label="Date of Issue" value={formatDateToWords(STUDENT_DATA.dateOfIssue)} />
            <TCRow number="17." label="Reason for leaving" value={STUDENT_DATA.reasonForLeaving} />
          </div>

          {/* Footer / Signatures */}
          <div className="mt-16 pt-8 flex justify-between items-end px-4">
            <div className="text-center">
              <div className="font-bold mb-1">Prepared By</div>
              <div className="text-xs text-muted-foreground">(Name & Designation)</div>
            </div>
            <div className="text-center">
              <div className="font-bold mb-1">Checked By</div>
              <div className="text-xs text-muted-foreground">(Full Name)</div>
            </div>
            <div className="text-center">
              <div className="h-12"></div> {/* Space for seal */}
              <div className="font-bold mb-1">Principal</div>
              <div className="text-xs text-muted-foreground">(Sign & Seal)</div>
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
}

// Helper component for HTML Preview lines
function TCRow({ number, label, value }: { number: string; label: string; value: string }) {
  return (
    <div className="flex items-baseline gap-2">
      <span className="w-8 font-bold text-slate-700">{number}</span>
      <span className="font-bold text-slate-800 w-[240px] shrink-0">{label}</span>
      <span className="flex-1 border-b border-dotted border-slate-400 font-medium text-slate-900 px-2 uppercase">
        {value}
      </span>
    </div>
  );
}

