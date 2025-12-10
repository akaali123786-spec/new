"use client";

import React, { useState, useMemo, useEffect } from "react";
import { 
  Search, Plus, Settings, LayoutDashboard,
  CreditCard, FileText, X, Loader2, CheckCircle2, FileSpreadsheet, Eye, Download, Printer,
  PlusCircle, Ticket
} from "lucide-react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import { format } from "date-fns";
import { toastSuccess, toastError } from "@/lib/toast-helpers";
import { getAllActiveStudents } from "@/features/admin/students/queries/get-all-active-students";
import { processPayment } from "@/features/admin/fees/mutations/process-payment";
import { cancelPayment } from "@/features/admin/fees/mutations/cancel-payment";
import { createAdjustment } from "@/features/admin/fees/mutations/create-adjustment";
import { LOGO, SCHOOL_NAME, SCHOOL_ADDRESS, CURRENT_ACADEMIC_YEAR } from "@/lib/school_constants";
import { Separator } from "@/components/ui/separator";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";

// --- Utility ---
const formatINR = (value: number) => 
  new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(value);

const formatDate = (dateString: string) => {
  return new Date(dateString).toLocaleDateString('en-IN', {
    day: 'numeric', month: 'short', year: 'numeric'
  });
};

// Parse method details string into key-value pairs
const parseMethodDetails = (methodDetails?: string): Record<string, string> => {
  if (!methodDetails) return {};
  
  const details: Record<string, string> = {};
  const parts = methodDetails.split(", ");
  
  parts.forEach(part => {
    if (part.includes(":")) {
      const [key, ...valueParts] = part.split(":");
      const value = valueParts.join(":").trim();
      const cleanKey = key.trim();
      
      // Map keys to readable labels
      const keyMap: Record<string, string> = {
        "Cheque #": "Cheque Number",
        "DD #": "DD Number",
        "TXN": "Transaction ID",
        "UPI": "UPI ID",
        "Ref": "Transaction Reference",
        "Type": "Card Type",
        "Name": "Card Holder Name",
        "Bank": "Bank Name",
        "Date": "Date"
      };
      
      const label = keyMap[cleanKey] || cleanKey;
      details[label] = value;
    }
  });
  
  return details;
};

// Convert number to words (Indian format)
const numberToWords = (num: number): string => {
  const ones = ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen'];
  const tens = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];
  
  if (num === 0) return 'Zero';
  if (num < 20) return ones[num];
  if (num < 100) return tens[Math.floor(num / 10)] + (num % 10 !== 0 ? ' ' + ones[num % 10] : '');
  if (num < 1000) return ones[Math.floor(num / 100)] + ' Hundred' + (num % 100 !== 0 ? ' ' + numberToWords(num % 100) : '');
  if (num < 100000) return numberToWords(Math.floor(num / 1000)) + ' Thousand' + (num % 1000 !== 0 ? ' ' + numberToWords(num % 1000) : '');
  if (num < 10000000) return numberToWords(Math.floor(num / 100000)) + ' Lakh' + (num % 100000 !== 0 ? ' ' + numberToWords(num % 100000) : '');
  return numberToWords(Math.floor(num / 10000000)) + ' Crore' + (num % 10000000 !== 0 ? ' ' + numberToWords(num % 10000000) : '');
};

// --- Types ---
interface Transaction {
  id: string;
  date: string;
  description: string;
  amount: number;
  status: "Paid" | "Failed" | "Pending" | "Cancelled";
  method: string;
  rawMethod?: string; // Base method without details
  methodDetails?: string;
  remarks?: string;
  balanceBefore?: number;
  balanceAfter?: number;
  cancelReason?: string;
  canCancel?: boolean;
}

interface Fee {
  id: string;
  category: string;
  amount: number;
  paidAmount: number;
  balance: number;
  dueDate: string;
  status: "PENDING" | "PAID";
}

interface Student {
  id: string;
  name: string;
  parentName: string;
  email: string;
  phone: string;
  grade: string;
  rollNumber?: string;
  avatar: string;
  status: "Paid" | "Partial" | "Overdue" | "Pending";
  totalFee: number;
  paidAmount: number;
  balance: number;
  totalDiscounts?: number;
  lastPaymentDate: string;
  dueDate?: string;
  transactions: Transaction[];
  fees?: Fee[];
  allFees?: Fee[];
}

