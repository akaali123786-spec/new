"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/Badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { CreditCard, Download, Calendar, CheckCircle2, Clock, AlertCircle, IndianRupee } from "lucide-react";
import { format } from "date-fns";
import { toastSuccess, toastError } from "@/lib/toast-helpers";
import { SCHOOL_NAME, LOGO } from "@/lib/school_constants";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";

interface Fee {
  id: string;
  name: string;
  amount: number;
  dueDate: Date;
  status: "paid" | "pending" | "overdue";
  paidDate?: Date;
  paymentMethod?: string;
  transactionId?: string;
}

const fees: Fee[] = [
  {
    id: "1",
    name: "Tuition Fee - Semester 1",
    amount: 50000,
    dueDate: new Date(2024, 0, 15),
    status: "paid",
    paidDate: new Date(2024, 0, 10),
    paymentMethod: "Online Banking",
    transactionId: "TXN123456789",
  },
  {
    id: "2",
    name: "Library Fee",
    amount: 2000,
    dueDate: new Date(2024, 1, 1),
    status: "paid",
    paidDate: new Date(2024, 0, 28),
    paymentMethod: "UPI",
    transactionId: "TXN987654321",
  },
  {
    id: "3",
    name: "Laboratory Fee",
    amount: 5000,
    dueDate: new Date(2024, 1, 15),
    status: "pending",
  },
  {
    id: "4",
    name: "Sports Fee",
    amount: 3000,
    dueDate: new Date(2024, 0, 20),
    status: "overdue",
  },
  {
    id: "5",
    name: "Hostel Fee - Semester 1",
    amount: 25000,
    dueDate: new Date(2024, 2, 1),
    status: "pending",
  },
  {
    id: "6",
    name: "Examination Fee",
    amount: 1500,
    dueDate: new Date(2024, 1, 10),
    status: "paid",
    paidDate: new Date(2024, 1, 5),
    paymentMethod: "Credit Card",
    transactionId: "TXN456789123",
  },
];

