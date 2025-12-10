"use client";

import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Download, FileText, FileSpreadsheet } from "lucide-react";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import { SCHOOL_NAME, SCHOOL_ADDRESS } from "@/lib/school_constants";

// --- Types ---
interface SummaryCard {
  label: string;
  value: string | number;
  color?: "blue" | "green" | "orange" | "purple" | "red"; // Used for accent colors
}

interface ExportOptions {
  title: string;
  subtitle?: string;
  filename: string;
  tableData: Record<string, any>[];
  tableHeaders: string[];
  summaryCards?: SummaryCard[];
  orientation?: "portrait" | "landscape";
}

// --- Component ---
export function ExportButton({
  onExportPDF,
  onExportCSV,
}: {
  onExportPDF: () => void;
  onExportCSV: () => void;
}) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="outline" size="sm" className="gap-2">
          <Download className="h-4 w-4" />
          Export
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuItem onClick={onExportPDF} className="gap-2 cursor-pointer">
          <FileText className="h-4 w-4" />
          Export as PDF
        </DropdownMenuItem>
        <DropdownMenuItem onClick={onExportCSV} className="gap-2 cursor-pointer">
          <FileSpreadsheet className="h-4 w-4" />
          Export as CSV
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

// --- CSV Export Helper ---
export function exportToCSV(data: Record<string, any>[], filename: string) {
  if (data.length === 0) {
    alert("No data to export");
    return;
  }

  const headers = Object.keys(data[0]);
  const csvContent = [
    headers.join(","),
    ...data.map((row) =>
      headers
        .map((header) => {
          const value = row[header];
          if (value === null || value === undefined) return "";
          // Escape quotes and wrap in quotes
          return `"${String(value).replace(/"/g, '""')}"`;
        })
        .join(",")
    ),
  ].join("\n");

  const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
  const link = document.createElement("a");
  const url = URL.createObjectURL(blob);
  link.setAttribute("href", url);
  link.setAttribute("download", `${filename}_${new Date().toISOString().split('T')[0]}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

// --- PDF Export Helper (The Heavy Lifter) ---
export function generatePDF(options: ExportOptions) {
  const {
    title,
    subtitle,
    filename,
    tableData,
    tableHeaders,
    summaryCards = [],
    orientation = "portrait",
  } = options;

  // Always use portrait for professional documents
  const doc = new jsPDF({
    orientation: "portrait",
    unit: "mm",
    format: "a4",
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 15;
  let currentY = 0;

  const now = new Date();
  const generatedDate = now.toLocaleDateString('en-IN', { 
    day: 'numeric',
    month: 'long', 
    year: 'numeric', 
  });
  const generatedTime = now.toLocaleTimeString('en-IN', { 
    hour: '2-digit', 
    minute: '2-digit',
    hour12: true
  });

  // 1. PROFESSIONAL LETTERHEAD
  const letterheadHeight = 42;
  
  // Letterhead top accent (thin colored bar)
  doc.setFillColor(16, 185, 129); // Emerald 500
  doc.rect(0, 0, pageWidth, 2, "F");
  
  currentY = 10;
  
  // School Name (Centered, Bold)
  doc.setTextColor(15, 23, 42); // Slate 900
  doc.setFontSize(16);
  doc.setFont("helvetica", "bold");
  doc.text(SCHOOL_NAME, pageWidth / 2, currentY, { align: "center" });
  
  // School Address (Centered, below name)
  currentY += 6;
  doc.setFontSize(9);
  doc.setFont("helvetica", "normal");
  doc.setTextColor(71, 85, 105); // Slate 600
  doc.text(SCHOOL_ADDRESS, pageWidth / 2, currentY, { align: "center" });
  
  // Contact details (optional)
  currentY += 4.5;
  doc.setFontSize(8);
  doc.setTextColor(100, 116, 139); // Slate 500
  doc.text("Phone: +91-120-1234567 | Email: info@aurobindopublicschool.edu.in", pageWidth / 2, currentY, { align: "center" });
  
  // Divider line after letterhead
  currentY += 5;
  doc.setDrawColor(203, 213, 225); // Slate 300
  doc.setLineWidth(0.5);
  doc.line(margin, currentY, pageWidth - margin, currentY);
  
  // 2. REPORT INFORMATION
  currentY += 8;
  
  // Report Title
  doc.setTextColor(15, 23, 42);
  doc.setFontSize(13);
  doc.setFont("helvetica", "bold");
  doc.text(title, margin, currentY);
  
  // Generated date (right aligned)
  doc.setFontSize(8);
  doc.setTextColor(100, 116, 139);
  doc.setFont("helvetica", "normal");
  doc.text(
    `Generated: ${generatedDate} at ${generatedTime}`,
    pageWidth - margin,
    currentY,
    { align: "right" }
  );
  
  // Subtitle (if exists)
  if (subtitle) {
    currentY += 5;
    doc.setFontSize(9);
    doc.setTextColor(71, 85, 105);
    doc.text(subtitle, margin, currentY);
  }
  
  currentY += 8;

  // 2. SUMMARY CARDS (Optimized for Portrait)
  if (summaryCards.length > 0) {
    const cardsPerRow = Math.min(summaryCards.length, 4);
    const cardGap = 3;
    const cardWidth = (pageWidth - (margin * 2) - (cardGap * (cardsPerRow - 1))) / cardsPerRow;
    const cardHeight = 17;
    const cardPadding = 2.5;
    
    const rows = Math.ceil(summaryCards.length / cardsPerRow);
    
    for (let row = 0; row < rows; row++) {
      const startIdx = row * cardsPerRow;
      const endIdx = Math.min(startIdx + cardsPerRow, summaryCards.length);
      const cardsInRow = summaryCards.slice(startIdx, endIdx);

      cardsInRow.forEach((card, index) => {
        const xPos = margin + (index * (cardWidth + cardGap));
        
        // Determine color scheme
        let bgColor = [239, 246, 255]; // Blue 50
        let borderColor = [191, 219, 254]; // Blue 200
        let textColor = [30, 64, 175]; // Blue 800
        
        if (card.color === "green") {
          bgColor = [236, 253, 245]; // Emerald 50
          borderColor = [167, 243, 208]; // Emerald 200
          textColor = [6, 95, 70]; // Emerald 800
        } else if (card.color === "orange") {
          bgColor = [255, 247, 237]; // Orange 50
          borderColor = [254, 215, 170]; // Orange 200
          textColor = [154, 52, 18]; // Orange 800
        } else if (card.color === "purple") {
          bgColor = [250, 245, 255]; // Purple 50
          borderColor = [221, 214, 254]; // Purple 200
          textColor = [107, 33, 168]; // Purple 800
        }

        // Draw Card Container
        doc.setDrawColor(borderColor[0], borderColor[1], borderColor[2]);
        doc.setFillColor(bgColor[0], bgColor[1], bgColor[2]);
        doc.setLineWidth(0.3);
        doc.roundedRect(xPos, currentY, cardWidth, cardHeight, 1.5, 1.5, "FD");

        // Value (Bold)
        doc.setTextColor(15, 23, 42);
        doc.setFontSize(12);
        doc.setFont("helvetica", "bold");
        const displayValue = String(card.value).replace(/₹/g, "Rs. ");
        doc.text(displayValue, xPos + cardPadding, currentY + 9.5, { align: "left" });

        // Label (Colored)
        doc.setTextColor(textColor[0], textColor[1], textColor[2]);
        doc.setFontSize(7.5);
        doc.setFont("helvetica", "normal");
        doc.text(card.label, xPos + cardPadding, currentY + 14, { align: "left" });
      });
      
      currentY += cardHeight + 3;
    }

    currentY += 5;
  }

  // 3. DATA TABLE (Optimized for Landscape)
  const rows = tableData.map((row) =>
    tableHeaders.map((header) => {
      const val = row[header];
      if (typeof val === "number") return val;
      return String(val || "").replace(/₹/g, "Rs. ");
    })
  );

  // Create column styles with appropriate widths for landscape
  const columnStyles: Record<number, any> = {};
  const availableWidth = pageWidth - (margin * 2);
  
  // Calculate proportional widths based on content type
  tableHeaders.forEach((header, index) => {
    const headerLower = header.toLowerCase();
    let halign: 'left' | 'right' | 'center' = 'left';
    
    // Right align for numbers, amounts, percentages
    if (headerLower.includes('amount') || headerLower.includes('total') || 
        headerLower.includes('paid') || headerLower.includes('balance') ||
        headerLower.includes('due') || headerLower.includes('collected') ||
        headerLower.includes('percentage') || headerLower.includes('%') ||
        headerLower.includes('count') || headerLower.includes('days')) {
      halign = 'right';
    }
    
    columnStyles[index] = {
      halign: halign,
    };
  });

  autoTable(doc, {
    startY: currentY,
    head: [tableHeaders],
    body: rows,
    theme: "striped",
    styles: {
      fontSize: 8.5,
      cellPadding: { top: 3.5, right: 2.5, bottom: 3.5, left: 2.5 },
      lineColor: [226, 232, 240], // Slate 200
      lineWidth: 0.2,
      textColor: [15, 23, 42], // Dark text
      font: "helvetica",
      overflow: 'linebreak',
      cellWidth: 'auto',
    },
    headStyles: {
      fillColor: [248, 250, 252], // Slate 50
      textColor: [15, 23, 42], // Dark text
      fontStyle: "bold",
      fontSize: 8.5,
      halign: "left",
      lineColor: [203, 213, 225], // Slate 300
      lineWidth: 0.3,
    },
    alternateRowStyles: {
      fillColor: [255, 255, 255], // White
    },
    columnStyles: columnStyles,
    didParseCell: function(data) {
      if (data.section === 'body' && typeof data.cell.raw === 'number') {
        data.cell.styles.halign = 'right';
      }
      const text = String(data.cell.raw);
      if (data.section === 'body' && (text.includes("Rs.") || text.includes("%"))) {
        data.cell.styles.halign = 'right';
      }
    },
    margin: { left: margin, right: margin },
    tableWidth: availableWidth,
  });

  // 4. FOOTER (Professional)
  const pageCount = doc.internal.getNumberOfPages();
  for (let i = 1; i <= pageCount; i++) {
    doc.setPage(i);
    
    // Footer divider line
    doc.setDrawColor(226, 232, 240); // Slate 200
    doc.setLineWidth(0.2);
    doc.line(margin, pageHeight - 15, pageWidth - margin, pageHeight - 15);
    
    // Footer text
    doc.setFontSize(7.5);
    doc.setTextColor(100, 116, 139); // Slate 500
    doc.setFont("helvetica", "normal");
    
    // Page number (center)
    doc.text(
      `Page ${i} of ${pageCount}`,
      pageWidth / 2,
      pageHeight - 10,
      { align: "center" }
    );
    
    // Confidential (left)
    doc.text(
      "Confidential Report",
      margin,
      pageHeight - 10,
      { align: "left" }
    );
    
    // School name (right)
    doc.setFontSize(7);
    doc.text(
      SCHOOL_NAME,
      pageWidth - margin,
      pageHeight - 10,
      { align: "right" }
    );
  }

  // Save
  doc.save(`${filename}_${now.toISOString().split('T')[0]}.pdf`);
}