export default function PaymentsPage() {
  const router = useRouter();
  const [students, setStudents] = useState<Student[]>([]);
  const [isLoadingStudents, setIsLoadingStudents] = useState(true);
  
  // Collection States
  const [collectionSearchQuery, setCollectionSearchQuery] = useState("");
  const [collectionSelectedStudent, setCollectionSelectedStudent] = useState<Student | null>(null);
  const [paymentAmount, setPaymentAmount] = useState("");
  const [paymentDate, setPaymentDate] = useState(format(new Date(), "yyyy-MM-dd"));
  const [paymentRemarks, setPaymentRemarks] = useState("");
  const [isProcessingPayment, setIsProcessingPayment] = useState(false);
  const [collectionPaymentMode, setCollectionPaymentMode] = useState("Cash");
  
  // Cancel Payment States
  const [cancelDialogOpen, setCancelDialogOpen] = useState(false);
  const [cancellingPayment, setCancellingPayment] = useState<Transaction | null>(null);
  const [cancelReason, setCancelReason] = useState("");
  const [isCancelling, setIsCancelling] = useState(false);
  
  // View Payment States
  const [viewSheetOpen, setViewSheetOpen] = useState(false);
  const [viewingTransaction, setViewingTransaction] = useState<Transaction | null>(null);
  
  // Credit Adjustment States
  const [creditDialogOpen, setCreditDialogOpen] = useState(false);
  const [creditAmount, setCreditAmount] = useState("");
  const [creditReason, setCreditReason] = useState("");
  const [creditDate, setCreditDate] = useState(format(new Date(), "yyyy-MM-dd"));
  const [isProcessingCredit, setIsProcessingCredit] = useState(false);
  
  const [collectionPaymentDetails, setCollectionPaymentDetails] = useState<{
    chequeNumber?: string;
    chequeDate?: string;
    bankName?: string;
    ddNumber?: string;
    ddDate?: string;
    bankNameDD?: string;
    bankNameBank?: string;
    accountNumber?: string;
    transactionId?: string;
    upiId?: string;
    upiTransactionId?: string;
    transactionReference?: string;
    cardHolderName?: string;
    cardType?: string;
  }>({});

  // Fetch students from server
  useEffect(() => {
    const fetchStudents = async () => {
      try {
        setIsLoadingStudents(true);
        const activeStudents = await getAllActiveStudents();
        setStudents(activeStudents as Student[]);
      } catch (error) {
        console.error("Error fetching students:", error);
        toastError("Failed to load students");
      } finally {
        setIsLoadingStudents(false);
      }
    };

    fetchStudents();
  }, []);

  // Collection search results
  const collectionSearchResults = useMemo(() => {
    if (!collectionSearchQuery.trim()) return [];
    const query = collectionSearchQuery.toLowerCase().trim();
    return students.filter(s => 
      s.name.toLowerCase().includes(query) ||
      s.id.toLowerCase().includes(query) ||
      (s.rollNumber && s.rollNumber.toLowerCase().includes(query)) ||
      s.grade.toLowerCase().includes(query) ||
      s.email.toLowerCase().includes(query) ||
      s.phone.toLowerCase().includes(query)
    ).slice(0, 10);
  }, [collectionSearchQuery, students]);

  // Generate Receipt for Single Transaction
  const handleGenerateTransactionReceipt = async (student: Student, transaction: Transaction) => {
    if (!student || !transaction) {
      toastError("Unable to generate receipt");
      return;
    }

    const doc = new jsPDF();
    const pageWidth = doc.internal.pageSize.width;
    const margin = 15;
    
    const receiptNumber = transaction.id.toUpperCase();
    const receiptDate = formatDate(transaction.date);
    const amount = Math.abs(transaction.amount);
    const amountInWords = numberToWords(Math.floor(amount)) + ' Rupees Only';

    const drawReceiptPage = async (copyType: "School Copy" | "Parent Copy") => {
      let yPos = margin;

      // School Logo
      try {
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
        const canvas = document.createElement("canvas");
        const ctx = canvas.getContext("2d");
        canvas.width = logoImg.width;
        canvas.height = logoImg.height;
        ctx?.drawImage(logoImg, 0, 0);
        const logoDataUrl = canvas.toDataURL("image/png");
        doc.addImage(logoDataUrl, "PNG", margin, yPos, 20, 20);
        URL.revokeObjectURL(logoUrl);
      } catch {
        doc.setFillColor(34, 197, 94);
        doc.circle(margin + 10, yPos + 10, 10, "F");
        doc.setTextColor(255, 255, 255);
        doc.setFontSize(8);
        doc.setFont("helvetica", "bold");
        doc.text("IIS", margin + 10, yPos + 12, { align: "center" });
      }

      // School Header
      doc.setTextColor(34, 197, 94);
      doc.setFontSize(14);
      doc.setFont("helvetica", "bold");
      doc.text(SCHOOL_NAME.toUpperCase(), margin + 25, yPos + 8);
      doc.setFontSize(8);
      doc.setFont("helvetica", "normal");
      doc.setTextColor(100, 116, 139);
      doc.text(SCHOOL_ADDRESS, margin + 25, yPos + 13);

      // Copy Type
      doc.setTextColor(15, 23, 42);
      doc.setFontSize(10);
      doc.setFont("helvetica", "bold");
      doc.text(copyType, pageWidth - margin, yPos + 5, { align: "right" });

      yPos += 25;
      doc.setDrawColor(200, 200, 200);
      doc.line(margin, yPos, pageWidth - margin, yPos);
      yPos += 8;

      // Receipt Title
      doc.setFontSize(16);
      doc.setFont("helvetica", "bold");
      doc.setTextColor(15, 23, 42);
      doc.text("FEE RECEIPT", pageWidth / 2, yPos, { align: "center" });
      yPos += 12;

      // Receipt Details
      const leftColX = margin;
      const rightColX = pageWidth / 2 + 20;
      
      doc.setFontSize(9);
      doc.setFont("helvetica", "normal");
      doc.setTextColor(15, 23, 42);
      
      doc.text(`Receipt No: ${receiptNumber}`, leftColX, yPos);
      doc.text(`Roll No: ${student.rollNumber || "N/A"}`, leftColX, yPos + 6);
      doc.text(`Student Name: ${student.name.toUpperCase()}`, leftColX, yPos + 12);
      doc.text(`Parent Name: ${student.parentName}`, leftColX, yPos + 18);
      
      doc.text(`Receipt Date: ${receiptDate}`, rightColX, yPos);
      doc.text(`Class: ${student.grade}`, rightColX, yPos + 6);
      doc.text(`Academic Year: ${CURRENT_ACADEMIC_YEAR}`, rightColX, yPos + 12);
      doc.text(`Admission No: ${student.id}`, rightColX, yPos + 18);

      yPos += 28;

      // Fee Table
      const tableHead = ["Particulars", "Amount (Rs.)"];
      const tableBody = [
        [transaction.description || "Fee Payment", `Rs. ${amount.toLocaleString('en-IN')}`],
      ];

      autoTable(doc, {
        startY: yPos,
        head: [tableHead],
        body: tableBody,
        theme: "grid",
        tableWidth: pageWidth - (margin * 2),
        margin: { left: margin, right: margin },
        headStyles: {
          fillColor: [245, 245, 245],
          textColor: [15, 23, 42],
          fontStyle: "bold",
          fontSize: 9,
          halign: "left",
        },
        bodyStyles: {
          fontSize: 9,
          textColor: [15, 23, 42],
        },
        columnStyles: {
          0: { halign: "left", cellWidth: (pageWidth - margin * 2) * 0.7 },
          1: { halign: "right", cellWidth: (pageWidth - margin * 2) * 0.3 },
        },
        foot: [["Total Amount", `Rs. ${amount.toLocaleString('en-IN')}`]],
        footStyles: {
          fillColor: [240, 240, 240],
          textColor: [15, 23, 42],
          fontStyle: "bold",
          fontSize: 9,
        },
      });

      yPos = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 10;

      // Amount in Words
      doc.setFontSize(9);
      doc.setFont("helvetica", "italic");
      doc.setTextColor(15, 23, 42);
      doc.text(`Amount in Words: ${amountInWords}`, margin, yPos);
      yPos += 8;

      // Payment Details
      doc.setFont("helvetica", "normal");
      doc.text(`Payment Mode: ${transaction.rawMethod || transaction.method}`, margin, yPos);
      yPos += 6;
      
      if (transaction.methodDetails) {
        const details = parseMethodDetails(transaction.methodDetails);
        Object.entries(details).forEach(([key, value]) => {
          doc.text(`${key}: ${value}`, margin, yPos);
          yPos += 5;
        });
      }

      if (transaction.remarks && transaction.remarks !== transaction.description) {
        doc.text(`Remarks: ${transaction.remarks}`, margin, yPos);
        yPos += 6;
      }

      // Balance Information
      if (transaction.balanceBefore !== undefined && transaction.balanceAfter !== undefined) {
        yPos += 4;
        doc.setFont("helvetica", "bold");
        doc.text(`Balance Before: Rs. ${transaction.balanceBefore.toLocaleString('en-IN')}`, margin, yPos);
        doc.text(`Balance After: Rs. ${transaction.balanceAfter.toLocaleString('en-IN')}`, rightColX - 20, yPos);
        yPos += 6;
      }

      // Footer
      yPos += 10;
      doc.setDrawColor(200, 200, 200);
      doc.line(margin, yPos, pageWidth - margin, yPos);
      yPos += 8;

      doc.setFontSize(8);
      doc.setFont("helvetica", "normal");
      doc.setTextColor(100, 116, 139);
      doc.text("This is a computer-generated receipt. No signature required.", margin, yPos);
      
      doc.setFont("helvetica", "bold");
      doc.setTextColor(15, 23, 42);
      doc.text("Authorized Signatory", pageWidth - margin, yPos, { align: "right" });
    };

    await drawReceiptPage("School Copy");
    doc.addPage();
    await drawReceiptPage("Parent Copy");

    const fileName = `Receipt_${student.name.replace(/\s+/g, "_")}_${receiptNumber.replace(/[^a-zA-Z0-9]/g, "_")}.pdf`;
    doc.save(fileName);
    toastSuccess("Receipt downloaded successfully");
  };

  // Generate Receipt PDF
  const handleGenerateInvoicePDF = async (
    student: Student,
    selectedFees: Array<{
      feeId: string;
      feeCategory: string;
      dueDate: string;
      totalAmount: number;
      paidAmount: number;
      balance: number;
      paymentAmount: string;
      date: string;
      remarks: string;
      selected: boolean;
    }>
  ) => {
    if (selectedFees.length === 0) {
      toastError("Please select at least one fee to generate invoice");
      return;
    }

    const doc = new jsPDF();
    const pageWidth = doc.internal.pageSize.width;
    const pageHeight = doc.internal.pageSize.height;
    const margin = 15;
    
    const receiptNumber = `LAP/${new Date().getFullYear()}/${Date.now().toString().slice(-2)}`;
    const receiptDate = selectedFees[0]?.date || format(new Date(), "dd-MM-yyyy");
    const totalAmount = selectedFees.reduce((sum, fee) => sum + (parseFloat(fee.paymentAmount) || 0), 0);
    const amountInWords = numberToWords(Math.floor(totalAmount)) + ' Rupees Only';

    const drawReceiptPage = async (copyType: "School Copy" | "Parent Copy") => {
      let yPos = margin;

      // School Logo
      try {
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
        const canvas = document.createElement("canvas");
        const ctx = canvas.getContext("2d");
        canvas.width = logoImg.width;
        canvas.height = logoImg.height;
        ctx?.drawImage(logoImg, 0, 0);
        const logoDataUrl = canvas.toDataURL("image/png");
        doc.addImage(logoDataUrl, "PNG", margin, yPos, 20, 20);
        URL.revokeObjectURL(logoUrl);
      } catch {
        doc.setFillColor(34, 197, 94);
        doc.circle(margin + 10, yPos + 10, 10, "F");
        doc.setTextColor(255, 255, 255);
        doc.setFontSize(8);
        doc.setFont("helvetica", "bold");
        doc.text("IIS", margin + 10, yPos + 12, { align: "center" });
      }

      doc.setTextColor(34, 197, 94);
      doc.setFontSize(14);
      doc.setFont("helvetica", "bold");
      doc.text(SCHOOL_NAME.toUpperCase(), margin + 25, yPos + 8);
      doc.setFontSize(8);
      doc.setFont("helvetica", "normal");
      doc.setTextColor(100, 116, 139);
      doc.text(SCHOOL_ADDRESS, margin + 25, yPos + 13);

      doc.setTextColor(15, 23, 42);
      doc.setFontSize(10);
      doc.setFont("helvetica", "bold");
      doc.text(copyType, pageWidth - margin, yPos + 5, { align: "right" });

      yPos += 25;
      doc.setDrawColor(200, 200, 200);
      doc.line(margin, yPos, pageWidth - margin, yPos);
      yPos += 8;

      doc.setFontSize(16);
      doc.setFont("helvetica", "bold");
      doc.setTextColor(15, 23, 42);
      doc.text("FEE RECEIPT", pageWidth / 2, yPos, { align: "center" });
      yPos += 12;

      const leftColX = margin;
      const rightColX = pageWidth / 2 + 20;
      
      doc.setFontSize(9);
      doc.setFont("helvetica", "normal");
      doc.setTextColor(15, 23, 42);
      
      doc.text(`Receipt No: ${receiptNumber}`, leftColX, yPos);
      doc.text(`Roll No: ${student.rollNumber || "N/A"}`, leftColX, yPos + 6);
      doc.text(`Student Name: ${student.name.toUpperCase()}`, leftColX, yPos + 12);
      doc.text(`Parent Name: ${student.parentName}`, leftColX, yPos + 18);
      
      doc.text(`Receipt Date: ${receiptDate}`, rightColX, yPos);
      doc.text(`Class: ${student.grade}`, rightColX, yPos + 6);
      doc.text(`Academic Year: ${CURRENT_ACADEMIC_YEAR}`, rightColX, yPos + 12);
      doc.text(`Admission No: ${student.id}`, rightColX, yPos + 18);

      yPos += 26;

      const tableHead = ["Particulars", "Amount (Rs.)"];
      const tableBody = selectedFees.map(fee => [
        fee.feeCategory,
        `Rs. ${(parseFloat(fee.paymentAmount) || 0).toLocaleString('en-IN')}`,
      ]);
      
      tableBody.push([
        "Total Amount",
        `Rs. ${totalAmount.toLocaleString('en-IN')}`,
      ]);

      autoTable(doc, {
        startY: yPos,
        head: [tableHead],
        body: tableBody,
        theme: "plain",
        tableWidth: pageWidth - (margin * 2),
        margin: { left: margin, right: margin },
        headStyles: {
          fillColor: [255, 255, 255],
          textColor: [15, 23, 42],
          fontStyle: "bold",
          fontSize: 9,
          lineColor: [0, 0, 0],
          lineWidth: 0.5,
        },
        bodyStyles: {
          fontSize: 9,
          textColor: [15, 23, 42],
          lineColor: [0, 0, 0],
          lineWidth: 0.5,
        },
        columnStyles: {
          0: { halign: "left", cellWidth: (pageWidth - margin * 2) * 0.7 },
          1: { halign: "right", cellWidth: (pageWidth - margin * 2) * 0.3 },
        },
      });

      yPos = (doc as any).lastAutoTable.finalY + 10;

      doc.setFontSize(9);
      doc.setFont("helvetica", "normal");
      doc.setTextColor(15, 23, 42);
      doc.text(`Pay Mode: ${collectionPaymentMode}`, margin, yPos);
      yPos += 6;
      doc.text(`Amount: Rs. ${totalAmount}/- [${amountInWords}]`, margin, yPos);
      yPos += 6;
      doc.text(`Remarks: ${selectedFees[0]?.remarks || ""}`, margin, yPos);
      yPos += 6;
      doc.text(`Date: ${receiptDate}`, margin, yPos);

      yPos += 15;

      doc.setFontSize(8);
      doc.setTextColor(100, 116, 139);
      doc.text("This is Computer generated receipt, signature is not required", margin, yPos);
      
      doc.setFontSize(9);
      doc.setTextColor(15, 23, 42);
      doc.text("Cashier", pageWidth - margin, yPos, { align: "right" });
    };

    await drawReceiptPage("School Copy");
    doc.addPage();
    await drawReceiptPage("Parent Copy");

    const fileName = `Fee_Receipt_${student.name.replace(/\s+/g, "_")}_${receiptNumber.replace(/\//g, "_")}.pdf`;
    doc.save(fileName);
    toastSuccess("Receipt generated successfully");
  };

  return (
    <div className="min-h-screen bg-muted/5 dark:bg-background font-sans">
      <div className="p-6 md:p-8 max-w-[1600px] mx-auto space-y-6">
        {/* Header Section */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl md:text-3xl font-medium tracking-tight text-foreground">Payment History</h1>
            <p className="text-sm text-muted-foreground mt-1.5">
              View and manage all fee payment transactions
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Button 
              variant="outline" 
              size="sm"
              onClick={() => router.push('/admin/fees')}
            >
              <LayoutDashboard className="w-4 h-4 mr-2" /> Overview
            </Button>
            <Button 
              variant="outline" 
              size="sm"
              onClick={() => router.push('/admin/fees/structures')}
            >
              <Settings className="w-4 h-4 mr-2" /> Structures
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => router.push('/admin/fees/settings')}
            >
              <Ticket className="w-4 h-4 mr-2" /> Discounts
            </Button>
          </div>
          </div>
        {/* Search Section */}
        <div className="bg-background rounded-sm border border-zinc-200 dark:border-zinc-800 p-6">
          <div className="space-y-4">
            <div>
              <Label className="text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-2 block">
                Search Student
              </Label>
              <div className="relative">
                <Search className="absolute left-3 top-3 h-4 w-4 text-zinc-400" />
                <Input 
                  placeholder="Search by name, roll number, admission number, grade, email, or phone..." 
                  className="pl-10 bg-background border-zinc-200 dark:border-zinc-700 dark:text-white h-11" 
                  value={collectionSearchQuery}
                  onChange={(e) => setCollectionSearchQuery(e.target.value)}
                />
              </div>
            </div>
            
            {/* Search Results */}
            {collectionSearchQuery && collectionSearchResults.length > 0 && (
              <div className="border border-zinc-200 dark:border-zinc-700 rounded-lg bg-background max-h-64 overflow-y-auto">
                {collectionSearchResults.map((student) => (
                  <div
                    key={student.id}
                    onClick={() => {
                      setCollectionSelectedStudent(student);
                      setCollectionSearchQuery("");
                      setPaymentAmount("");
                      setPaymentDate(format(new Date(), "yyyy-MM-dd"));
                      setPaymentRemarks("");
                      setCollectionPaymentMode("Cash");
                      setCollectionPaymentDetails({});
                    }}
                    className="flex items-center gap-3 p-3 hover:bg-zinc-50 dark:hover:bg-zinc-700 cursor-pointer border-b border-zinc-100 dark:border-zinc-700 last:border-0"
                  >
                    <Avatar className="h-10 w-10">
                      <AvatarImage src={student.avatar} />
                      <AvatarFallback>{student.name[0]}</AvatarFallback>
                    </Avatar>
                    <div className="flex-1">
                      <p className="font-medium text-zinc-900 dark:text-white">{student.name}</p>
                      <p className="text-xs text-zinc-500 dark:text-zinc-400">
                        {student.grade} • Roll: {student.rollNumber || "N/A"} • Adm: {student.id}
                      </p>
                    </div>
                    <Badge variant="outline" className="text-xs">
                      Balance: {formatINR(student.balance)}
                    </Badge>
                  </div>
                ))}
              </div>
            )}
            {collectionSearchQuery && collectionSearchResults.length === 0 && (
              <div className="text-sm text-zinc-500 dark:text-zinc-400 text-center py-4">
                No students found
              </div>
            )}
          </div>
        </div>

        {/* Student Info & Pending Fees Table */}
        {collectionSelectedStudent ? (
          <div className="bg-background rounded-sm border border-zinc-200 dark:border-zinc-800 overflow-hidden">
            {/* Student Info Header */}
            <div className="p-6 border-b border-zinc-200 dark:border-zinc-800 bg-zinc-50/50/50">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                  <Avatar className="h-16 w-16">
                    <AvatarImage src={collectionSelectedStudent.avatar} />
                    <AvatarFallback className="text-lg">{collectionSelectedStudent.name[0]}</AvatarFallback>
                  </Avatar>
                  <div>
                    <h3 className="text-xl font-bold text-zinc-900 dark:text-zinc-100">{collectionSelectedStudent.name}</h3>
                    <p className="text-sm text-zinc-500 dark:text-zinc-400">
                      {collectionSelectedStudent.grade} • Roll: {collectionSelectedStudent.rollNumber || "N/A"} • Adm: {collectionSelectedStudent.id}
                    </p>
                    <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1">
                      Parent: {collectionSelectedStudent.parentName} • {collectionSelectedStudent.phone}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-4">
                  <div className="text-right">
                    <p className="text-xs text-zinc-500 dark:text-zinc-400">Total Balance</p>
                    <p className="text-2xl font-bold text-rose-600 dark:text-rose-400">{formatINR(collectionSelectedStudent.balance)}</p>
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      setCreditAmount("");
                      setCreditReason("");
                      setCreditDate(format(new Date(), "yyyy-MM-dd"));
                      setCreditDialogOpen(true);
                    }}
                  >
                    <PlusCircle className="w-4 h-4 mr-2" />
                    Add Credit
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      setCollectionSelectedStudent(null);
                      setPaymentAmount("");
                      setPaymentRemarks("");
                      setCollectionSearchQuery("");
                    }}
                  >
                    <X className="w-4 h-4 mr-2" />
                    Close
                  </Button>
                </div>
              </div>
            </div>

            {/* Payment History Section */}
            {collectionSelectedStudent.transactions && collectionSelectedStudent.transactions.length > 0 && (
              <div className="p-6 border-b border-zinc-200 dark:border-zinc-800">
                <h4 className="font-semibold text-zinc-800 dark:text-zinc-200 mb-4">Payment History</h4>
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead className="bg-zinc-100 dark:bg-zinc-800">
                      <tr>
                        <th className="px-4 py-2 text-left border border-zinc-200 dark:border-zinc-700 text-xs font-semibold">Date</th>
                        <th className="px-4 py-2 text-left border border-zinc-200 dark:border-zinc-700 text-xs font-semibold">Description</th>
                        <th className="px-4 py-2 text-right border border-zinc-200 dark:border-zinc-700 text-xs font-semibold">Amount</th>
                        <th className="px-4 py-2 text-left border border-zinc-200 dark:border-zinc-700 text-xs font-semibold">Method</th>
                        <th className="px-4 py-2 text-left border border-zinc-200 dark:border-zinc-700 text-xs font-semibold">Status</th>
                        <th className="px-4 py-2 text-center border border-zinc-200 dark:border-zinc-700 text-xs font-semibold">Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {collectionSelectedStudent.transactions
                        .filter(tx => tx.status === "Paid" || tx.status === "Cancelled")
                        .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
                        .map((transaction) => (
                        <tr key={transaction.id} className={`hover:bg-zinc-50 dark:hover:bg-zinc-800/50 ${transaction.status === "Cancelled" ? "opacity-60" : ""}`}>
                          <td className="px-4 py-2 border border-zinc-200 dark:border-zinc-700 text-zinc-600 dark:text-zinc-400">
                            {formatDate(transaction.date)}
                          </td>
                          <td className="px-4 py-2 border border-zinc-200 dark:border-zinc-700 font-medium text-zinc-900 dark:text-zinc-100">
                            {transaction.description}
                          </td>
                          <td className={`px-4 py-2 border border-zinc-200 dark:border-zinc-700 text-right font-mono ${
                            transaction.amount < 0 
                              ? "text-rose-600 dark:text-rose-400" 
                              : "text-emerald-600 dark:text-emerald-400"
                          }`}>
                            {transaction.amount < 0 ? `-${formatINR(Math.abs(transaction.amount))}` : formatINR(transaction.amount)}
                          </td>
                          <td className="px-4 py-2 border border-zinc-200 dark:border-zinc-700 text-zinc-600 dark:text-zinc-400">
                            {transaction.method}
                          </td>
                          <td className="px-4 py-2 border border-zinc-200 dark:border-zinc-700">
                            <Badge 
                              variant="outline" 
                              className={transaction.status === "Cancelled" 
                                ? "bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/20 dark:text-rose-400"
                                : "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/20 dark:text-emerald-400"
                              }
                            >
                              {transaction.status}
                            </Badge>
                          </td>
                          <td className="px-4 py-2 border border-zinc-200 dark:border-zinc-700 text-center">
                            <div className="flex items-center justify-center gap-2">
                              <Button
                                variant="ghost"
                                size="sm"
                                className="text-zinc-600 hover:text-zinc-900 hover:bg-zinc-100 dark:hover:bg-zinc-800 h-7 px-2"
                                onClick={() => {
                                  setViewingTransaction(transaction);
                                  setViewSheetOpen(true);
                                }}
                              >
                                <Eye className="w-3 h-3 mr-1" />
                                View
                              </Button>
                            {transaction.canCancel && transaction.status === "Paid" && (
                              <Button
                                variant="ghost"
                                size="sm"
                                className="text-rose-600 hover:text-rose-700 hover:bg-rose-50 dark:hover:bg-rose-950/20 h-7 px-2"
                                onClick={() => {
                                  setCancellingPayment(transaction);
                                  setCancelReason("");
                                  setCancelDialogOpen(true);
                                }}
                              >
                                <X className="w-3 h-3 mr-1" />
                                Cancel
                              </Button>
                            )}
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* Pending Fees Table */}
            <div className="p-6">
              {collectionSelectedStudent.fees && collectionSelectedStudent.fees.length > 0 ? (
                <div className="space-y-4">
                  {/* Fee Breakdown (Informational) */}
                  {collectionSelectedStudent.allFees && collectionSelectedStudent.allFees.length > 0 && (
                    <div className="mb-6 pb-6 border-b border-zinc-200 dark:border-zinc-800">
                      <h4 className="font-semibold text-zinc-800 dark:text-zinc-200 mb-3">Fee Breakdown</h4>
                      <div className="overflow-x-auto">
                        <table className="w-full text-sm border-collapse">
                          <thead className="bg-zinc-100 dark:bg-zinc-800">
                            <tr>
                              <th className="px-4 py-2 text-left border border-zinc-200 dark:border-zinc-700 text-xs font-semibold">Fee Category</th>
                              <th className="px-4 py-2 text-right border border-zinc-200 dark:border-zinc-700 text-xs font-semibold">Amount</th>
                            </tr>
                          </thead>
                          <tbody>
                            {collectionSelectedStudent.allFees.map((fee) => (
                              <tr key={fee.id} className="hover:bg-zinc-50 dark:hover:bg-zinc-800/50">
                                <td className="px-4 py-2 border border-zinc-200 dark:border-zinc-700 text-zinc-900 dark:text-zinc-100">
                                  {fee.category}
                                </td>
                                <td className="px-4 py-2 border border-zinc-200 dark:border-zinc-700 text-right font-mono text-zinc-900 dark:text-zinc-100">
                                  {formatINR(fee.amount)}
                                </td>
                              </tr>
                            ))}
                            <tr className="bg-zinc-50 dark:bg-zinc-800 font-semibold">
                              <td className="px-4 py-2 border border-zinc-200 dark:border-zinc-700 text-zinc-900 dark:text-zinc-100">
                                Total Fees
                              </td>
                              <td className="px-4 py-2 border border-zinc-200 dark:border-zinc-700 text-right font-mono text-zinc-900 dark:text-zinc-100">
                                {formatINR(collectionSelectedStudent.totalFee)}
                              </td>
                            </tr>
                          </tbody>
                        </table>
                      </div>
                    </div>
                  )}

                  {/* Payment Form */}
                  <div className="pt-6 border-t border-zinc-200 dark:border-zinc-800">
                    <h4 className="font-semibold text-zinc-800 dark:text-zinc-200 mb-4">Record Payment</h4>
                    
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                      <div>
                        <Label className="text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-2 block">
                          Payment Amount *
                        </Label>
                        <div className="relative">
                          <span className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500">₹</span>
                          <Input
                            type="number"
                            value={paymentAmount}
                            onChange={(e) => {
                              const amount = parseFloat(e.target.value) || 0;
                              if (amount > collectionSelectedStudent.balance) {
                                setPaymentAmount(collectionSelectedStudent.balance.toString());
                              } else {
                                setPaymentAmount(e.target.value);
                              }
                            }}
                            placeholder="Enter amount"
                            className="pl-8"
                            max={collectionSelectedStudent.balance}
                          />
                        </div>
                        <p className="text-xs text-zinc-500 mt-1">
                          Max: {formatINR(collectionSelectedStudent.balance)}
                        </p>
                      </div>
                      
                      <div>
                        <Label className="text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-2 block">
                          Payment Date
                        </Label>
                        <Input
                          type="date"
                          value={paymentDate}
                          onChange={(e) => setPaymentDate(e.target.value)}
                        />
                      </div>
                    </div>

                    <div className="mb-4">
                      <Label className="text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-2 block">
                        Payment Method *
                      </Label>
                      <Select
                        value={collectionPaymentMode}
                        onValueChange={(value) => {
                          setCollectionPaymentMode(value);
                          setCollectionPaymentDetails({});
                        }}
                      >
                        <SelectTrigger className="w-full">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="Cash">Cash</SelectItem>
                          <SelectItem value="Cheque">Cheque</SelectItem>
                          <SelectItem value="DD">DD</SelectItem>
                          <SelectItem value="Bank Transfer">Bank Transfer</SelectItem>
                          <SelectItem value="UPI">UPI</SelectItem>
                          <SelectItem value="Credit Card">Credit Card</SelectItem>
                          <SelectItem value="Debit Card">Debit Card</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    {/* Payment Details based on method */}
                    {collectionPaymentMode === "Cheque" && (
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-3 mb-4 p-4 bg-background rounded-sm border border-zinc-200 dark:border-zinc-700">
                        <div>
                          <Label className="text-xs text-zinc-600 dark:text-zinc-400 mb-1 block">Cheque Number</Label>
                          <Input
                            value={collectionPaymentDetails.chequeNumber || ""}
                            onChange={(e) => setCollectionPaymentDetails(prev => ({ ...prev, chequeNumber: e.target.value }))}
                            placeholder="Enter cheque number"
                            className="h-9 text-sm"
                          />
                        </div>
                        <div>
                          <Label className="text-xs text-zinc-600 dark:text-zinc-400 mb-1 block">Cheque Date</Label>
                          <Input
                            type="date"
                            value={collectionPaymentDetails.chequeDate || ""}
                            onChange={(e) => setCollectionPaymentDetails(prev => ({ ...prev, chequeDate: e.target.value }))}
                            className="h-9 text-sm"
                          />
                        </div>
                        <div>
                          <Label className="text-xs text-zinc-600 dark:text-zinc-400 mb-1 block">Bank Name</Label>
                          <Input
                            value={collectionPaymentDetails.bankName || ""}
                            onChange={(e) => setCollectionPaymentDetails(prev => ({ ...prev, bankName: e.target.value }))}
                            placeholder="Enter bank name"
                            className="h-9 text-sm"
                          />
                        </div>
                      </div>
                    )}

                    {collectionPaymentMode === "DD" && (
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-3 mb-4 p-4 bg-background rounded-sm border border-zinc-200 dark:border-zinc-700">
                        <div>
                          <Label className="text-xs text-zinc-600 dark:text-zinc-400 mb-1 block">DD Number</Label>
                          <Input
                            value={collectionPaymentDetails.ddNumber || ""}
                            onChange={(e) => setCollectionPaymentDetails(prev => ({ ...prev, ddNumber: e.target.value }))}
                            placeholder="Enter DD number"
                            className="h-9 text-sm"
                          />
                        </div>
                        <div>
                          <Label className="text-xs text-zinc-600 dark:text-zinc-400 mb-1 block">DD Date</Label>
                          <Input
                            type="date"
                            value={collectionPaymentDetails.ddDate || ""}
                            onChange={(e) => setCollectionPaymentDetails(prev => ({ ...prev, ddDate: e.target.value }))}
                            className="h-9 text-sm"
                          />
                        </div>
                        <div>
                          <Label className="text-xs text-zinc-600 dark:text-zinc-400 mb-1 block">Bank Name</Label>
                          <Input
                            value={collectionPaymentDetails.bankNameDD || ""}
                            onChange={(e) => setCollectionPaymentDetails(prev => ({ ...prev, bankNameDD: e.target.value }))}
                            placeholder="Enter bank name"
                            className="h-9 text-sm"
                          />
                        </div>
                      </div>
                    )}

                    {collectionPaymentMode === "Bank Transfer" && (
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mb-4 p-4 bg-background rounded-sm border border-zinc-200 dark:border-zinc-700">
                        <div>
                          <Label className="text-xs text-zinc-600 dark:text-zinc-400 mb-1 block">Transaction ID</Label>
                          <Input
                            value={collectionPaymentDetails.transactionId || ""}
                            onChange={(e) => setCollectionPaymentDetails(prev => ({ ...prev, transactionId: e.target.value }))}
                            placeholder="Enter transaction ID"
                            className="h-9 text-sm"
                          />
                        </div>
                        <div>
                          <Label className="text-xs text-zinc-600 dark:text-zinc-400 mb-1 block">Bank Name</Label>
                          <Input
                            value={collectionPaymentDetails.bankNameBank || ""}
                            onChange={(e) => setCollectionPaymentDetails(prev => ({ ...prev, bankNameBank: e.target.value }))}
                            placeholder="Enter bank name"
                            className="h-9 text-sm"
                          />
                        </div>
                      </div>
                    )}

                    {collectionPaymentMode === "UPI" && (
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mb-4 p-4 bg-background rounded-sm border border-zinc-200 dark:border-zinc-700">
                        <div>
                          <Label className="text-xs text-zinc-600 dark:text-zinc-400 mb-1 block">UPI Transaction ID</Label>
                          <Input
                            value={collectionPaymentDetails.upiTransactionId || ""}
                            onChange={(e) => setCollectionPaymentDetails(prev => ({ ...prev, upiTransactionId: e.target.value }))}
                            placeholder="Enter UPI transaction ID"
                            className="h-9 text-sm"
                          />
                        </div>
                        <div>
                          <Label className="text-xs text-zinc-600 dark:text-zinc-400 mb-1 block">UPI ID (Optional)</Label>
                          <Input
                            value={collectionPaymentDetails.upiId || ""}
                            onChange={(e) => setCollectionPaymentDetails(prev => ({ ...prev, upiId: e.target.value }))}
                            placeholder="Enter UPI ID"
                            className="h-9 text-sm"
                          />
                        </div>
                      </div>
                    )}

                    {(collectionPaymentMode === "Credit Card" || collectionPaymentMode === "Debit Card") && (
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mb-4 p-4 bg-background rounded-sm border border-zinc-200 dark:border-zinc-700">
                        <div>
                          <Label className="text-xs text-zinc-600 dark:text-zinc-400 mb-1 block">Transaction Reference Number</Label>
                          <Input
                            value={collectionPaymentDetails.transactionReference || ""}
                            onChange={(e) => setCollectionPaymentDetails(prev => ({ ...prev, transactionReference: e.target.value }))}
                            placeholder="Enter transaction reference number"
                            className="h-9 text-sm"
                          />
                        </div>
                        <div>
                          <Label className="text-xs text-zinc-600 dark:text-zinc-400 mb-1 block">Card Holder Name</Label>
                          <Input
                            value={collectionPaymentDetails.cardHolderName || ""}
                            onChange={(e) => setCollectionPaymentDetails(prev => ({ ...prev, cardHolderName: e.target.value }))}
                            placeholder="Enter card holder name"
                            className="h-9 text-sm"
                          />
                        </div>
                      </div>
                    )}

                    <div className="mb-4">
                      <Label className="text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-2 block">
                        Remarks (Optional)
                      </Label>
                      <Input
                        value={paymentRemarks}
                        onChange={(e) => setPaymentRemarks(e.target.value)}
                        placeholder="Enter any remarks..."
                      />
                    </div>

                    {/* Action Buttons */}
                    <div className="flex gap-2 pt-2">
                      <Button
                        size="sm"
                        className="bg-indigo-600 hover:bg-indigo-700 text-white flex-1"
                        onClick={async () => {
                          const amount = parseFloat(paymentAmount);
                          if (!amount || amount <= 0) {
                            toastError("Please enter a valid payment amount");
                            return;
                          }
                          if (amount > collectionSelectedStudent.balance) {
                            toastError("Payment amount cannot exceed balance");
                            return;
                          }

                          try {
                            setIsProcessingPayment(true);
                            await processPayment({
                              studentId: collectionSelectedStudent.id,
                              amount,
                              method: collectionPaymentMode,
                              date: paymentDate,
                              remarks: paymentRemarks || undefined,
                              paymentDetails: collectionPaymentDetails,
                            });

                            toastSuccess(`Payment of ${formatINR(amount)} recorded successfully`);

                            // Refresh student data
                            const updatedStudents = await getAllActiveStudents();
                            setStudents(updatedStudents as Student[]);
                            
                            // Update selected student with new data
                            const updatedStudent = updatedStudents.find(s => s.id === collectionSelectedStudent.id);
                            if (updatedStudent) {
                              setCollectionSelectedStudent(updatedStudent as Student);
                            }

                            // Reset form
                            setPaymentAmount("");
                            setPaymentRemarks("");
                            setCollectionPaymentDetails({});
                          } catch (error) {
                            console.error("Payment error:", error);
                            toastError(error instanceof Error ? error.message : "Failed to process payment");
                          } finally {
                            setIsProcessingPayment(false);
                          }
                        }}
                        disabled={isProcessingPayment || !paymentAmount || parseFloat(paymentAmount) <= 0}
                      >
                        {isProcessingPayment ? (
                          <>
                            <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                            Processing...
                          </>
                        ) : (
                          <>
                            <CreditCard className="w-4 h-4 mr-2" />
                            Record Payment
                          </>
                        )}
                      </Button>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="text-center py-12">
                  <CheckCircle2 className="w-12 h-12 text-emerald-500 mx-auto mb-4" />
                  <h4 className="font-semibold text-zinc-800 dark:text-zinc-200 mb-2">All Fees Paid!</h4>
                  <p className="text-zinc-600 dark:text-zinc-400">This student has no outstanding balance</p>
                </div>
              )}
            </div>
          </div>
        ) : (
          <div className="bg-background rounded-sm border border-zinc-200 dark:border-zinc-800 p-12 text-center">
            <FileSpreadsheet className="w-16 h-16 text-zinc-400 mx-auto mb-4" />
            <p className="text-zinc-600 dark:text-zinc-400">Search and select a student to view pending fees and process payments</p>
          </div>
        )}
      </div>

      {/* Cancel Payment Dialog */}
      <Dialog open={cancelDialogOpen} onOpenChange={setCancelDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Cancel Payment</DialogTitle>
            <DialogDescription>
              This will reverse the payment and restore the balance. This action cannot be undone.
            </DialogDescription>
          </DialogHeader>
          
          {cancellingPayment && (
            <div className="space-y-4">
              <div className="p-4 bg-zinc-50 dark:bg-zinc-800 rounded-sm">
                <div className="grid grid-cols-2 gap-2 text-sm">
                  <div className="text-zinc-500">Amount:</div>
                  <div className="font-semibold text-rose-600">{formatINR(cancellingPayment.amount)}</div>
                  <div className="text-zinc-500">Date:</div>
                  <div>{formatDate(cancellingPayment.date)}</div>
                  <div className="text-zinc-500">Method:</div>
                  <div>{cancellingPayment.method}</div>
                </div>
              </div>
              
              <div>
                <Label htmlFor="cancel-reason" className="text-sm font-medium">
                  Reason for cancellation *
                </Label>
                <Textarea
                  id="cancel-reason"
                  value={cancelReason}
                  onChange={(e) => setCancelReason(e.target.value)}
                  placeholder="e.g., Incorrect amount entered, duplicate entry, etc."
                  className="mt-2"
                  rows={3}
                />
              </div>
            </div>
          )}

          <DialogFooter className="gap-2">
            <Button
              variant="outline"
              onClick={() => {
                setCancelDialogOpen(false);
                setCancellingPayment(null);
                setCancelReason("");
              }}
              disabled={isCancelling}
            >
              Keep Payment
            </Button>
            <Button
              variant="destructive"
              onClick={async () => {
                if (!cancellingPayment || !cancelReason.trim()) {
                  toastError("Please provide a reason for cancellation");
                  return;
                }

                try {
                  setIsCancelling(true);
                  await cancelPayment({
                    paymentTransactionId: cancellingPayment.id,
                    reason: cancelReason,
                  });

                  toastSuccess(`Payment of ${formatINR(cancellingPayment.amount)} has been cancelled`);

                  // Refresh student data
                  const updatedStudents = await getAllActiveStudents();
                  setStudents(updatedStudents as Student[]);
                  
                  // Update selected student with new data
                  if (collectionSelectedStudent) {
                    const updatedStudent = updatedStudents.find(s => s.id === collectionSelectedStudent.id);
                    if (updatedStudent) {
                      setCollectionSelectedStudent(updatedStudent as Student);
                    }
                  }

                  setCancelDialogOpen(false);
                  setCancellingPayment(null);
                  setCancelReason("");
                } catch (error) {
                  console.error("Cancel payment error:", error);
                  toastError(error instanceof Error ? error.message : "Failed to cancel payment");
                } finally {
                  setIsCancelling(false);
                }
              }}
              disabled={isCancelling || !cancelReason.trim()}
            >
              {isCancelling ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Cancelling...
                </>
              ) : (
                "Cancel Payment"
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Credit Adjustment Dialog */}
      <Dialog open={creditDialogOpen} onOpenChange={setCreditDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Add Credit</DialogTitle>
            <DialogDescription>
              Apply a credit to reduce the student&apos;s outstanding balance.
            </DialogDescription>
          </DialogHeader>
          
          {collectionSelectedStudent && (
            <div className="space-y-4">
              <div className="p-4 bg-zinc-50 dark:bg-zinc-800 rounded-sm">
                <div className="grid grid-cols-2 gap-2 text-sm">
                  <div className="text-zinc-500">Student:</div>
                  <div className="font-semibold">{collectionSelectedStudent.name}</div>
                  <div className="text-zinc-500">Current Balance:</div>
                  <div className="font-semibold text-rose-600">{formatINR(collectionSelectedStudent.balance)}</div>
                </div>
              </div>
              
              {/* Amount */}
              <div>
                <Label htmlFor="credit-amount" className="text-sm font-medium mb-2 block">
                  Credit Amount *
                </Label>
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500">₹</span>
                  <Input
                    id="credit-amount"
                    type="number"
                    value={creditAmount}
                    onChange={(e) => setCreditAmount(e.target.value)}
                    placeholder="Enter amount"
                    className="pl-8"
                    min="0"
                  />
                </div>
                {creditAmount && parseFloat(creditAmount) > 0 && (
                  <p className="text-xs text-zinc-500 mt-1">
                    New balance will be: {formatINR(collectionSelectedStudent.balance - parseFloat(creditAmount))}
                  </p>
                )}
              </div>
              
              {/* Date */}
              <div>
                <Label htmlFor="credit-date" className="text-sm font-medium mb-2 block">
                  Date
                </Label>
                <Input
                  id="credit-date"
                  type="date"
                  value={creditDate}
                  onChange={(e) => setCreditDate(e.target.value)}
                />
              </div>
              
              {/* Reason */}
              <div>
                <Label htmlFor="credit-reason" className="text-sm font-medium mb-2 block">
                  Reason *
                </Label>
                <Textarea
                  id="credit-reason"
                  value={creditReason}
                  onChange={(e) => setCreditReason(e.target.value)}
                  placeholder="e.g., Transport route change credit, Refund for overpayment, Scholarship adjustment, etc."
                  rows={3}
                />
              </div>
            </div>
          )}

          <DialogFooter className="gap-2">
            <Button
              variant="outline"
              onClick={() => {
                setCreditDialogOpen(false);
                setCreditAmount("");
                setCreditReason("");
              }}
              disabled={isProcessingCredit}
            >
              Cancel
            </Button>
            <Button
              className="bg-emerald-600 hover:bg-emerald-700 text-white"
              onClick={async () => {
                if (!collectionSelectedStudent) return;
                
                const amount = parseFloat(creditAmount);
                if (!amount || amount <= 0) {
                  toastError("Please enter a valid amount");
                  return;
                }
                if (!creditReason.trim()) {
                  toastError("Please provide a reason for the credit");
                  return;
                }

                try {
                  setIsProcessingCredit(true);
                  await createAdjustment({
                    studentId: collectionSelectedStudent.id,
                    amount,
                    reason: creditReason,
                    date: creditDate,
                  });

                  toastSuccess(`Credit of ${formatINR(amount)} applied successfully`);

                  // Refresh student data
                  const updatedStudents = await getAllActiveStudents();
                  setStudents(updatedStudents as Student[]);
                  
                  // Update selected student with new data
                  const updatedStudent = updatedStudents.find(s => s.id === collectionSelectedStudent.id);
                  if (updatedStudent) {
                    setCollectionSelectedStudent(updatedStudent as Student);
                  }

                  setCreditDialogOpen(false);
                  setCreditAmount("");
                  setCreditReason("");
                } catch (error) {
                  console.error("Credit adjustment error:", error);
                  toastError(error instanceof Error ? error.message : "Failed to apply credit");
                } finally {
                  setIsProcessingCredit(false);
                }
              }}
              disabled={isProcessingCredit || !creditAmount || parseFloat(creditAmount) <= 0 || !creditReason.trim()}
            >
              {isProcessingCredit ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Processing...
                </>
              ) : (
                "Apply Credit"
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* View Payment Details Sheet */}
      <Sheet open={viewSheetOpen} onOpenChange={setViewSheetOpen}>
        <SheetContent className="w-full sm:max-w-lg overflow-y-auto p-0">
          <div>
            <SheetHeader>
              <SheetTitle>Payment Details</SheetTitle>
              <SheetDescription>
                View detailed information about this payment transaction
              </SheetDescription>
            </SheetHeader>
          </div>
          
          {viewingTransaction && collectionSelectedStudent && (
            <div className="px-6 pb-6 space-y-6">
              {/* Amount Card */}
              <div className={`p-4 rounded-sm border ${
                viewingTransaction.status === "Cancelled"
                  ? "bg-rose-50 border-rose-200 dark:bg-rose-950/20 dark:border-rose-900"
                  : "bg-emerald-50 border-emerald-200 dark:bg-emerald-950/20 dark:border-emerald-900"
              }`}>
                <div className="text-center">
                  <p className="text-xs font-medium text-zinc-500 dark:text-zinc-400 uppercase mb-1">
                    {viewingTransaction.status === "Cancelled" ? "Cancelled Amount" : "Amount Paid"}
                  </p>
                  <p className={`text-2xl font-bold ${
                    viewingTransaction.status === "Cancelled"
                      ? "text-rose-600 dark:text-rose-400"
                      : "text-emerald-600 dark:text-emerald-400"
                  }`}>
                    {viewingTransaction.amount < 0 
                      ? `-${formatINR(Math.abs(viewingTransaction.amount))}` 
                      : formatINR(viewingTransaction.amount)}
                  </p>
                  <div className="mt-2">
                    <Badge 
                      variant="outline" 
                      className={viewingTransaction.status === "Cancelled" 
                        ? "bg-rose-100 text-rose-700 border-rose-300 dark:bg-rose-950/40 dark:text-rose-400"
                        : "bg-emerald-100 text-emerald-700 border-emerald-300 dark:bg-emerald-950/40 dark:text-emerald-400"
                      }
                    >
                      {viewingTransaction.status}
                    </Badge>
                  </div>
                </div>
              </div>

              <Separator />

              {/* Transaction Information */}
              <div className="space-y-4">
                <h4 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">Transaction Information</h4>
                
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label className="text-xs font-medium text-zinc-500 dark:text-zinc-400 uppercase">Transaction ID</Label>
                    <p className="text-sm font-mono text-zinc-900 dark:text-zinc-100 mt-1 break-all">{viewingTransaction.id}</p>
                  </div>
                  
                  <div>
                    <Label className="text-xs font-medium text-zinc-500 dark:text-zinc-400 uppercase">Date</Label>
                    <p className="text-sm text-zinc-900 dark:text-zinc-100 mt-1">{formatDate(viewingTransaction.date)}</p>
                  </div>
                </div>
                
                <div>
                  <Label className="text-xs font-medium text-zinc-500 dark:text-zinc-400 uppercase">Description</Label>
                  <p className="text-sm text-zinc-900 dark:text-zinc-100 mt-1">{viewingTransaction.description}</p>
                </div>
                
                <div>
                  <Label className="text-xs font-medium text-zinc-500 dark:text-zinc-400 uppercase">Payment Method</Label>
                  <p className="text-sm text-zinc-900 dark:text-zinc-100 mt-1">{viewingTransaction.rawMethod || viewingTransaction.method}</p>
                </div>

                {viewingTransaction.remarks && viewingTransaction.remarks !== viewingTransaction.description && (
                  <div>
                    <Label className="text-xs font-medium text-zinc-500 dark:text-zinc-400 uppercase">Remarks</Label>
                    <p className="text-sm text-zinc-900 dark:text-zinc-100 mt-1">{viewingTransaction.remarks}</p>
                  </div>
                )}
              </div>

              {/* Balance Information */}
              {(viewingTransaction.balanceBefore !== undefined || viewingTransaction.balanceAfter !== undefined) && (
                <>
                  <Separator />
                  <div className="space-y-4">
                    <h4 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">Balance Information</h4>
                    <div className="grid grid-cols-2 gap-4">
                      {viewingTransaction.balanceBefore !== undefined && (
                        <div className="p-3 bg-zinc-50 dark:bg-zinc-800/50 rounded-sm">
                          <Label className="text-xs font-medium text-zinc-500 dark:text-zinc-400 uppercase">Balance Before</Label>
                          <p className="text-sm font-semibold text-zinc-900 dark:text-zinc-100 mt-1">
                            {formatINR(viewingTransaction.balanceBefore)}
                          </p>
                        </div>
                      )}
                      {viewingTransaction.balanceAfter !== undefined && (
                        <div className="p-3 bg-zinc-50 dark:bg-zinc-800/50 rounded-sm">
                          <Label className="text-xs font-medium text-zinc-500 dark:text-zinc-400 uppercase">Balance After</Label>
                          <p className="text-sm font-semibold text-zinc-900 dark:text-zinc-100 mt-1">
                            {formatINR(viewingTransaction.balanceAfter)}
                          </p>
                        </div>
                      )}
                    </div>
                  </div>
                </>
              )}

              {/* Payment Details */}
              {viewingTransaction.methodDetails && (
                <>
                  <Separator />
                  <div className="space-y-4">
                    <h4 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">Payment Details</h4>
                    <div className="bg-zinc-50 dark:bg-zinc-800/50 rounded-sm p-4 space-y-3">
                      {Object.entries(parseMethodDetails(viewingTransaction.methodDetails)).map(([key, value]) => (
                        <div key={key} className="flex justify-between items-start">
                          <span className="text-sm font-medium text-zinc-600 dark:text-zinc-400">{key}</span>
                          <span className="text-sm text-zinc-900 dark:text-zinc-100 text-right ml-4">{value}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </>
              )}

              {/* Cancellation Details */}
              {viewingTransaction.status === "Cancelled" && viewingTransaction.cancelReason && (
                <>
                  <Separator />
                  <div className="space-y-4">
                    <h4 className="text-sm font-semibold text-rose-600 dark:text-rose-400">Cancellation Details</h4>
                    <div className="p-4 bg-rose-50 dark:bg-rose-950/20 rounded-sm border border-rose-200 dark:border-rose-900">
                      <Label className="text-xs font-medium text-rose-600 dark:text-rose-400 uppercase">Reason</Label>
                      <p className="text-sm text-rose-700 dark:text-rose-300 mt-1">{viewingTransaction.cancelReason}</p>
                    </div>
                  </div>
                </>
              )}

              {/* Actions */}
              <Separator />
              <div className="flex gap-3">
                {viewingTransaction.status === "Paid" && (
                  <Button
                    className="flex-1 bg-indigo-600 hover:bg-indigo-700 text-white"
                    onClick={() => handleGenerateTransactionReceipt(collectionSelectedStudent, viewingTransaction)}
                  >
                    <Download className="w-4 h-4 mr-2" />
                    Download Receipt
                  </Button>
                )}
                {viewingTransaction.canCancel && viewingTransaction.status === "Paid" && (
                  <Button
                    variant="outline"
                    className="text-rose-600 border-rose-200 hover:bg-rose-50 dark:border-rose-900 dark:hover:bg-rose-950/20"
                    onClick={() => {
                      setViewSheetOpen(false);
                      setCancellingPayment(viewingTransaction);
                      setCancelReason("");
                      setCancelDialogOpen(true);
                    }}
                  >
                    <X className="w-4 h-4 mr-2" />
                    Cancel
                  </Button>
                )}
              </div>
            </div>
          )}
        </SheetContent>
      </Sheet>
    </div>
  );
}