export default function FeesPage() {
  const [filterStatus, setFilterStatus] = useState<string>("all");

  const filteredFees = fees.filter((fee) => {
    if (filterStatus === "all") return true;
    return fee.status === filterStatus;
  });

  const totalAmount = fees.reduce((sum, fee) => sum + fee.amount, 0);
  const paidAmount = fees
    .filter((fee) => fee.status === "paid")
    .reduce((sum, fee) => sum + fee.amount, 0);
  const pendingAmount = fees
    .filter((fee) => fee.status === "pending")
    .reduce((sum, fee) => sum + fee.amount, 0);
  const overdueAmount = fees
    .filter((fee) => fee.status === "overdue")
    .reduce((sum, fee) => sum + fee.amount, 0);

  const handlePayNow = (fee: Fee) => {
    toastSuccess(`Redirecting to payment for ${fee.name}`);
    // In a real app, this would redirect to payment gateway
  };

  const handleDownloadReceipt = async (fee: Fee) => {
    const doc = new jsPDF();
    const pageWidth = doc.internal.pageSize.width;
    const pageHeight = doc.internal.pageSize.height;
    const margin = 15;
    let yPos = margin;

    // Top Blue Banner
    doc.setFillColor(59, 130, 246);
    doc.rect(0, 0, pageWidth, 8, "F");

    // Company Logo Area (Left) - Add logo from constants
    try {
      // Load the logo image
      const logoResponse = await fetch(LOGO.src);
      const logoBlob = await logoResponse.blob();
      const logoUrl = URL.createObjectURL(logoBlob);
      
      const logoImg = new Image();
      logoImg.crossOrigin = "Anonymous";
      
      await new Promise((resolve, reject) => {
        logoImg.onload = resolve;
        logoImg.onerror = reject;
        logoImg.src = logoUrl;
      });
      
      // Convert image to base64 for jsPDF
      const canvas = document.createElement("canvas");
      const ctx = canvas.getContext("2d");
      canvas.width = logoImg.width;
      canvas.height = logoImg.height;
      ctx?.drawImage(logoImg, 0, 0);
      const logoDataUrl = canvas.toDataURL("image/png");
      
      // Add logo to PDF
      doc.addImage(logoDataUrl, "PNG", margin, yPos, 30, 20);
      
      // Clean up
      URL.revokeObjectURL(logoUrl);
    } catch (error) {
      // Fallback if logo fails to load
      doc.setFillColor(240, 240, 240);
      doc.roundedRect(margin, yPos, 30, 20, 2, 2, "F");
      doc.setTextColor(100, 116, 139);
      doc.setFontSize(8);
      doc.setFont("helvetica", "normal");
      doc.text("LOGO", margin + 15, yPos + 12, { align: "center" });
    }

    // Company Name and Details (Left)
    doc.setTextColor(15, 23, 42);
    doc.setFontSize(18);
    doc.setFont("helvetica", "bold");
    doc.text(SCHOOL_NAME, margin + 35, yPos + 5);
    
    doc.setFontSize(9);
    doc.setFont("helvetica", "normal");
    doc.setTextColor(100, 116, 139);
    doc.text("GSTIN: 12ABCDE1234F1Z5", margin + 35, yPos + 11);

    // Receipt Number and Date (Right)
    const receiptNumber = `RCP-${fee.id.padStart(6, "0")}`;
    const receiptDate = fee.paidDate ? format(fee.paidDate, "dd-MMM-yyyy") : format(new Date(), "dd-MMM-yyyy");
    
    doc.setTextColor(15, 23, 42);
    doc.setFontSize(14);
    doc.setFont("helvetica", "bold");
    doc.text(receiptNumber, pageWidth - margin, yPos + 5, { align: "right" });
    
    doc.setFontSize(9);
    doc.setFont("helvetica", "normal");
    doc.text(`Date: ${receiptDate}`, pageWidth - margin, yPos + 11, { align: "right" });

    yPos += 25;

    // Bill To and Shipping To Sections (Side by Side)
    const sectionWidth = (pageWidth - margin * 2 - 10) / 2;
    
    // Bill To Section
    doc.setFillColor(240, 240, 240);
    doc.roundedRect(margin, yPos, sectionWidth, 35, 2, 2, "F");
    doc.setTextColor(15, 23, 42);
    doc.setFontSize(10);
    doc.setFont("helvetica", "bold");
    doc.text("Bill To:", margin + 5, yPos + 6);
    
    doc.setFontSize(9);
    doc.setFont("helvetica", "normal");
    doc.text("John Doe", margin + 5, yPos + 12);
    doc.text("Student ID: STU2024001", margin + 5, yPos + 17);
    doc.text("2nd Floor, 12th Main Road", margin + 5, yPos + 22);
    doc.text("Sector 6, Springfield, State - 123456", margin + 5, yPos + 27);
    doc.text("GSTIN: 12ABCDE1234F1Z5", margin + 5, yPos + 32);

    // Shipping To Section (Same as Bill To for fees)
    const shippingX = margin + sectionWidth + 10;
    doc.setFillColor(240, 240, 240);
    doc.roundedRect(shippingX, yPos, sectionWidth, 35, 2, 2, "F");
    doc.setTextColor(15, 23, 42);
    doc.setFontSize(10);
    doc.setFont("helvetica", "bold");
    doc.text("Shipping To:", shippingX + 5, yPos + 6);
    
    doc.setFontSize(9);
    doc.setFont("helvetica", "normal");
    doc.text("John Doe", shippingX + 5, yPos + 12);
    doc.text("Student ID: STU2024001", shippingX + 5, yPos + 17);
    doc.text("2nd Floor, 12th Main Road", shippingX + 5, yPos + 22);
    doc.text("Sector 6, Springfield, State - 123456", shippingX + 5, yPos + 27);
    doc.text("GSTIN: 12ABCDE1234F1Z5", shippingX + 5, yPos + 32);

    yPos += 42;

    // Additional Details Row
    doc.setFontSize(8);
    doc.setFont("helvetica", "normal");
    doc.setTextColor(100, 116, 139);
    doc.text(`PO Bill No: ${fee.transactionId || "N/A"}`, margin, yPos);
    doc.text(`E-way Bill No: ${fee.id.padStart(12, "0")}`, margin + 60, yPos);
    doc.text(`Vehicle No: N/A`, margin + 120, yPos);
    yPos += 8;

    // Itemized Table
    const gstRate = 18;
    const subtotal = fee.amount;
    const discount = 0;
    const taxableAmount = subtotal - discount;
    const gstAmount = (taxableAmount * gstRate) / 100;
    const totalAmount = taxableAmount + gstAmount;

    // Calculate table width
    const tableWidth = pageWidth - (margin * 2);
    
    // Table data - Clean headers like invoify
    const tableHead = [
      "Item Description",
      "Fee Amount",
      "Discount",
      "Tax",
      "Amount",
    ];
    
    const tableBody = [
      [
        fee.name,
        subtotal.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 }),
        discount.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 }),
        `${gstAmount.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} (${gstRate}%)`,
        totalAmount.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 }),
      ],
      [
        "Total",
        subtotal.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 }),
        discount.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 }),
        gstAmount.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 }),
        totalAmount.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 }),
      ],
    ];

    // Column widths - adjusted for 5 columns
    const colWidths = [
      tableWidth * 0.40, // Item Description
      tableWidth * 0.18, // Fee Amount
      tableWidth * 0.14, // Discount
      tableWidth * 0.14, // Tax
      tableWidth * 0.14, // Amount
    ];

    autoTable(doc, {
      startY: yPos,
      head: [tableHead],
      body: tableBody,
      theme: "striped",
      tableWidth: tableWidth,
      margin: { left: margin, right: margin },
      headStyles: {
        fillColor: [59, 130, 246],
        textColor: [255, 255, 255],
        fontStyle: "bold",
        fontSize: 6,
        font: "helvetica",
        cellPadding: { top: 5, bottom: 5, left: 5, right: 5 },
        lineWidth: 0.1,
        lineColor: [255, 255, 255],
        valign: "middle",
        halign: "center",
      },
      bodyStyles: {
        textColor: [31, 41, 55],
        fontSize: 7,
        font: "helvetica",
        fontStyle: "normal",
        cellPadding: { top: 4, bottom: 4, left: 5, right: 5 },
        lineColor: [229, 231, 235],
        lineWidth: 0.1,
      },
      columnStyles: {
        0: { 
          cellWidth: colWidths[0], 
          halign: "left", 
          fontSize: 7, 
          font: "helvetica", 
          fontStyle: "normal" 
        },
        1: { 
          cellWidth: colWidths[1], 
          halign: "right", 
          fontSize: 7, 
          font: "helvetica", 
          fontStyle: "normal" 
        },
        2: { 
          cellWidth: colWidths[2], 
          halign: "right", 
          fontSize: 7, 
          font: "helvetica", 
          fontStyle: "normal" 
        },
        3: { 
          cellWidth: colWidths[3], 
          halign: "right", 
          fontSize: 7, 
          font: "helvetica", 
          fontStyle: "normal" 
        },
        4: { 
          cellWidth: colWidths[4], 
          halign: "right", 
          fontSize: 7, 
          font: "helvetica", 
          fontStyle: "normal" 
        },
      },
      didParseCell: function (data: any) {
        if (data.section === "head") {
          // Clean header styling - no letter spacing
          data.cell.styles.font = "helvetica";
          data.cell.styles.fontStyle = "bold";
          data.cell.styles.fontSize = 6;
          data.cell.styles.textColor = [255, 255, 255];
          data.cell.styles.valign = "middle";
          data.cell.styles.lineColor = [255, 255, 255];
          // Header alignment - first column left, others center
          if (data.column.index === 0) {
            data.cell.styles.halign = "left";
          } else {
            data.cell.styles.halign = "center";
          }
        }
        if (data.row.index === 1 && data.section === "body") {
          // Total row styling
          data.cell.styles.fillColor = [59, 130, 246];
          data.cell.styles.textColor = [255, 255, 255];
          data.cell.styles.fontStyle = "bold";
          data.cell.styles.fontSize = 7;
        }
      },
      styles: {
        lineColor: [229, 231, 235],
        lineWidth: 0.1,
        overflow: "linebreak",
        font: "helvetica",
        fontStyle: "normal",
      },
    });

    yPos = (doc as any).lastAutoTable.finalY + 15;

    // Check if we need a new page
    if (yPos > pageHeight - 80) {
      doc.addPage();
      yPos = margin;
    }

    // Bottom Section - Bank Details and QR Code
    const bottomSectionY = yPos;
    const bottomSectionWidth = (pageWidth - margin * 2 - 10) / 2;

    // Bank Details (Left)
    doc.setFontSize(9);
    doc.setFont("helvetica", "bold");
    doc.setTextColor(15, 23, 42);
    doc.text("Bank Details:", margin, bottomSectionY);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8);
    doc.setTextColor(100, 116, 139);
    doc.text("Account Number: 123455667788990", margin, bottomSectionY + 6);
    doc.text("IFSC Code: SBIN0000811", margin, bottomSectionY + 11);
    doc.text("Bank & Branch: State Bank of India, Springfield", margin, bottomSectionY + 16);

    // QR Code Area (Right) - Load from /qr.png
    const qrX = margin + bottomSectionWidth + 10;
    try {
      // Load the QR code image
      const qrResponse = await fetch("/qr.png");
      const qrBlob = await qrResponse.blob();
      const qrUrl = URL.createObjectURL(qrBlob);
      
      const qrImg = new Image();
      qrImg.crossOrigin = "anonymous";
      
      await new Promise((resolve, reject) => {
        qrImg.onload = resolve;
        qrImg.onerror = reject;
        qrImg.src = qrUrl;
      });
      
      // Convert image to base64 for jsPDF
      const qrCanvas = document.createElement("canvas");
      const qrCtx = qrCanvas.getContext("2d");
      qrCanvas.width = qrImg.width;
      qrCanvas.height = qrImg.height;
      qrCtx?.drawImage(qrImg, 0, 0);
      const qrDataUrl = qrCanvas.toDataURL("image/png");
      
      // Add QR code to PDF (35x35 size)
      doc.addImage(qrDataUrl, "PNG", qrX + (bottomSectionWidth - 35) / 2, bottomSectionY, 35, 35);
      
      // Clean up
      URL.revokeObjectURL(qrUrl);
      
      // Add text below QR code
      doc.setFontSize(8);
      doc.setFont("helvetica", "normal");
      doc.setTextColor(100, 116, 139);
      doc.text("Scan with your payment app", qrX + bottomSectionWidth / 2, bottomSectionY + 38, { align: "center" });
      
      // Adjust yPos for QR code + text
      yPos = bottomSectionY + 45;
    } catch (error) {
      // Fallback if QR code fails to load
      doc.setFillColor(240, 240, 240);
      doc.roundedRect(qrX, bottomSectionY, bottomSectionWidth, 35, 2, 2, "F");
      doc.setFontSize(8);
      doc.setFont("helvetica", "bold");
      doc.setTextColor(15, 23, 42);
      doc.text("Scan & Pay", qrX + bottomSectionWidth / 2, bottomSectionY + 8, { align: "center" });
      doc.setFont("helvetica", "normal");
      doc.setTextColor(100, 116, 139);
      doc.text("Payment ID: springfield@paytm", qrX + bottomSectionWidth / 2, bottomSectionY + 20, { align: "center" });
      doc.text("Scan with your payment app", qrX + bottomSectionWidth / 2, bottomSectionY + 25, { align: "center" });
      doc.text("to make payment", qrX + bottomSectionWidth / 2, bottomSectionY + 30, { align: "center" });
      
      // Adjust yPos for fallback
      yPos = bottomSectionY + 40;
    }

    // Authorized Signature Area
    doc.setDrawColor(200, 200, 200);
    doc.line(margin, yPos, pageWidth - margin, yPos);
    yPos += 8;
    
    const signatureX = pageWidth - margin - 50;
    try {
      // Load the signature image
      const signResponse = await fetch("/sign.png");
      const signBlob = await signResponse.blob();
      const signUrl = URL.createObjectURL(signBlob);
      
      const signImg = new Image();
      signImg.crossOrigin = "anonymous";
      
      await new Promise((resolve, reject) => {
        signImg.onload = resolve;
        signImg.onerror = reject;
        signImg.src = signUrl;
      });
      
      // Convert image to base64 for jsPDF
      const signCanvas = document.createElement("canvas");
      const signCtx = signCanvas.getContext("2d");
      signCanvas.width = signImg.width;
      signCanvas.height = signImg.height;
      signCtx?.drawImage(signImg, 0, 0);
      const signDataUrl = signCanvas.toDataURL("image/png");
      
      // Add signature to PDF (50x20 size)
      doc.addImage(signDataUrl, "PNG", signatureX, yPos, 50, 20);
      
      // Clean up
      URL.revokeObjectURL(signUrl);
      
      // Add label below signature
      doc.setFontSize(8);
      doc.setFont("helvetica", "normal");
      doc.setTextColor(100, 116, 139);
      doc.text("Authorised Signature", signatureX + 25, yPos + 25, { align: "center" });
    } catch (error) {
      // Fallback if signature fails to load
      doc.setDrawColor(200, 200, 200);
      doc.rect(signatureX, yPos, 50, 20);
      doc.setFontSize(8);
      doc.setFont("helvetica", "normal");
      doc.setTextColor(100, 116, 139);
      doc.text("Authorised Signature", signatureX + 25, yPos + 25, { align: "center" });
    }

    // Terms & Notes (Left)
    doc.setFontSize(9);
    doc.setFont("helvetica", "bold");
    doc.setTextColor(15, 23, 42);
    doc.text("Terms & Notes:", margin, yPos + 5);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8);
    doc.setTextColor(100, 116, 139);
    doc.text("• Payment receipt is valid for accounting purposes", margin, yPos + 11);
    doc.text("• Refund and cancellation policy as per school guidelines", margin, yPos + 16);
    doc.text("• For queries, contact accounts department", margin, yPos + 21);

    yPos += 30;

    // Declaration
    doc.setFontSize(9);
    doc.setFont("helvetica", "bold");
    doc.setTextColor(15, 23, 42);
    doc.text("Happy Learning!!", margin, yPos);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8);
    doc.setTextColor(100, 116, 139);
    doc.text("Fee payment confirmation will be sent via email within 24 hours.", margin, yPos + 5);

    // Bottom Blue Banner with Footer
    const footerY = pageHeight - 25;
    doc.setFillColor(59, 130, 246);
    doc.rect(0, footerY, pageWidth, 25, "F");
    
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(8);
    doc.setFont("helvetica", "normal");
    doc.text("No.12, Education Street, Springfield, State - 123456, India", pageWidth / 2, footerY + 6, { align: "center" });
    doc.text("Mobile: +91 98765 43210 | Phone: +91 98765 43210 | Website: www.springfield.edu", pageWidth / 2, footerY + 12, { align: "center" });
    
    doc.setFontSize(7);
    doc.setTextColor(200, 200, 255);
    doc.text("Powered by Springfield School Management System", pageWidth - margin, footerY + 20, { align: "right" });

    // Save the PDF
    const fileName = `Receipt_${fee.name.replace(/\s+/g, "_")}_${fee.id}.pdf`;
    doc.save(fileName);
    toastSuccess("Receipt downloaded successfully!");
  };

  // Helper function to convert number to words
  const convertNumberToWords = (amount: number): string => {
    const ones = ["", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine"];
    const teens = ["Ten", "Eleven", "Twelve", "Thirteen", "Fourteen", "Fifteen", "Sixteen", "Seventeen", "Eighteen", "Nineteen"];
    const tens = ["", "", "Twenty", "Thirty", "Forty", "Fifty", "Sixty", "Seventy", "Eighty", "Ninety"];

    if (amount === 0) return "Zero";

    const convertHundreds = (num: number): string => {
      let result = "";
      if (num >= 100) {
        result += ones[Math.floor(num / 100)] + " Hundred ";
        num %= 100;
      }
      if (num >= 20) {
        result += tens[Math.floor(num / 10)] + " ";
        num %= 10;
      } else if (num >= 10) {
        result += teens[num - 10] + " ";
        return result;
      }
      if (num > 0) {
        result += ones[num] + " ";
      }
      return result;
    };

    let words = "";
    const crores = Math.floor(amount / 10000000);
    const lakhs = Math.floor((amount % 10000000) / 100000);
    const thousands = Math.floor((amount % 100000) / 1000);
    const hundreds = amount % 1000;

    if (crores > 0) {
      words += convertHundreds(crores) + "Crore ";
    }
    if (lakhs > 0) {
      words += convertHundreds(lakhs) + "Lakh ";
    }
    if (thousands > 0) {
      words += convertHundreds(thousands) + "Thousand ";
    }
    if (hundreds > 0) {
      words += convertHundreds(hundreds);
    }

    return words.trim() + " Rupees";
  };

  const getStatusBadge = (status: Fee["status"]) => {
    switch (status) {
      case "paid":
        return (
          <Badge variant="success" className="flex items-center justify-center gap-1 mx-auto">
            <CheckCircle2 className="w-3 h-3" />
            Paid
          </Badge>
        );
      case "pending":
        return (
          <Badge variant="default" className="flex items-center justify-center gap-1 mx-auto">
            <Clock className="w-3 h-3" />
            Pending
          </Badge>
        );
      case "overdue":
        return (
          <Badge variant="error" className="flex items-center justify-center gap-1 mx-auto">
            <AlertCircle className="w-3 h-3" />
            Overdue
          </Badge>
        );
    }
  };

  return (
    <div className="p-2 sm:p-4 md:p-6 space-y-4 sm:space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold mb-2">Fees</h1>
        <p className="text-sm sm:text-base text-muted-foreground">
          View and manage your fee payments and statements
        </p>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div className="rounded-lg border bg-card p-4 sm:p-6">
          <div className="flex items-center justify-between mb-2">
            <p className="text-sm text-muted-foreground">Total Fees</p>
            <CreditCard className="h-4 w-4 sm:h-5 sm:w-5 text-muted-foreground" />
          </div>
          <p className="text-xl sm:text-2xl font-bold flex items-center gap-1">
            <IndianRupee className="h-4 w-4 sm:h-5 sm:w-5" />
            {totalAmount.toLocaleString("en-IN")}
          </p>
        </div>

        <div className="rounded-lg border bg-card p-4 sm:p-6">
          <div className="flex items-center justify-between mb-2">
            <p className="text-sm text-muted-foreground">Paid</p>
            <CheckCircle2 className="h-4 w-4 sm:h-5 sm:w-5 text-green-600 dark:text-green-400" />
          </div>
          <p className="text-xl sm:text-2xl font-bold text-green-600 dark:text-green-400 flex items-center gap-1">
            <IndianRupee className="h-4 w-4 sm:h-5 sm:w-5" />
            {paidAmount.toLocaleString("en-IN")}
          </p>
        </div>

        <div className="rounded-lg border bg-card p-4 sm:p-6">
          <div className="flex items-center justify-between mb-2">
            <p className="text-sm text-muted-foreground">Pending</p>
            <Clock className="h-4 w-4 sm:h-5 sm:w-5 text-yellow-600 dark:text-yellow-400" />
          </div>
          <p className="text-xl sm:text-2xl font-bold text-yellow-600 dark:text-yellow-400 flex items-center gap-1">
            <IndianRupee className="h-4 w-4 sm:h-5 sm:w-5" />
            {pendingAmount.toLocaleString("en-IN")}
          </p>
        </div>

        <div className="rounded-lg border bg-card p-4 sm:p-6">
          <div className="flex items-center justify-between mb-2">
            <p className="text-sm text-muted-foreground">Overdue</p>
            <AlertCircle className="h-4 w-4 sm:h-5 sm:w-5 text-red-600 dark:text-red-400" />
          </div>
          <p className="text-xl sm:text-2xl font-bold text-red-600 dark:text-red-400 flex items-center gap-1">
            <IndianRupee className="h-4 w-4 sm:h-5 sm:w-5" />
            {overdueAmount.toLocaleString("en-IN")}
          </p>
        </div>
      </div>

      {/* Filters and Actions */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 sm:gap-4">
        <Select value={filterStatus} onValueChange={setFilterStatus}>
          <SelectTrigger className="w-full sm:w-[200px]">
            <SelectValue placeholder="Filter by status" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Fees</SelectItem>
            <SelectItem value="paid">Paid</SelectItem>
            <SelectItem value="pending">Pending</SelectItem>
            <SelectItem value="overdue">Overdue</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Fees Table - Desktop */}
      <div className="hidden md:block rounded-lg border bg-card overflow-hidden">
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="min-w-[200px]">Fee Name</TableHead>
                <TableHead className="min-w-[120px]">Amount</TableHead>
                <TableHead className="min-w-[120px]">Due Date</TableHead>
                <TableHead className="min-w-[100px]">Status</TableHead>
                <TableHead className="min-w-[150px] hidden md:table-cell">Payment Details</TableHead>
                <TableHead className="text-right min-w-[150px]">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredFees.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} className="text-center py-8 text-muted-foreground">
                    No fees found
                  </TableCell>
                </TableRow>
              ) : (
                filteredFees.map((fee) => (
                  <TableRow key={fee.id}>
                    <TableCell className="font-medium">{fee.name}</TableCell>
                    <TableCell>
                      <span className="flex items-center gap-1 font-semibold">
                        <IndianRupee className="h-3 w-3 sm:h-4 sm:w-4" />
                        {fee.amount.toLocaleString("en-IN")}
                      </span>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-1.5 text-sm">
                        <Calendar className="h-3 w-3 sm:h-4 sm:w-4 text-muted-foreground" />
                        {format(fee.dueDate, "MMM d, yyyy")}
                      </div>
                    </TableCell>
                    <TableCell className="text-center">{getStatusBadge(fee.status)}</TableCell>
                    <TableCell className="hidden md:table-cell">
                      {fee.status === "paid" ? (
                        <div className="space-y-1 text-sm">
                          <p className="text-muted-foreground">
                            Paid: {fee.paidDate && format(fee.paidDate, "MMM d, yyyy")}
                          </p>
                          <p className="text-xs text-muted-foreground">
                            {fee.paymentMethod} • {fee.transactionId}
                          </p>
                        </div>
                      ) : (
                        <span className="text-sm text-muted-foreground">-</span>
                      )}
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex items-center justify-end gap-2">
                        {fee.status === "paid" ? (
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => handleDownloadReceipt(fee)}
                            className="flex items-center gap-1.5"
                          >
                            <Download className="h-3 w-3 sm:h-4 sm:w-4" />
                            <span className="hidden sm:inline">Receipt</span>
                          </Button>
                        ) : (
                          <Button
                            size="sm"
                            onClick={() => handlePayNow(fee)}
                            className="flex items-center gap-1.5"
                          >
                            <CreditCard className="h-3 w-3 sm:h-4 sm:w-4" />
                            <span className="hidden sm:inline">Pay Now</span>
                            <span className="sm:hidden">Pay</span>
                          </Button>
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>
      </div>

      {/* Mobile View - Card Layout */}
      {filteredFees.length === 0 ? (
        <div className="md:hidden rounded-lg border bg-card p-8 text-center">
          <p className="text-muted-foreground">No fees found</p>
        </div>
      ) : (
        <div className="md:hidden space-y-3">
        {filteredFees.map((fee) => (
          <div key={fee.id} className="rounded-lg border bg-card p-4 space-y-3">
            <div className="flex items-start justify-between">
              <div className="flex-1">
                <h3 className="font-semibold mb-1">{fee.name}</h3>
                <div className="flex items-center gap-1 text-sm text-muted-foreground mb-2">
                  <Calendar className="h-3 w-3" />
                  Due: {format(fee.dueDate, "MMM d, yyyy")}
                </div>
                <div className="flex items-center gap-1 font-semibold mb-2">
                  <IndianRupee className="h-4 w-4" />
                  {fee.amount.toLocaleString("en-IN")}
                </div>
                {getStatusBadge(fee.status)}
              </div>
            </div>
            {fee.status === "paid" && (
              <div className="pt-2 border-t text-sm space-y-1">
                <p className="text-muted-foreground">
                  Paid: {fee.paidDate && format(fee.paidDate, "MMM d, yyyy")}
                </p>
                <p className="text-xs text-muted-foreground">
                  {fee.paymentMethod} • {fee.transactionId}
                </p>
              </div>
            )}
            <div className="pt-2 border-t">
              {fee.status === "paid" ? (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => handleDownloadReceipt(fee)}
                  className="w-full flex items-center justify-center gap-1.5"
                >
                  <Download className="h-4 w-4" />
                  Download Receipt
                </Button>
              ) : (
                <Button
                  size="sm"
                  onClick={() => handlePayNow(fee)}
                  className="w-full flex items-center justify-center gap-1.5"
                >
                  <CreditCard className="h-4 w-4" />
                  Pay Now
                </Button>
              )}
            </div>
          </div>
        ))}
        </div>
      )}
    </div>
  );
}
