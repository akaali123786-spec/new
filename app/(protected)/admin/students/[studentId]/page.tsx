"use client";

import { useParams, useRouter } from "next/navigation";
import React, { useEffect, useState } from "react";
import { 
  ArrowLeft, Phone, Mail, Calendar, MapPin, 
  Bus, School, User, Share2, MoreHorizontal, 
  Printer, ShieldAlert, GraduationCap, Home,
  Layers, CreditCard, Droplets, FileText, BookOpen,
  Award, DollarSign, AlertCircle, Lock, Download,
  Eye, TrendingUp, BarChart3, Receipt, Ticket,
  MoreVertical,
  CheckCircle2,
  XCircle,
  Clock,
  Copy,
  Check,
  Upload,
  Trash2
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetFooter, SheetClose } from "@/components/ui/sheet";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Send, Ban, Power, Users } from "lucide-react";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { getStudentDetails } from "@/features/admin/students/queries/get-student-details";
import { getStudentFinanceHistory } from "@/features/admin/students/queries/get-student-finance-history";
import { getStudentTickets } from "@/features/admin/students/queries/get-student-tickets";
import { getStudentAssignmentGrades } from "@/features/admin/students/queries/get-student-assignment-grades";
import { updateStudent } from "@/features/admin/students/mutations/update-student";
import { updateStudentAccess } from "@/features/admin/students/mutations/update-student-access";
import { uploadAdmissionFile } from "@/features/admin/students/actions/upload-admission-file";
import { deleteAdmissionFile } from "@/features/admin/students/actions/delete-admission-file";

// DocumentType enum values - matching Prisma schema
const DocumentType = {
  BIRTH_CERTIFICATE: "BIRTH_CERTIFICATE",
  AADHAR_CHILD: "AADHAR_CHILD",
  AADHAR_FATHER: "AADHAR_FATHER",
  AADHAR_MOTHER: "AADHAR_MOTHER",
  ADDRESS_PROOF: "ADDRESS_PROOF",
  IMMUNIZATION_REPORT: "IMMUNIZATION_REPORT",
  TRANSFER_CERTIFICATE: "TRANSFER_CERTIFICATE",
  PREVIOUS_REPORT_CARD: "PREVIOUS_REPORT_CARD",
  OTHER: "OTHER",
} as const;
import { updateTicket } from "@/features/tickets/mutations/update-ticket";
import { createComment } from "@/features/tickets/mutations/create-comment";
import { getStaffForAssignment } from "@/features/tickets/queries/get-staff-for-assignment";
import { TicketStatus } from "@prisma/client";
import { toastSuccess, toastError } from "@/lib/toast-helpers";
import { Loader2 } from "lucide-react";
import { TransferCertificateGenerator } from "@/components/certificates/transfer-certificate";
import { BonafideCertificateGenerator } from "@/components/certificates/bonafide-certificate";
import { CharacterCertificate } from "@/components/certificates/character-certificate";
import { FeeCertificate } from "@/components/certificates/fee-certificate";
import { IDCardGenerator } from "@/components/certificates/id-card-generator";
import { MigrationCertificate } from "@/components/certificates/migration-certificate";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

// PDF Generation Imports
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";

// Mock type for development if import fails - replace with your actual import
type StudentDetails = Awaited<ReturnType<typeof getStudentDetails>>;

// Helper functions to convert between enum values and display values
const enumToDisplayBloodGroup = (enumValue: string | null | undefined): string => {
  if (!enumValue) return "";
  
  // If already in display format (A+, A-, etc.), return as-is
  const displayFormats = ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"];
  if (displayFormats.includes(enumValue)) {
    return enumValue;
  }
  
  // Convert from enum format to display format
  const enumMap: Record<string, string> = {
    "A_PLUS": "A+",
    "A_MINUS": "A-",
    "B_PLUS": "B+",
    "B_MINUS": "B-",
    "AB_PLUS": "AB+",
    "AB_MINUS": "AB-",
    "O_PLUS": "O+",
    "O_MINUS": "O-",
  };
  return enumMap[enumValue] || enumValue;
};

const enumToDisplayCategory = (enumValue: string | null | undefined): string => {
  if (!enumValue) return "";
  const enumMap: Record<string, string> = {
    "None": "None",
    "OBC": "OBC",
    "OBC_II": "OBC-II",
    "OC": "OC",
    "SC_MALA": "SC-MALA",
    "ST": "ST",
    "BC": "BC",
    "BC_IB": "BC (IB)",
  };
  return enumMap[enumValue] || enumValue;
};

const enumToDisplayOccupation = (enumValue: string | null | undefined): string => {
  if (!enumValue) return "";
  const enumMap: Record<string, string> = {
    "Business": "Business",
    "Homemaker": "Homemaker",
    "Service": "Service",
    "Teaching": "Teaching",
    "Retired": "Retired",
    "Self_employed": "Self-employed",
    "Other": "Other",
  };
  return enumMap[enumValue] || enumValue;
};

export default function StudentDetailPage() {
  const params = useParams();
  const router = useRouter();
  const studentId = params.studentId as string;

  const [student, setStudent] = useState<StudentDetails | null>(null);
  const [loading, setLoading] = useState(true);
  const [financeData, setFinanceData] = useState<any>(null);
  const [tickets, setTickets] = useState<any[]>([]);
  const [assignmentGrades, setAssignmentGrades] = useState<any[]>([]);
  const [loadingFinance, setLoadingFinance] = useState(false);
  const [loadingTickets, setLoadingTickets] = useState(false);
  const [loadingGrades, setLoadingGrades] = useState(false);
  const [selectedTicket, setSelectedTicket] = useState<any | null>(null);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [staffMembers, setStaffMembers] = useState<any[]>([]);
  const [activeTab, setActiveTab] = useState("overview");
  const [editFormData, setEditFormData] = useState<Partial<StudentDetails> | null>(null);
  const [saving, setSaving] = useState(false);
  const [copiedField, setCopiedField] = useState<string | null>(null);
  const [pictureFile, setPictureFile] = useState<File | null>(null);
  const [picturePreview, setPicturePreview] = useState<string | null>(null);
  const [pictureUrl, setPictureUrl] = useState<string | null>(null);
  const [uploadingFile, setUploadingFile] = useState<string | null>(null);
  const [fileInputs, setFileInputs] = useState<Record<string, File | null>>({});
  const [updatingAccess, setUpdatingAccess] = useState(false);
  const [suspendReason, setSuspendReason] = useState("");
  const [showSuspendDialog, setShowSuspendDialog] = useState(false);

  useEffect(() => {
    const fetchStudent = async () => {
      try {
        setLoading(true);
        const data = await getStudentDetails(studentId);
        setStudent(data);
        
        // Fetch picture URL if exists
        if (data.pictures3Key) {
          try {
            const response = await fetch(`/api/students/${studentId}/picture`);
            if (response.ok) {
              const { url } = await response.json();
              setPictureUrl(url);
            }
          } catch (error) {
            console.error("Error fetching picture URL:", error);
          }
        }
      } catch (error) {
        console.error("Error fetching student details:", error);
        toastError("Failed to load student details");
        router.push("/admin/students");
      } finally {
        setLoading(false);
      }
    };

    if (studentId) {
      fetchStudent();
    }
  }, [studentId, router]);

  const fetchFinanceData = async () => {
    if (financeData) return;
    try {
      setLoadingFinance(true);
      const data = await getStudentFinanceHistory(studentId);
      setFinanceData(data);
    } catch (error) {
      console.error("Error fetching finance data:", error);
      toastError("Failed to load finance history");
    } finally {
      setLoadingFinance(false);
    }
  };

  const fetchTickets = async () => {
    try {
      setLoadingTickets(true);
      const data = await getStudentTickets(studentId);
      setTickets(data);
      // Update selected ticket if it exists
      if (selectedTicket) {
        const updated = data.find((t: any) => t.id === selectedTicket.id);
        if (updated) {
          setSelectedTicket(updated);
        }
      }
    } catch (error) {
      console.error("Error fetching tickets:", error);
      toastError("Failed to load tickets");
    } finally {
      setLoadingTickets(false);
    }
  };

  const fetchStaffMembers = async () => {
    try {
      const data = await getStaffForAssignment();
      setStaffMembers(data);
    } catch (error) {
      console.error("Error fetching staff members:", error);
    }
  };

  const fetchGrades = async () => {
    if (assignmentGrades.length > 0) return;
    try {
      setLoadingGrades(true);
      const data = await getStudentAssignmentGrades(studentId);
      setAssignmentGrades(data);
    } catch (error) {
      console.error("Error fetching grades:", error);
      toastError("Failed to load assignment grades");
    } finally {
      setLoadingGrades(false);
    }
  };

  // --- PDF GENERATION LOGIC ---
  const handleDownloadProfile = () => {
    if (!student) return;

    // Local formatDate helper for PDF generation
    const formatDate = (dateString: string | null) => {
      if (!dateString) return "-";
      return new Date(dateString).toLocaleDateString("en-GB", { 
        day: "2-digit", month: "short", year: "numeric" 
      });
    };

    const doc = new jsPDF();
    const pageWidth = doc.internal.pageSize.getWidth();
    
    // --- Header Background ---
    doc.setFillColor(30, 41, 59); // Slate 800
    doc.rect(0, 0, pageWidth, 40, 'F');

    // --- School Name/Title ---
    doc.setTextColor(255, 255, 255);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(18);
    doc.text("INTERNATIONAL PUBLIC SCHOOL", pageWidth / 2, 15, { align: "center" });
    
    doc.setFontSize(10);
    doc.setFont("helvetica", "normal");
    doc.text("Official Student Profile Record", pageWidth / 2, 22, { align: "center" });
    doc.text(`Generated on: ${new Date().toLocaleDateString()}`, pageWidth / 2, 28, { align: "center" });

    // --- Student Identity Section ---
    let yPos = 55;
    
    // Name
    doc.setTextColor(15, 23, 42); // Slate 900
    doc.setFont("helvetica", "bold");
    doc.setFontSize(22);
    doc.text(`${student.firstName} ${student.lastName}`.toUpperCase(), 14, yPos);
    
    // ID & Status
    yPos += 8;
    doc.setFontSize(10);
    doc.setTextColor(100, 116, 139); // Slate 500
    doc.text(`Student ID: ${student.id.toUpperCase()}  |  Status: ${student.status}`, 14, yPos);

    // --- Data Tables ---
    yPos += 15;

    // Helper for table sections
    const drawSectionTitle = (title: string, y: number) => {
        doc.setFillColor(241, 245, 249); // Slate 100
        doc.rect(14, y, pageWidth - 28, 8, 'F');
        doc.setTextColor(15, 23, 42);
        doc.setFont("helvetica", "bold");
        doc.setFontSize(10);
        doc.text(title.toUpperCase(), 18, y + 5.5);
    };

    // 1. Academic Information
    autoTable(doc, {
        startY: yPos,
        head: [['Attribute', 'Details', 'Attribute', 'Details']],
        body: [
            ['Grade & Section', `${student.grade} - ${student.section}`, 'Roll Number', student.rollNumber || "N/A"],
            ['Admission No.', student.id.slice(-8).toUpperCase(), 'Admission Date', formatDate(student.createdAt)],
            ['Category', student.category || "General", 'Previous School', student.previousSchoolName || "N/A"],
        ],
        theme: 'grid',
        headStyles: { fillColor: [71, 85, 105], fontSize: 9 }, // Slate 600
        styles: { fontSize: 9, cellPadding: 3 },
        margin: { left: 14, right: 14 }
    });

    // 2. Personal Details
    autoTable(doc, {
        startY: (doc as any).lastAutoTable.finalY + 10,
        head: [['Personal Details', '']],
        body: [
            ['Date of Birth', formatDate(student.dateOfBirth)],
            ['Gender', student.gender],
            ['Blood Group', student.bloodGroup || "-"],
            ['Mother Tongue', student.motherTongue || "-"],
            ['Nationality', student.nationality || "-"],
            ['Aadhaar No', student.aadhaarNumber || "-"]
        ],
        theme: 'grid',
        headStyles: { fillColor: [51, 65, 85], fontSize: 10 }, // Slate 700
        columnStyles: { 0: { fontStyle: 'bold' } as any },
        margin: { left: 14, right: 14 }
    });

    // 3. Family & Contact
    autoTable(doc, {
        startY: (doc as any).lastAutoTable.finalY + 10,
        head: [['Family & Contact', '']],
        body: [
            ['Father\'s Name', student.fatherName],
            ['Father\'s Contact', student.fatherPhoneNumber || "-"],
            ['Mother\'s Name', student.motherName],
            ['Mother\'s Contact', student.motherPhoneNumber || "-"],
            ['Emergency Contact', student.guardianPhoneNumber || "-"],
            ['Email Address', student.fatherEmail || "-"],
            ['Residential Address', student.residentialAddress || "-"]
        ],
        theme: 'grid',
        headStyles: { fillColor: [51, 65, 85], fontSize: 10 },
        columnStyles: { 0: { fontStyle: 'bold' } as any },
        margin: { left: 14, right: 14 }
    });

    // 4. Transport Info (if applicable)
    if (student.requiresSchoolTransport) {
        autoTable(doc, {
            startY: (doc as any).lastAutoTable.finalY + 10,
            head: [['Transport Details', '']],
            body: [
                ['Status', 'School Transport Assigned'],
                ['Vehicle No.', student.transportRoute?.vehicleNumber || "Pending"],
                ['Route Name', student.transportRouteStop?.routeName || "Pending"],
                ['Stop Name', student.transportRouteStop?.stopName || "Pending"],
            ],
            theme: 'grid',
            headStyles: { fillColor: [51, 65, 85], fontSize: 10 },
            columnStyles: { 0: { fontStyle: 'bold' } as any },
            margin: { left: 14, right: 14 }
        });
    }

    // Footer
    const pageCount = doc.getNumberOfPages();
    for (let i = 1; i <= pageCount; i++) {
        doc.setPage(i);
        doc.setFontSize(8);
        doc.setTextColor(150);
        doc.text(`Page ${i} of ${pageCount}`, pageWidth - 20, doc.internal.pageSize.getHeight() - 10, { align: "right" });
        doc.text("Confidential School Record", 14, doc.internal.pageSize.getHeight() - 10);
    }

    doc.save(`${student.firstName}_${student.lastName}_Profile.pdf`);
  };

  if (loading) {
    return (
      <div className="h-screen w-full flex items-center justify-center bg-background">
        <div className="flex flex-col items-center gap-2">
          <Loader2 className="w-8 h-8 animate-spin text-gray-600 dark:text-gray-400" />
          <p className="text-sm text-muted-foreground font-medium">Retrieving student record...</p>
        </div>
      </div>
    );
  }

  if (!student) return null;

  // --- UI Helpers ---
  const getInitials = (first: string, last: string) => `${first.charAt(0)}${last.charAt(0)}`.toUpperCase();
  
  const formatDate = (dateString: string | null) => {
    if (!dateString) return "-";
    return new Date(dateString).toLocaleDateString("en-GB", { 
      day: "2-digit", month: "short", year: "numeric" 
    });
  };

  const formatDateFull = (dateString: string | null) => {
    if (!dateString) return "-";
    return new Date(dateString).toLocaleDateString("en-GB", { 
      day: "numeric", month: "short", year: "numeric" 
    });
  };

  const mapDbStatusToUIStatus = (status: string): 'Open' | 'In Progress' | 'Resolved' => {
    if (status === 'RESOLVED') return 'Resolved';
    if (status === 'IN_PROGRESS') return 'In Progress';
    return 'Open';
  };

  const mapUIStatusToDbStatus = (status: 'Open' | 'In Progress' | 'Resolved'): TicketStatus => {
    if (status === 'Resolved') return TicketStatus.RESOLVED;
    if (status === 'In Progress') return TicketStatus.IN_PROGRESS;
    return TicketStatus.OPEN;
  };

  const buildTicketTimeline = (ticket: any) => {
    const allEvents: Array<{ type: 'history' | 'comment' | 'created'; data: any; date: Date }> = [];

    // Add creation event
    allEvents.push({
      type: 'created',
      data: { ticket },
      date: new Date(ticket.createdAt),
    });

    // Add history events
    if (ticket.history && Array.isArray(ticket.history)) {
      ticket.history.forEach((h: any) => {
        allEvents.push({
          type: 'history',
          data: h,
          date: new Date(h.createdAt),
        });
      });
    }

    // Add comment events
    if (ticket.comments && Array.isArray(ticket.comments)) {
      ticket.comments.forEach((c: any) => {
        allEvents.push({
          type: 'comment',
          data: c,
          date: new Date(c.createdAt),
        });
      });
    }

    // Sort by date (oldest first)
    allEvents.sort((a, b) => a.date.getTime() - b.date.getTime());

    return allEvents.map((event, idx) => {
      let title = '';
      let description = '';
      let status = ticket.status;

      if (event.type === 'created') {
        title = 'Ticket Created';
        description = `Ticket created by ${student?.firstName} ${student?.lastName}${student?.rollNumber ? ` (${student.rollNumber})` : ''}`;
        status = ticket.status;
      } else if (event.type === 'history') {
        if (event.data.description?.includes('assigned to') || event.data.description?.includes('unassigned')) {
          title = 'Assignment Changed';
        } else {
          title = `Status Updated: ${mapDbStatusToUIStatus(event.data.status)}`;
        }
        description = event.data.description || `Status changed to ${mapDbStatusToUIStatus(event.data.status)}`;
        status = event.data.status;
      } else if (event.type === 'comment') {
        title = 'Comment Added';
        description = event.data.content;
        status = ticket.status;
      }

      return {
        id: idx,
        date: formatDateFull(event.date.toISOString()),
        title,
        description,
        status: mapDbStatusToUIStatus(status),
      };
    });
  };

  const handleTicketClick = (ticket: any) => {
    setSelectedTicket(ticket);
    setSheetOpen(true);
    if (staffMembers.length === 0) {
      fetchStaffMembers();
    }
  };

  const handleUpdateTicket = async (ticketId: string, status: 'Open' | 'In Progress' | 'Resolved', assignedToId?: string | null) => {
    try {
      const result = await updateTicket({
        ticketId,
        status: mapUIStatusToDbStatus(status),
        assignedToId: assignedToId || null,
      });

      if (result.ok) {
        toastSuccess("Ticket updated successfully");
        await fetchTickets();
        // Update selected ticket
        const updated = tickets.find(t => t.id === ticketId);
        if (updated) {
          setSelectedTicket(updated);
        }
      } else {
        toastError(result.message || "Failed to update ticket");
      }
    } catch (error) {
      console.error("Error updating ticket:", error);
      toastError("Failed to update ticket");
    }
  };

  const handleAddComment = async (ticketId: string, content: string) => {
    try {
      const result = await createComment({
        ticketId,
        content: content.trim(),
        isInternal: false,
      });

      if (result.ok) {
        toastSuccess("Comment added");
        await fetchTickets();
        return true;
      } else {
        toastError(result.message || "Failed to add comment");
        return false;
      }
    } catch (error) {
      console.error("Error adding comment:", error);
      toastError("Failed to add comment");
      return false;
    }
  };

  // Handle access control actions
  const handleAccessAction = async (action: "disable_login" | "enable_login" | "suspend_account" | "unsuspend_account") => {
    if (!student) return;

    // If suspending, show dialog for reason
    if (action === "suspend_account") {
      setShowSuspendDialog(true);
      return;
    }

    try {
      setUpdatingAccess(true);
      const result = await updateStudentAccess({
        studentId: student.id,
        action,
      });

      if (result.ok) {
        toastSuccess(
          action === "disable_login" ? "Login access disabled"
          : action === "enable_login" ? "Login access enabled"
          : "Account unsuspended successfully"
        );
        // Refresh student data
        const updatedData = await getStudentDetails(studentId);
        setStudent(updatedData);
      } else {
        toastError(result.message || "Failed to update access");
      }
    } catch (error) {
      console.error("Error updating access:", error);
      toastError("Failed to update access");
    } finally {
      setUpdatingAccess(false);
    }
  };

  const handleConfirmSuspend = async () => {
    if (!student || !suspendReason.trim()) {
      toastError("Please provide a reason for suspension");
      return;
    }

    try {
      setUpdatingAccess(true);
      const result = await updateStudentAccess({
        studentId: student.id,
        action: "suspend_account",
        reason: suspendReason.trim(),
      });

      if (result.ok) {
        toastSuccess("Account suspended successfully");
        setShowSuspendDialog(false);
        setSuspendReason("");
        // Refresh student data
        const updatedData = await getStudentDetails(studentId);
        setStudent(updatedData);
      } else {
        toastError(result.message || "Failed to suspend account");
      }
    } catch (error) {
      console.error("Error suspending account:", error);
      toastError("Failed to suspend account");
    } finally {
      setUpdatingAccess(false);
    }
  };

  const handleOpenEdit = () => {
    if (student) {
      // Convert enum values to display values for form
      const formData = { ...student };
      
      // Convert blood group enum to display value
      if (formData.bloodGroup) {
        const originalBloodGroup = String(formData.bloodGroup).trim();
        const convertedBloodGroup = enumToDisplayBloodGroup(originalBloodGroup);
        formData.bloodGroup = (convertedBloodGroup || originalBloodGroup) as any;
      }
      
      // Convert category enum to display value
      if (formData.category) {
        const convertedCategory = enumToDisplayCategory(formData.category);
        formData.category = (convertedCategory || formData.category) as any;
      }
      
      // Convert occupation enums to display values
      if (formData.fatherOccupation) {
        const convertedOccupation = enumToDisplayOccupation(formData.fatherOccupation);
        formData.fatherOccupation = (convertedOccupation || formData.fatherOccupation) as any;
      }
      if (formData.motherOccupation) {
        const convertedOccupation = enumToDisplayOccupation(formData.motherOccupation);
        formData.motherOccupation = (convertedOccupation || formData.motherOccupation) as any;
      }
      
      setEditFormData(formData);
      setActiveTab("edit");
      // Reset picture file when opening edit
      setPictureFile(null);
      setPicturePreview(null);
    }
  };

  const handleSaveEdit = async () => {
    if (!student || !editFormData) return;

    try {
      setSaving(true);
      
      // If there's a picture file, we need to use FormData
      if (pictureFile) {
        const formData = new FormData();
        formData.append("id", student.id);
        formData.append("firstName", editFormData.firstName || "");
        formData.append("lastName", editFormData.lastName || "");
        if (editFormData.middleName) formData.append("middleName", editFormData.middleName);
        if (editFormData.dateOfBirth) formData.append("dateOfBirth", editFormData.dateOfBirth);
        if (editFormData.gender) formData.append("gender", editFormData.gender);
        if (editFormData.bloodGroup) formData.append("bloodGroup", editFormData.bloodGroup);
        if (editFormData.aadhaarNumber) formData.append("aadhaarNumber", editFormData.aadhaarNumber);
        if (editFormData.motherTongue) formData.append("motherTongue", editFormData.motherTongue);
        if (editFormData.nationality) formData.append("nationality", editFormData.nationality);
        if (editFormData.category) formData.append("category", editFormData.category);
        if (editFormData.previousSchoolName) formData.append("previousSchoolName", editFormData.previousSchoolName);
        if (editFormData.fatherName) formData.append("fatherName", editFormData.fatherName);
        if (editFormData.fatherPhoneNumber) formData.append("fatherPhoneNumber", editFormData.fatherPhoneNumber);
        if (editFormData.fatherEmail) formData.append("fatherEmail", editFormData.fatherEmail);
        if (editFormData.fatherOccupation) formData.append("fatherOccupation", editFormData.fatherOccupation);
        if (editFormData.motherName) formData.append("motherName", editFormData.motherName);
        if (editFormData.motherPhoneNumber) formData.append("motherPhoneNumber", editFormData.motherPhoneNumber);
        if (editFormData.motherEmail) formData.append("motherEmail", editFormData.motherEmail);
        if (editFormData.motherOccupation) formData.append("motherOccupation", editFormData.motherOccupation);
        if (editFormData.guardianName) formData.append("guardianName", editFormData.guardianName);
        if (editFormData.guardianPhoneNumber) formData.append("guardianPhoneNumber", editFormData.guardianPhoneNumber);
        if (editFormData.residentialAddress) formData.append("residentialAddress", editFormData.residentialAddress);
        if (editFormData.residentialPinCode) formData.append("residentialPinCode", editFormData.residentialPinCode);
        if (editFormData.mobileNumber) formData.append("mobileNumber", editFormData.mobileNumber);
        if (editFormData.primaryEmail) formData.append("primaryEmail", editFormData.primaryEmail);
        formData.append("pictureFile", pictureFile);
        
        await updateStudent(formData as any);
      } else {
        // No picture file, use regular object
      const updateData: any = {
        id: student.id,
        firstName: editFormData.firstName,
        lastName: editFormData.lastName,
        middleName: editFormData.middleName,
        dateOfBirth: editFormData.dateOfBirth,
        gender: editFormData.gender,
        bloodGroup: editFormData.bloodGroup,
        aadhaarNumber: editFormData.aadhaarNumber,
        motherTongue: editFormData.motherTongue,
        nationality: editFormData.nationality,
        category: editFormData.category,
        previousSchoolName: editFormData.previousSchoolName,
        fatherName: editFormData.fatherName,
        fatherPhoneNumber: editFormData.fatherPhoneNumber,
        fatherEmail: editFormData.fatherEmail,
        fatherOccupation: editFormData.fatherOccupation,
        motherName: editFormData.motherName,
        motherPhoneNumber: editFormData.motherPhoneNumber,
        motherEmail: editFormData.motherEmail,
        motherOccupation: editFormData.motherOccupation,
        guardianName: editFormData.guardianName,
        guardianPhoneNumber: editFormData.guardianPhoneNumber,
        residentialAddress: editFormData.residentialAddress,
        residentialPinCode: editFormData.residentialPinCode,
        mobileNumber: editFormData.mobileNumber,
        primaryEmail: editFormData.primaryEmail,
      };

      await updateStudent(updateData);
      }
      
      // Clear picture file and preview after successful upload
      setPictureFile(null);
      setPicturePreview(null);

      // Refresh student details
      const updatedData = await getStudentDetails(studentId);
      setStudent(updatedData);
      setEditFormData({ ...updatedData });
      
      // Refresh picture URL if picture was uploaded
      if (pictureFile && updatedData.pictures3Key) {
        try {
          const response = await fetch(`/api/students/${studentId}/picture`);
          if (response.ok) {
            const { url } = await response.json();
            setPictureUrl(url);
          }
        } catch (error) {
          console.error("Error fetching picture URL:", error);
        }
      }
      
      toastSuccess("Student profile updated successfully");
      // Optionally switch back to overview tab
      // setActiveTab("overview");
    } catch (error) {
      console.error("Error updating student:", error);
      const errorMessage = error instanceof Error ? error.message : "Failed to update student";
      toastError(errorMessage);
    } finally {
      setSaving(false);
    }
  };

  // Copy to clipboard function
  const handleCopy = async (text: string, fieldId: string) => {
    if (!text) return;
    try {
      await navigator.clipboard.writeText(text);
      setCopiedField(fieldId);
      toastSuccess("Copied to clipboard");
      setTimeout(() => setCopiedField(null), 2000);
    } catch (error) {
      console.error("Failed to copy:", error);
      toastError("Failed to copy");
    }
  };

  // Compact Key-Value Field for professional density with dark mode
  const DataField = ({ label, value, icon: Icon, className, isLink, copyable, fieldId }: any) => {
    const isCopied = copiedField === fieldId;
    return (
      <div className={`flex flex-col gap-1 ${className}`}>
        <div className="flex items-center gap-1.5 text-muted-foreground">
          {Icon && <Icon className="w-3.5 h-3.5" />}
          <span className="text-[11px] uppercase tracking-wider font-semibold">{label}</span>
        </div>
        <div className="flex items-center gap-2 group">
          {isLink ? (
            <a href={value} className="text-sm font-medium text-gray-700 dark:text-gray-300 hover:underline truncate flex-1">
                {value || "-"}
            </a>
          ) : (
            <span className="text-sm font-medium text-gray-900 dark:text-gray-100 truncate flex-1">{value || "-"}</span>
          )}
          {copyable && value && (
            <Button
              variant="ghost"
              size="icon"
              className="h-6 w-6"
              onClick={() => handleCopy(value, fieldId)}
              title="Copy to clipboard"
            >
              {isCopied ? (
                <Check className="w-3.5 h-3.5 text-green-600 dark:text-green-400" />
              ) : (
                <Copy className="w-3.5 h-3.5 text-muted-foreground" />
              )}
            </Button>
          )}
        </div>
      </div>
    );
  };

  return (
    <div className="min-h-screen pb-12">
      {/* 1. Slim Header Bar */}
      <header className="top-0 z-40 w-full px-6 py-3 flex items-center justify-between">
         <div className="flex items-center gap-4">
            <Button variant="ghost" size="icon" onClick={() => router.push("/admin/students")} className="text-muted-foreground hover:text-foreground">
                <ArrowLeft className="h-5 w-5" />
            </Button>
            <div className="flex flex-col">
                <span className="text-sm font-bold text-gray-900 dark:text-gray-100">Student Profile</span>
                <span className="text-xs text-muted-foreground">Manage academic and personal records</span>
            </div>
         </div>
         <div className="flex items-center gap-3">
             {/* REPLACED PRINT BUTTON WITH DOWNLOAD PROFILE */}
             <Button 
                variant="outline" 
                size="sm" 
                className="hidden sm:flex gap-2 h-9 border-border bg-muted text-foreground hover:bg-muted/80"
                onClick={handleDownloadProfile}
             >
                 <Download className="w-4 h-4" /> Download Profile
             </Button>
             <DropdownMenu>
                <DropdownMenuTrigger asChild>
                    <Button size="sm" className="h-9 gap-2">
                        Actions <MoreVertical className="w-4 h-4" />
                    </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-56">
                    <DropdownMenuLabel>Student Actions</DropdownMenuLabel>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem onClick={handleOpenEdit}>
                        <User className="w-4 h-4 mr-2" /> Edit Details
                    </DropdownMenuItem>
                    <DropdownMenuItem>
                        <GraduationCap className="w-4 h-4 mr-2" /> Promote Student
                    </DropdownMenuItem>
                    <DropdownMenuItem>
                        <CreditCard className="w-4 h-4 mr-2" /> Issue ID Card
                    </DropdownMenuItem>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem className="text-red-600 dark:text-red-400 focus:text-red-600 dark:focus:text-red-400 focus:bg-red-50 dark:focus:bg-red-950">
                        <ShieldAlert className="w-4 h-4 mr-2" /> Suspend Student
                    </DropdownMenuItem>
                </DropdownMenuContent>
             </DropdownMenu>
         </div>
      </header>

      <main className="container mx-auto max-w-7xl p-6 space-y-6">
        
        {/* 2. Professional Identity Card (Replaces the banner) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <Card className="lg:col-span-8 border shadow-none overflow-hidden bg-card">
                <div className="flex flex-col md:flex-row">
                    {/* Left: Avatar Area */}
                    <div className="bg-muted p-8 flex flex-col items-center justify-center border-r border-border min-w-[240px]">
                        <Avatar className="h-32 w-32 mb-4">
                            <AvatarImage 
                              src={picturePreview || pictureUrl || ""} 
                            />
                            <AvatarFallback className="text-3xl font-bold bg-gray-700 dark:bg-gray-600 text-white">
                                {getInitials(student.firstName, student.lastName)}
                            </AvatarFallback>
                        </Avatar>
                        <div className="text-center">
                            <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">{student.firstName} {student.lastName}</h2>
                            <p className="text-sm text-muted-foreground mb-3">Roll No: {student.rollNumber || "N/A"}</p>
                            <Badge variant={student.status === "ACTIVE" ? "neutral" : "destructive"} className="px-4">
                                {student.status}
                            </Badge>
                        </div>
                    </div>

                    {/* Right: Key Info Grid */}
                    <div className="flex-1 p-6 bg-card">
                        <div className="flex justify-between items-start mb-6">
                            <div>
                                <h1 className="text-2xl font-bold text-gray-900 dark:text-gray-100 tracking-tight">
                                    {student.firstName} {student.middleName} {student.lastName}
                                </h1>
                                <div className="flex items-center gap-2 text-sm text-muted-foreground mt-1">
                                    <School className="w-4 h-4" />
                                    <span>Grade {student.grade} - {student.section}</span>
                                    <span>•</span>
                                    <span>Roll No: {student.rollNumber || "N/A"}</span>
                                </div>
                            </div>
                            <div className="text-right hidden md:block">
                                <p className="text-xs uppercase text-muted-foreground font-semibold">Admission Date</p>
                                <p className="text-sm font-medium text-gray-900 dark:text-gray-100">{formatDate(student.createdAt)}</p>
                            </div>
                        </div>

                        <Separator className="my-6" />

                        <div className="grid grid-cols-2 md:grid-cols-3 gap-y-6 gap-x-4">
                            <DataField label="Primary Contact" value={student.fatherName} icon={User} />
                            <DataField label="Contact Number" value={student.fatherPhoneNumber} icon={Phone} isLink copyable fieldId="phone" />
                            <DataField label="Email Address" value={student.fatherEmail} icon={Mail} isLink copyable fieldId="email" />
                            <DataField label="Date of Birth" value={formatDate(student.dateOfBirth)} icon={Calendar} />
                            <DataField label="Blood Group" value={student.bloodGroup} icon={Droplets} />
                            <DataField label="Gender" value={student.gender} icon={User} />
                        </div>
                    </div>
                </div>
            </Card>

            {/* 3. Status/Transport Widget (Mimics the layout of your image's right side) */}
            <Card className="lg:col-span-4 border-none shadow-none flex flex-col bg-card">
                <CardHeader className="bg-muted border-b border-border py-4">
                    <CardTitle className="text-sm font-medium uppercase tracking-wider text-muted-foreground flex items-center gap-2">
                        <Bus className="w-4 h-4" /> Transport & Location
                    </CardTitle>
                </CardHeader>
                <CardContent className="flex-1 p-6 space-y-6">
                    {student.requiresSchoolTransport ? (
                        <div className="bg-muted/50 border border-border rounded-lg p-4 relative overflow-hidden">
                             <div className="absolute top-0 right-0 p-2 opacity-10 dark:opacity-5">
                                <Bus className="w-24 h-24 text-gray-600 dark:text-gray-400" />
                             </div>
                             <div className="relative z-10">
                                <div className="flex justify-between items-start mb-2">
                                    <span className="text-xs font-bold text-gray-700 dark:text-gray-300 uppercase">Bus Assigned</span>
                                    <Badge variant="neutral" className="hover:opacity-90">{student.transportRoute?.vehicleNumber || "N/A"}</Badge>
                                </div>
                                <div className="space-y-3 mt-4">
                                    <div>
                                        <p className="text-[10px] uppercase text-gray-600 dark:text-gray-400 font-bold">Route</p>
                                        <p className="text-sm font-semibold text-gray-900 dark:text-gray-100">{student.transportRouteStop?.routeName || "Pending"}</p>
                                    </div>
                                    <div>
                                        <p className="text-[10px] uppercase text-gray-600 dark:text-gray-400 font-bold">Pick Up / Drop</p>
                                        <p className="text-sm font-semibold text-gray-900 dark:text-gray-100">{student.transportRouteStop?.stopName || "Pending"}</p>
                                    </div>
                                </div>
                             </div>
                        </div>
                    ) : (
                        <div className="bg-muted border border-dashed border-border rounded-lg p-6 text-center">
                            <p className="text-sm font-medium text-gray-500 dark:text-gray-400">Day Scholar (No Transport)</p>
                        </div>
                    )}
                    
                    <div>
                         <div className="flex items-start gap-3">
                             <MapPin className="w-4 h-4 text-muted-foreground mt-0.5 flex-shrink-0" />
                             <div className="space-y-0.5 min-w-0 flex-1">
                                 <p className="text-xs font-bold uppercase text-muted-foreground">Current Residence</p>
                                 <p 
                                    className="text-sm leading-tight text-gray-700 dark:text-gray-300 break-words line-clamp-3"
                                    title={student.residentialAddress || student.permanentAddress || "Address not available"}
                                 >
                                    {student.residentialAddress || student.permanentAddress || "Address not available"}
                                 </p>
                             </div>
                         </div>
                    </div>
                </CardContent>
            </Card>
        </div>

        {/* 4. Main Content Tabs */}
        <Tabs 
          value={activeTab} 
          onValueChange={(value) => {
            setActiveTab(value);
            if (value === "edit") {
              handleOpenEdit();
            }
          }} 
          className="w-full"
        >
            <div className="px-2 top-[65px] z-30 rounded-lg mb-6">
                <TabsList className="h-12 bg-transparent w-full justify-start gap-6 overflow-x-auto">
                    {["Overview", "Academic", "Documents", "Certificates", "Finance", "Concerns", "Access", "Family", "Transport", "Edit"].map((tab) => (
                        <TabsTrigger 
                            key={tab} 
                            value={tab.toLowerCase()}
                            onClick={() => {
                                if(tab === "Finance") fetchFinanceData();
                                if(tab === "Concerns") fetchTickets();
                                if(tab === "Academic") fetchGrades();
                                if(tab === "Certificates") fetchFinanceData(); // Fetch finance data for Fee Certificate
                                if(tab === "Edit" && student && !editFormData) {
                                    setEditFormData({ ...student });
                                }
                            }}
                            className="data-[state=active]:border-b-3 data-[state=active]:border-b-green-500 data-[state=active]:shadow-none rounded-none px-2 py-3 text-sm font-medium text-muted-foreground data-[state=active]:text-gray-900 dark:data-[state=active]:text-gray-100 transition-all"
                        >
                            {tab}
                        </TabsTrigger>
                    ))}
                </TabsList>
            </div>

            {/* Tab: Overview */}
            <TabsContent value="overview" className="animate-in fade-in-50 duration-300">
                <Card className="border-none shadow-none bg-background">
                    <CardHeader className="pb-3">
                        <CardTitle className="text-lg text-gray-900 dark:text-gray-100">Detailed Profile Information</CardTitle>
                    </CardHeader>
                    <CardContent className="pt-0">
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                            <div className="space-y-2">
                                <h4 className="font-semibold text-sm flex items-center gap-2 text-gray-900 dark:text-gray-100">
                                    <User className="w-4 h-4 text-gray-700 dark:text-gray-300" /> Personal Details
                                </h4>
                                <div className="space-y-2 pl-6 border-l border-gray-200 dark:border-gray-700">
                                    <DataField label="Full Name" value={`${student.firstName} ${student.lastName}`} />
                                    <DataField label="Mother Tongue" value={student.motherTongue} />
                                    <DataField label="Nationality" value={student.nationality} />
                                    <DataField label="Place of Birth" value={student.placeOfBirth} />
                                    <DataField label="Aadhaar No" value={student.aadhaarNumber} />
                                </div>
                            </div>

                            <div className="space-y-2">
                                <h4 className="font-semibold text-sm flex items-center gap-2 text-gray-900 dark:text-gray-100">
                                    <School className="w-4 h-4 text-gray-700 dark:text-gray-300" /> Academic Info
                                </h4>
                                <div className="space-y-2 pl-6 border-l border-gray-200 dark:border-gray-700">
                                    <DataField label="Admission Number" value={student.id.slice(-8).toUpperCase()} />
                                    <DataField label="Admission Date" value={formatDate(student.createdAt)} />
                                    <DataField label="Category" value={student.category} />
                                    <DataField label="Previous School" value={student.previousSchoolName} />
                                    {student.promotedFrom && (
                                        <DataField label="Promoted From" value={`${student.promotedFrom.grade} (${student.promotedFrom.academicYear})`} />
                                    )}
                                </div>
                            </div>

                            <div className="space-y-2">
                                <h4 className="font-semibold text-sm flex items-center gap-2 text-gray-900 dark:text-gray-100">
                                    <UsersSectionIcon className="w-4 h-4 text-gray-700 dark:text-gray-300" /> Family Info
                                </h4>
                                <div className="space-y-2 pl-6 border-l border-gray-200 dark:border-gray-700">
                                    <DataField label="Father's Name" value={student.fatherName} />
                                    <DataField label="Father's Mobile" value={student.fatherPhoneNumber} isLink />
                                    <DataField label="Mother's Name" value={student.motherName} />
                                    <DataField label="Mother's Mobile" value={student.motherPhoneNumber} isLink />
                                    <DataField label="Sibling Status" value={student.family ? "Has Sibling" : "Single Child"} />
                                </div>
                            </div>

                            <div className="space-y-2">
                                <h4 className="font-semibold text-sm flex items-center gap-2 text-gray-900 dark:text-gray-100">
                                    <Layers className="w-4 h-4 text-gray-700 dark:text-gray-300" /> System & Fees
                                </h4>
                                <div className="space-y-2 pl-6 border-l border-gray-200 dark:border-gray-700">
                                    <DataField label="Account Status" value={student.status} />
                                    <DataField label="Transport Fee" value={student.requiresSchoolTransport ? "Applicable" : "Not Applicable"} />
                                    <DataField label="Emergency Contact" value={student.guardianPhoneNumber || "-"} />
                                    <DataField 
                                        label="Address" 
                                        value={student.residentialAddress ? (
                                            <span 
                                                className="block truncate max-w-[300px]" 
                                                title={student.residentialAddress}
                                            >
                                                {student.residentialAddress}
                                            </span>
                                        ) : "-"} 
                                    />
                                </div>
                            </div>
                        </div>
                    </CardContent>
                </Card>
            </TabsContent>

            {/* Tab: Finance */}
            <TabsContent value="finance">
                <div className="grid gap-4">
                    {/* Finance Summary */}
                    {loadingFinance ? (
                        <div className="flex justify-center py-12"><Loader2 className="animate-spin" /></div>
                    ) : financeData ? (
                        <>
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                            <Card className="bg-card border-l-4 border-l-border">
                                <CardContent className="p-4">
                                    <div className="text-sm font-medium text-muted-foreground uppercase">Total Invoiced</div>
                                    <div className="text-3xl font-bold text-gray-900 dark:text-gray-100 mt-2">₹{financeData.summary.totalDue.toLocaleString()}</div>
                                </CardContent>
                            </Card>
                            <Card className="bg-card border-l-4 border-l-green-500 dark:border-l-green-400">
                                <CardContent className="p-4">
                                    <div className="text-sm font-medium text-muted-foreground uppercase">Total Paid</div>
                                    <div className="text-3xl font-bold text-green-700 dark:text-green-400 mt-2">₹{financeData.summary.totalPaid.toLocaleString()}</div>
                                </CardContent>
                            </Card>
                            <Card className="bg-card border-l-4 border-l-red-500 dark:border-l-red-400">
                                <CardContent className="p-4">
                                    <div className="text-sm font-medium text-muted-foreground uppercase">Outstanding Balance</div>
                                    <div className="text-3xl font-bold text-red-600 dark:text-red-400 mt-2">₹{financeData.summary.totalBalance.toLocaleString()}</div>
                                </CardContent>
                            </Card>
                        </div>

                        <Card className="border-none shadow-none bg-card">
                            <CardHeader className="pb-3">
                                <CardTitle className="text-base flex items-center gap-2 text-gray-900 dark:text-gray-100">
                                    <Receipt className="w-4 h-4" /> Fee Breakdown
                                </CardTitle>
                            </CardHeader>
                            <CardContent className="p-0">
                                <Table>
                                    <TableHeader>
                                        <TableRow className="bg-muted hover:bg-muted">
                                            <TableHead className="text-gray-900 dark:text-gray-100">Category</TableHead>
                                            <TableHead className="text-gray-900 dark:text-gray-100">Due Date</TableHead>
                                            <TableHead className="text-right text-gray-900 dark:text-gray-100">Total</TableHead>
                                            <TableHead className="text-right text-gray-900 dark:text-gray-100">Paid</TableHead>
                                            <TableHead className="text-right text-gray-900 dark:text-gray-100">Balance</TableHead>
                                            <TableHead className="text-center text-gray-900 dark:text-gray-100">Status</TableHead>
                                        </TableRow>
                                    </TableHeader>
                                    <TableBody>
                                        {financeData.fees.map((fee: any) => (
                                            <TableRow key={fee.id}>
                                                <TableCell className="font-medium text-gray-900 dark:text-gray-100">{fee.category.replace(/_/g, " ")}</TableCell>
                                                <TableCell className="text-muted-foreground">{formatDate(fee.dueDate)}</TableCell>
                                                <TableCell className="text-right text-gray-900 dark:text-gray-100">₹{fee.amount.toLocaleString()}</TableCell>
                                                <TableCell className="text-right text-green-600 dark:text-green-400">₹{fee.paidAmount.toLocaleString()}</TableCell>
                                                <TableCell className="text-right font-medium text-gray-900 dark:text-gray-100">₹{fee.balance.toLocaleString()}</TableCell>
                                                <TableCell className="text-center">
                                                    <Badge variant={fee.balance === 0 ? "outline" : "destructive"} className={fee.balance === 0 ? "bg-green-50 dark:bg-green-950 text-green-700 dark:text-green-300 border-green-200 dark:border-green-800" : ""}>
                                                        {fee.balance === 0 ? "Paid" : "Due"}
                                                    </Badge>
                                                </TableCell>
                                            </TableRow>
                                        ))}
                                    </TableBody>
                                </Table>
                            </CardContent>
                        </Card>

                        {/* Payment History */}
                        {financeData.transactions.length > 0 && (
                            <Card className="border-none shadow-none bg-card">
                                <CardHeader className="pb-3">
                                    <CardTitle className="text-base flex items-center gap-2 text-gray-900 dark:text-gray-100">
                                        <DollarSign className="w-4 h-4" /> Payment History
                                    </CardTitle>
                                </CardHeader>
                                <CardContent className="p-0">
                                    <Table>
                                        <TableHeader>
                                            <TableRow className="bg-muted hover:bg-muted">
                                                <TableHead className="text-gray-900 dark:text-gray-100">Date</TableHead>
                                                <TableHead className="text-gray-900 dark:text-gray-100">Description</TableHead>
                                                <TableHead className="text-right text-gray-900 dark:text-gray-100">Amount</TableHead>
                                                <TableHead className="text-gray-900 dark:text-gray-100">Method</TableHead>
                                                <TableHead className="text-center text-gray-900 dark:text-gray-100">Status</TableHead>
                                            </TableRow>
                                        </TableHeader>
                                        <TableBody>
                                            {financeData.transactions.map((tx: any) => (
                                                <TableRow key={tx.id}>
                                                    <TableCell className="text-gray-900 dark:text-gray-100">{formatDate(tx.date)}</TableCell>
                                                    <TableCell className="text-gray-900 dark:text-gray-100">{tx.description}</TableCell>
                                                    <TableCell className="text-right font-medium text-gray-900 dark:text-gray-100">₹{tx.amount.toLocaleString()}</TableCell>
                                                    <TableCell className="text-gray-900 dark:text-gray-100">{tx.method}</TableCell>
                                                    <TableCell className="text-center">
                                                        <Badge variant={tx.status === "Paid" ? "neutral" : "destructive"}>
                                                            {tx.status}
                                                        </Badge>
                                                    </TableCell>
                                                </TableRow>
                                            ))}
                                        </TableBody>
                                    </Table>
                                </CardContent>
                            </Card>
                        )}

                        </>
                    ) : (
                        <div className="text-center py-10 text-muted-foreground">No financial data available</div>
                    )}
                </div>
            </TabsContent>

            {/* Academic Tab with Sub-tabs */}
            <TabsContent value="academic" className="space-y-4">
                <Tabs defaultValue="gradebook" className="space-y-3">
                    <TabsList className="bg-card border border-border">
                        <TabsTrigger value="gradebook">
                            <BookOpen className="w-4 h-4 mr-2" />
                            Gradebook
                        </TabsTrigger>
                        <TabsTrigger value="performance">
                            <TrendingUp className="w-4 h-4 mr-2" />
                            Performance Comparison
                        </TabsTrigger>
                    </TabsList>

                    <TabsContent value="gradebook">
                        <Card className="border-none shadow-none bg-card">
                            <CardHeader className="pb-3">
                                <CardTitle className="text-lg text-gray-900 dark:text-gray-100 flex items-center gap-2">
                                    <BookOpen className="w-5 h-5" /> Assignment Grades
                                </CardTitle>
                            </CardHeader>
                            <CardContent>
                                {loadingGrades ? (
                                    <div className="flex items-center justify-center py-12">
                                        <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
                                    </div>
                                ) : assignmentGrades.length === 0 ? (
                                    <div className="text-center py-12 text-muted-foreground">
                                        <BookOpen className="w-12 h-12 mx-auto mb-4 opacity-50" />
                                        <p>No assignment grades available</p>
                                    </div>
                                ) : (
                                    <div className="overflow-x-auto">
                                        <Table>
                                            <TableHeader>
                                                <TableRow className="bg-muted">
                                                    <TableHead className="text-gray-900 dark:text-gray-100">Subject</TableHead>
                                                    <TableHead className="text-gray-900 dark:text-gray-100">Assignment</TableHead>
                                                    <TableHead className="text-gray-900 dark:text-gray-100">Type</TableHead>
                                                    <TableHead className="text-gray-900 dark:text-gray-100">Marks</TableHead>
                                                    <TableHead className="text-gray-900 dark:text-gray-100">Grade</TableHead>
                                                    <TableHead className="text-gray-900 dark:text-gray-100">Date</TableHead>
                                                </TableRow>
                                            </TableHeader>
                                            <TableBody>
                                                {assignmentGrades.map((grade) => (
                                                    <TableRow key={grade.id}>
                                                        <TableCell className="font-medium text-gray-900 dark:text-gray-100">{grade.subject}</TableCell>
                                                        <TableCell className="text-gray-900 dark:text-gray-100">{grade.assignmentTitle}</TableCell>
                                                        <TableCell>
                                                            <Badge variant="outline">{grade.assignmentType}</Badge>
                                                        </TableCell>
                                                        <TableCell className="text-gray-900 dark:text-gray-100">
                                                            {grade.marksObtained !== null ? (
                                                                <span>{grade.marksObtained} / {grade.maxMarks}</span>
                                                            ) : (
                                                                <span className="text-muted-foreground">Not graded</span>
                                                            )}
                                                        </TableCell>
                                                        <TableCell>
                                                            {grade.grade ? (
                                                                <Badge variant="secondary">{grade.grade}</Badge>
                                                            ) : (
                                                                <span className="text-muted-foreground">-</span>
                                                            )}
                                                        </TableCell>
                                                        <TableCell className="text-gray-900 dark:text-gray-100">{formatDate(grade.gradedAt || grade.createdAt)}</TableCell>
                                                    </TableRow>
                                                ))}
                                            </TableBody>
                                        </Table>
                                    </div>
                                )}
                            </CardContent>
                        </Card>
                    </TabsContent>

                    <TabsContent value="performance">
                        <Card className="border-none shadow-none bg-card">
                            <CardHeader className="pb-3">
                                <CardTitle className="text-lg text-gray-900 dark:text-gray-100 flex items-center gap-2">
                                    <BarChart3 className="w-5 h-5" /> Performance Comparison Over Years
                                </CardTitle>
                            </CardHeader>
                            <CardContent>
                                <div className="text-center py-12 text-muted-foreground">
                                    <BarChart3 className="w-12 h-12 mx-auto mb-4 opacity-50" />
                                    <p>Performance comparison data will be displayed here</p>
                                    <p className="text-sm mt-2">This feature shows academic performance trends across multiple academic years</p>
                                </div>
                            </CardContent>
                        </Card>
                    </TabsContent>
                </Tabs>
            </TabsContent>

            {/* Documents Tab */}
            <TabsContent value="documents">
                <Card className="border-none shadow-none bg-card">
                    <CardHeader className="flex items-center justify-between pb-3">
                        <CardTitle className="text-lg text-gray-900 dark:text-gray-100 flex items-center gap-2">
                            <FileText className="w-5 h-5" /> Student Documents
                        </CardTitle>
                        <div className="relative">
                            <input
                                id="general-file-input"
                                type="file"
                                accept=".pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.zip,image/*"
                                className="hidden"
                                onChange={async (e) => {
                                    const file = e.target.files?.[0];
                                    if (!file) return;

                                    setUploadingFile("general");
                                    try {
                                        const result = await uploadAdmissionFile(studentId, file);
                                        if (result.success) {
                                            toastSuccess("Document uploaded successfully");
                                            // Refresh student data
                                            const updatedData = await getStudentDetails(studentId);
                                            setStudent(updatedData);
                                        } else {
                                            toastError(result.error || "Failed to upload document");
                                        }
                                    } catch (error) {
                                        console.error("Error uploading document:", error);
                                        toastError("Failed to upload document");
                                    } finally {
                                        setUploadingFile(null);
                                        // Reset file input
                                        const input = document.getElementById("general-file-input") as HTMLInputElement;
                                        if (input) input.value = "";
                                    }
                                }}
                            />
                            <Button 
                                variant="outline" 
                                size="sm"
                                onClick={() => {
                                    const input = document.getElementById("general-file-input") as HTMLInputElement;
                                    input?.click();
                                }}
                                disabled={uploadingFile === "general"}
                            >
                                {uploadingFile === "general" ? (
                                    <>
                                        <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                                        Uploading...
                                    </>
                                ) : (
                                    <>
                                        <Upload className="w-4 h-4 mr-2" />
                            Upload Document
                                    </>
                                )}
                        </Button>
                        </div>
                    </CardHeader>
                    <CardContent className="pt-0">
                        <div className="space-y-3">
                            {/* Required Documents List */}
                                            <div>
                                <h3 className="text-sm font-semibold text-gray-900 dark:text-gray-100 mb-2">Required Documents</h3>
                                <div className="space-y-1.5">
                                    {[
                                        { name: "Birth Certificate", required: true, type: DocumentType.BIRTH_CERTIFICATE },
                                        { name: "Aadhar Card of the Child", required: true, type: DocumentType.AADHAR_CHILD },
                                        { name: "Aadhar Card of the Father", required: true, type: DocumentType.AADHAR_FATHER },
                                        { name: "Aadhar Card of the Mother", required: true, type: DocumentType.AADHAR_MOTHER },
                                        { name: "Address Proof", required: false, type: DocumentType.ADDRESS_PROOF },
                                        { name: "Immunization Report (Applicable only for Nursery – PPII)", required: false, type: DocumentType.IMMUNIZATION_REPORT },
                                        { name: "Transfer Certificate", required: false, type: DocumentType.TRANSFER_CERTIFICATE },
                                        { name: "Previous class report card", required: false, type: DocumentType.PREVIOUS_REPORT_CARD },
                                    ].map((docType, index) => {
                                        const docKey = `doc-${index}`;
                                        // Match uploaded files by documentType
                                        const matchedFile = student.admissionFiles?.find((file) => {
                                            return file.documentType === docType.type;
                                        });

                                        const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>, docKey: string) => {
                                            const file = e.target.files?.[0];
                                            if (file) {
                                                setFileInputs(prev => ({ ...prev, [docKey]: file }));
                                            }
                                        };

                                        const handleUpload = async (docKey: string, docTypeName: string) => {
                                            const file = fileInputs[docKey];
                                            if (!file) {
                                                toastError("Please select a file first");
                                                return;
                                            }

                                            setUploadingFile(docKey);
                                            try {
                                                const result = await uploadAdmissionFile(studentId, file, docType.type);
                                                if (result.success) {
                                                    toastSuccess(`${docTypeName} uploaded successfully`);
                                                    // Refresh student data
                                                    const updatedData = await getStudentDetails(studentId);
                                                    setStudent(updatedData);
                                                    // Clear file input
                                                    setFileInputs(prev => {
                                                        const newState = { ...prev };
                                                        delete newState[docKey];
                                                        return newState;
                                                    });
                                                    // Reset file input element
                                                    const input = document.getElementById(`file-input-${docKey}`) as HTMLInputElement;
                                                    if (input) input.value = "";
                                                } else {
                                                    toastError(result.error || "Failed to upload document");
                                                }
                                            } catch (error) {
                                                console.error("Error uploading document:", error);
                                                toastError("Failed to upload document");
                                            } finally {
                                                setUploadingFile(null);
                                            }
                                        };

                                        const handleDelete = async (fileId: string, docTypeName: string) => {
                                            if (!confirm(`Are you sure you want to delete ${docTypeName}?`)) {
                                                return;
                                            }

                                            setUploadingFile(docKey);
                                            try {
                                                const result = await deleteAdmissionFile(studentId, fileId);
                                                if (result.success) {
                                                    toastSuccess(`${docTypeName} deleted successfully`);
                                                    // Refresh student data
                                                    const updatedData = await getStudentDetails(studentId);
                                                    setStudent(updatedData);
                                                } else {
                                                    toastError(result.error || "Failed to delete document");
                                                }
                                            } catch (error) {
                                                console.error("Error deleting document:", error);
                                                toastError("Failed to delete document");
                                            } finally {
                                                setUploadingFile(null);
                                            }
                                        };

                                        return (
                                            <div
                                                key={index}
                                                className={`flex items-center justify-between p-2 border rounded-lg transition-colors ${
                                                    matchedFile
                                                        ? "bg-green-50 dark:bg-green-950/20 border-green-200 dark:border-green-900"
                                                        : "bg-card border-border"
                                                }`}
                                            >
                                                <div className="flex items-center gap-3 flex-1">
                                                    {matchedFile ? (
                                                        <CheckCircle2 className="w-5 h-5 text-green-600 dark:text-green-400 flex-shrink-0" />
                                                    ) : (
                                                        <XCircle className="w-5 h-5 text-gray-400 dark:text-gray-600 flex-shrink-0" />
                                                    )}
                                                    <div className="flex-1 min-w-0">
                                                        <p className="font-medium text-gray-900 dark:text-gray-100 text-sm">
                                                            {docType.name}
                                                            {docType.required && (
                                                                <span className="text-red-500 ml-1">*</span>
                                                            )}
                                                        </p>
                                                        {matchedFile && (
                                                            <p className="text-xs text-muted-foreground mt-0.5">
                                                                Uploaded: {matchedFile.name} • {(matchedFile.size / 1024).toFixed(2)} KB
                                                            </p>
                                                        )}
                                                        {fileInputs[docKey] && !matchedFile && (
                                                            <p className="text-xs text-gray-700 dark:text-gray-300 mt-0.5">
                                                                Selected: {fileInputs[docKey].name}
                                                            </p>
                                                        )}
                                            </div>
                                        </div>
                                                <div className="flex items-center gap-2 ml-4">
                                                    {matchedFile ? (
                                                        <>
                                                            <Button
                                                                variant="ghost"
                                                                size="icon"
                                                                onClick={async () => {
                                                                    try {
                                                                        const response = await fetch(`/api/students/${studentId}/documents/${matchedFile.id}`);
                                                                        if (!response.ok) {
                                                                            throw new Error("Failed to download document");
                                                                        }
                                                                        const blob = await response.blob();
                                                                        const url = window.URL.createObjectURL(blob);
                                                                        const link = document.createElement("a");
                                                                        link.href = url;
                                                                        link.download = matchedFile.name;
                                                                        document.body.appendChild(link);
                                                                        link.click();
                                                                        document.body.removeChild(link);
                                                                        window.URL.revokeObjectURL(url);
                                                                        toastSuccess("Document downloaded successfully");
                                                                    } catch (error) {
                                                                        console.error("Error downloading document:", error);
                                                                        toastError("Failed to download document");
                                                                    }
                                                                }}
                                                                className="h-8 w-8"
                                                                title="Download"
                                                            >
                                                                <Download className="w-4 h-4" />
                                            </Button>
                                                            <Button
                                                                variant="ghost"
                                                                size="icon"
                                                                onClick={() => handleDelete(matchedFile.id, docType.name)}
                                                                disabled={uploadingFile === docKey}
                                                                className="h-8 w-8 text-red-600 hover:text-red-700 hover:bg-red-50 dark:hover:bg-red-950/20"
                                                                title="Delete"
                                                            >
                                                                <Trash2 className="w-4 h-4" />
                                                            </Button>
                                                        </>
                                                    ) : (
                                                        <>
                                                            <input
                                                                id={`file-input-${docKey}`}
                                                                type="file"
                                                                accept=".pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.zip,image/*"
                                                                className="hidden"
                                                                onChange={(e) => handleFileSelect(e, docKey)}
                                                            />
                                                            <Button
                                                                variant="outline"
                                                                size="sm"
                                                                onClick={() => {
                                                                    const input = document.getElementById(`file-input-${docKey}`) as HTMLInputElement;
                                                                    input?.click();
                                                                }}
                                                                disabled={uploadingFile === docKey}
                                                                className="h-8"
                                                            >
                                                                {uploadingFile === docKey ? (
                                                                    <>
                                                                        <Loader2 className="w-3 h-3 mr-1 animate-spin" />
                                                                        Uploading...
                                                                    </>
                                                                ) : (
                                                                    "Upload"
                                                                )}
                                                            </Button>
                                                            {fileInputs[docKey] && (
                                                                <Button
                                                                    variant="secondary"
                                                                    size="sm"
                                                                    onClick={() => handleUpload(docKey, docType.name)}
                                                                    disabled={uploadingFile === docKey}
                                                                    className="h-8"
                                                                >
                                                                    {uploadingFile === docKey ? (
                                                                        <>
                                                                            <Loader2 className="w-3 h-3 mr-1 animate-spin" />
                                                                            Uploading...
                                                                        </>
                                                                    ) : (
                                                                        <>
                                                                            <Upload className="w-3 h-3 mr-1" />
                                                                            Submit
                                                                        </>
                                                                    )}
                                                                </Button>
                                                            )}
                                                        </>
                                                    )}
                                                </div>
                                            </div>
                                        );
                                    })}
                                </div>
                            </div>

                            {/* All Uploaded Documents */}
                            {student.admissionFiles && student.admissionFiles.length > 0 && (
                                <div className="mt-4 pt-4 border-t border-gray-200 dark:border-gray-800">
                                    <h3 className="text-sm font-semibold text-gray-900 dark:text-gray-100 mb-2">All Uploaded Documents</h3>
                                    <div className="space-y-1.5">
                                        {student.admissionFiles.map((file) => (
                                            <div
                                                key={file.id}
                                                className="flex items-center justify-between p-2 border border-border rounded-lg hover:bg-muted/50 transition-colors bg-card"
                                            >
                                                <div className="flex items-center gap-3 flex-1 min-w-0">
                                                    <FileText className="w-5 h-5 text-muted-foreground flex-shrink-0" />
                                                    <div className="flex-1 min-w-0">
                                                        <p className="font-medium text-gray-900 dark:text-gray-100 text-sm truncate">
                                                            {file.name}
                                                        </p>
                                                        <p className="text-xs text-muted-foreground">
                                                            {(file.size / 1024).toFixed(2)} KB • {formatDate(file.createdAt)}
                                                        </p>
                                                    </div>
                                                </div>
                                                <div className="flex items-center gap-2 ml-4">
                                                    <Button
                                                        variant="ghost"
                                                        size="icon"
                                                        onClick={async () => {
                                                            try {
                                                                const response = await fetch(`/api/students/${studentId}/documents/${file.id}`);
                                                                if (!response.ok) {
                                                                    throw new Error("Failed to download document");
                                                                }
                                                                const blob = await response.blob();
                                                                const url = window.URL.createObjectURL(blob);
                                                                const link = document.createElement("a");
                                                                link.href = url;
                                                                link.download = file.name;
                                                                document.body.appendChild(link);
                                                                link.click();
                                                                document.body.removeChild(link);
                                                                window.URL.revokeObjectURL(url);
                                                                toastSuccess("Document downloaded successfully");
                                                            } catch (error) {
                                                                console.error("Error downloading document:", error);
                                                                toastError("Failed to download document");
                                                            }
                                                        }}
                                                        className="h-8 w-8"
                                                    >
                                                <Download className="w-4 h-4" />
                                            </Button>
                                        </div>
                                    </div>
                                ))}
                            </div>
                            </div>
                        )}
                        </div>
                    </CardContent>
                </Card>
            </TabsContent>

            {/* Certificates Tab */}
            <TabsContent value="certificates" className="space-y-4">
                {/* Transfer Certificate Generator */}
                <TransferCertificateGenerator student={student} />
                
                {/* Bonafide Certificate Generator */}
                <BonafideCertificateGenerator student={student} />
                
                {/* Character Certificate */}
                <CharacterCertificate student={student} />
                
                {/* Fee Certificate */}
                <FeeCertificate 
                    student={student} 
                    feeData={financeData ? {
                        components: financeData.fees.map((fee: any) => ({
                            name: fee.category.replace(/_/g, " "),
                            amount: fee.paidAmount,
                        })),
                        totalAmount: financeData.summary.totalPaid,
                        financialYear: student.academicYear || undefined,
                    } : undefined}
                />
                
                {/* ID Card Generator */}
                <IDCardGenerator student={student} />
                
                {/* Migration Certificate */}
                <MigrationCertificate student={student} />
            </TabsContent>

            {/* Concerns Tab */}
            <TabsContent value="concerns" className="space-y-6">
                <Card className="border-none shadow-none bg-card">
                    <CardHeader className="flex flex-row items-center justify-between">
                        <CardTitle className="text-lg text-gray-900 dark:text-gray-100 flex items-center gap-2">
                            <Ticket className="w-5 h-5" /> Issues & Tickets
                        </CardTitle>
                        <Button size="sm">
                            <Ticket className="w-4 h-4 mr-2" />
                            Create Ticket
                        </Button>
                    </CardHeader>
                    <CardContent>
                        {loadingTickets ? (
                            <div className="flex items-center justify-center py-12">
                                <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
                            </div>
                        ) : tickets.length === 0 ? (
                            <div className="text-center py-12 text-muted-foreground">
                                <Ticket className="w-12 h-12 mx-auto mb-4 opacity-50" />
                                <p>No concerns or tickets found</p>
                            </div>
                        ) : (
                            <div className="space-y-4">
                                {tickets.map((ticket) => (
                                    <Card 
                                        key={ticket.id} 
                                        className="border-l-4 border-l-border bg-card cursor-pointer transition-shadow"
                                        onClick={() => handleTicketClick(ticket)}
                                    >
                                        <CardContent className="p-4">
                                            <div className="flex items-start justify-between">
                                                <div className="flex-1">
                                                    <div className="flex items-center gap-2 mb-2">
                                                        <h3 className="font-semibold text-gray-900 dark:text-gray-100">{ticket.title}</h3>
                                                        <Badge variant={
                                                            ticket.status === "RESOLVED" ? "default" :
                                                            ticket.status === "IN_PROGRESS" ? "secondary" : "destructive"
                                                        }>
                                                            {ticket.status}
                                                        </Badge>
                                                        <Badge variant="outline">{ticket.type.replace(/_/g, " ")}</Badge>
                                                    </div>
                                                    <p className="text-sm text-muted-foreground mb-2">{ticket.description}</p>
                                                    <div className="flex items-center gap-4 text-xs text-muted-foreground">
                                                        <span>Created: {formatDate(ticket.createdAt)}</span>
                                                        {ticket.assignedTo && (
                                                            <span>Assigned to: {ticket.assignedTo.name}</span>
                                                        )}
                                                    </div>
                                                </div>
                                                <Button variant="ghost" size="icon" onClick={(e) => {
                                                    e.stopPropagation();
                                                    handleTicketClick(ticket);
                                                }}>
                                                    <Eye className="w-4 h-4" />
                                                </Button>
                                            </div>
                                        </CardContent>
                                    </Card>
                                ))}
                            </div>
                        )}
                    </CardContent>
                </Card>

                {/* History Table for All Tickets */}
                {tickets.length > 0 && (() => {
                    const allEvents: Array<{
                                        type: 'history' | 'comment' | 'created';
                                        data: any;
                                        date: Date;
                                        ticket: any;
                                    }> = [];

                    tickets.forEach((ticket) => {
                        // Add creation event
                        allEvents.push({
                            type: 'created',
                            data: { ticket },
                            date: new Date(ticket.createdAt),
                            ticket,
                        });

                        // Add history events
                        if (ticket.history && Array.isArray(ticket.history)) {
                            ticket.history.forEach((h: any) => {
                                allEvents.push({
                                    type: 'history',
                                    data: h,
                                    date: new Date(h.createdAt),
                                    ticket,
                                });
                            });
                        }

                        // Add comment events
                        if (ticket.comments && Array.isArray(ticket.comments)) {
                            ticket.comments.forEach((c: any) => {
                                allEvents.push({
                                    type: 'comment',
                                    data: c,
                                    date: new Date(c.createdAt),
                                    ticket,
                                });
                            });
                        }
                    });

                    // Sort by date (newest first)
                    allEvents.sort((a, b) => b.date.getTime() - a.date.getTime());

                    return (
                        <Card className="border-none">
                            <CardHeader>
                                <CardTitle className="text-lg text-gray-900 dark:text-gray-100 flex items-center gap-2">
                                    <Clock className="w-5 h-5" /> Ticket History
                                </CardTitle>
                                <CardDescription>Complete history of all ticket activities, status changes, and comments</CardDescription>
                            </CardHeader>
                            <CardContent>
                                {allEvents.length === 0 ? (
                                    <div className="text-center py-12 text-muted-foreground">
                                        <Clock className="w-12 h-12 mx-auto mb-4 opacity-50" />
                                        <p>No history available</p>
                                    </div>
                                ) : (
                                    <div className="overflow-x-auto">
                                        <Table>
                                            <TableHeader>
                                                <TableRow className="bg-muted hover:bg-muted">
                                                    <TableHead className="text-gray-900 dark:text-gray-100">Date & Time</TableHead>
                                                    <TableHead className="text-gray-900 dark:text-gray-100">Ticket</TableHead>
                                                    <TableHead className="text-gray-900 dark:text-gray-100">Action</TableHead>
                                                    <TableHead className="text-gray-900 dark:text-gray-100">Status</TableHead>
                                                    <TableHead className="text-gray-900 dark:text-gray-100">Description</TableHead>
                                                    <TableHead className="text-gray-900 dark:text-gray-100">Changed By</TableHead>
                                                </TableRow>
                                            </TableHeader>
                                            <TableBody>
                                                {allEvents.map((event, idx) => {
                                                    let action = '';
                                                    let status = event.ticket.status;
                                                    let description = '';
                                                    let changedBy = '';

                                                    if (event.type === 'created') {
                                                        action = 'Ticket Created';
                                                        status = event.ticket.status;
                                                        description = event.ticket.description || 'No description';
                                                        changedBy = 'Student';
                                                    } else if (event.type === 'history') {
                                                        action = 'Status Updated';
                                                        status = event.data.status;
                                                        description = event.data.description || `Status changed to ${event.data.status}`;
                                                        changedBy = event.data.changedBy?.name || 'System';
                                                    } else if (event.type === 'comment') {
                                                        action = 'Comment Added';
                                                        status = event.ticket.status;
                                                        description = event.data.content;
                                                        changedBy = event.data.createdByStaff?.name || 
                                                                   event.data.createdByStudent?.name || 
                                                                   'Unknown';
                                                    }

                                                    return (
                                                        <TableRow key={`${event.ticket.id}-${event.type}-${idx}`}>
                                                            <TableCell className="text-gray-900 dark:text-gray-100">
                                                                {formatDate(event.date.toISOString())}
                                                            </TableCell>
                                                            <TableCell className="font-medium text-gray-900 dark:text-gray-100">
                                                                {event.ticket.title}
                                                            </TableCell>
                                                            <TableCell className="text-gray-900 dark:text-gray-100">
                                                                {action}
                                                            </TableCell>
                                                            <TableCell>
                                                                <Badge variant={
                                                                    status === "RESOLVED" ? "default" :
                                                                    status === "IN_PROGRESS" ? "secondary" : "destructive"
                                                                }>
                                                                    {status}
                                                                </Badge>
                                                            </TableCell>
                                                            <TableCell className="text-gray-900 dark:text-gray-100 max-w-md">
                                                                <p className="truncate" title={description}>{description}</p>
                                                            </TableCell>
                                                            <TableCell className="text-gray-900 dark:text-gray-100">
                                                                {changedBy}
                                                            </TableCell>
                                                        </TableRow>
                                                    );
                                                })}
                                            </TableBody>
                                        </Table>
                                    </div>
                                )}
                            </CardContent>
                        </Card>
                    );
                })()}
            </TabsContent>

            {/* Access Restrictions Tab */}
            <TabsContent value="access">
                <Card className="border-none shadow-none bg-card">
                    <CardHeader>
                        <CardTitle className="text-lg text-gray-900 dark:text-gray-100 flex items-center gap-2">
                            <Lock className="w-5 h-5" /> Access Restrictions
                        </CardTitle>
                    </CardHeader>
                    <CardContent>
                        <div className="space-y-4">
                            {/* Login Access Status */}
                            <div className="p-4 border border-border rounded-lg bg-card">
                                <div className="flex items-center justify-between mb-3">
                                    <div className="flex items-center gap-3">
                                        <Lock className="w-5 h-5 text-muted-foreground" />
                                        <div>
                                            <p className="font-medium text-gray-900 dark:text-gray-100">Login Access</p>
                                            <p className="text-sm text-muted-foreground">
                                                {student.userAccount 
                                                  ? `User account: ${student.userAccount.email}`
                                                  : "No user account linked"}
                                            </p>
                                        </div>
                                    </div>
                                    {student.userAccount && (
                                      <Badge variant={
                                        student.userAccount.status === "ACTIVE" ? "default" : "destructive"
                                      }>
                                        {student.userAccount.status === "ACTIVE" ? "Enabled" : 
                                         student.userAccount.status === "INACTIVE" ? "Disabled" : "Suspended"}
                                      </Badge>
                                    )}
                                </div>
                                {student.userAccount ? (
                                  <div className="flex gap-2 mt-3">
                                    {student.userAccount.status === "ACTIVE" ? (
                                      <Button
                                        variant="outline"
                                        size="sm"
                                        onClick={() => handleAccessAction("disable_login")}
                                        disabled={updatingAccess}
                                        className="flex-1"
                                      >
                                        <Power className="mr-2 h-4 w-4" />
                                        Disable Login
                                      </Button>
                                    ) : (
                                      <Button
                                        variant="secondary"
                                        size="sm"
                                        onClick={() => handleAccessAction("enable_login")}
                                        disabled={updatingAccess}
                                        className="flex-1"
                                      >
                                        <Power className="mr-2 h-4 w-4" />
                                        Enable Login
                                      </Button>
                                    )}
                                  </div>
                                ) : (
                                  <div className="mt-3 p-3 bg-muted/50 border border-border rounded-lg">
                                    <div className="flex items-start gap-3">
                                      <AlertCircle className="w-5 h-5 text-gray-500 dark:text-gray-400 mt-0.5 flex-shrink-0" />
                                      <div>
                                        <p className="text-sm font-medium text-gray-700 dark:text-gray-300">
                                          No Login Account
                                        </p>
                                        <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                                          Student login accounts are provisioned by the platform. Contact your account manager to enable mobile app access for this student.
                                        </p>
                                      </div>
                                    </div>
                                  </div>
                                )}
                            </div>

                            {/* Account Suspension Status */}
                            <div className="p-4 border border-border rounded-lg bg-card">
                                <div className="flex items-center justify-between mb-3">
                                    <div className="flex items-center gap-3">
                                        <AlertCircle className="w-5 h-5 text-muted-foreground" />
                                        <div>
                                            <p className="font-medium text-gray-900 dark:text-gray-100">Account Status</p>
                                            <p className="text-sm text-muted-foreground">
                                                {student.suspendedAt 
                                                  ? `Suspended on ${formatDate(student.suspendedAt)}`
                                                  : student.status === "SUSPENDED"
                                                  ? "Account is suspended"
                                                  : "Account is active"}
                                            </p>
                                            {student.suspendedReason && (
                                              <p className="text-xs text-muted-foreground mt-1">
                                                Reason: {student.suspendedReason}
                                              </p>
                                            )}
                                        </div>
                                    </div>
                                    {(student.suspendedAt || student.status === "SUSPENDED") && (
                                      <Badge variant="destructive">Suspended</Badge>
                                    )}
                                </div>
                                <div className="flex gap-2 mt-3">
                                  {student.suspendedAt || student.status === "SUSPENDED" ? (
                                    <Button
                                      variant="default"
                                      size="sm"
                                      onClick={() => handleAccessAction("unsuspend_account")}
                                      disabled={updatingAccess}
                                      className="flex-1 bg-green-600 hover:bg-green-700"
                                    >
                                      <CheckCircle2 className="mr-2 h-4 w-4" />
                                      Unsuspend Account
                                    </Button>
                                  ) : (
                                    <Button
                                      variant="destructive"
                                      size="sm"
                                      onClick={() => handleAccessAction("suspend_account")}
                                      disabled={updatingAccess}
                                      className="flex-1"
                                    >
                                      <Ban className="mr-2 h-4 w-4" />
                                      Suspend Account
                                    </Button>
                                  )}
                                </div>
                            </div>

                            {/* Last Login */}
                            {student.userAccount && (
                              <div className="flex items-center justify-between p-4 border border-border rounded-lg bg-card">
                                <div className="flex items-center gap-3">
                                  <ShieldAlert className="w-5 h-5 text-muted-foreground" />
                                  <div>
                                    <p className="font-medium text-gray-900 dark:text-gray-100">Last Login</p>
                                    <p className="text-sm text-muted-foreground">
                                      {student.userAccount.lastLogin
                                        ? formatDate(student.userAccount.lastLogin) + " " + 
                                          new Date(student.userAccount.lastLogin).toLocaleTimeString("en-GB", {
                                            hour: "2-digit",
                                            minute: "2-digit"
                                          })
                                        : "Never logged in"}
                                    </p>
                                  </div>
                                </div>
                              </div>
                            )}
                        </div>
                    </CardContent>
                </Card>

                {/* Suspend Account Dialog */}
                <AlertDialog open={showSuspendDialog} onOpenChange={setShowSuspendDialog}>
                  <AlertDialogContent>
                    <AlertDialogHeader>
                      <AlertDialogTitle>Suspend Account</AlertDialogTitle>
                      <AlertDialogDescription>
                        Please provide a reason for suspending this student's account. This will disable their login access and mark their account as suspended.
                      </AlertDialogDescription>
                    </AlertDialogHeader>
                    <div className="space-y-4 py-4">
                      <div className="space-y-2">
                        <Label htmlFor="suspendReason">Reason for Suspension *</Label>
                        <Textarea
                          id="suspendReason"
                          value={suspendReason}
                          onChange={(e) => setSuspendReason(e.target.value)}
                          placeholder="Enter reason for suspension..."
                          rows={4}
                        />
                      </div>
                    </div>
                    <AlertDialogFooter>
                      <AlertDialogCancel onClick={() => {
                        setShowSuspendDialog(false);
                        setSuspendReason("");
                      }}>
                        Cancel
                      </AlertDialogCancel>
                      <AlertDialogAction
                        onClick={handleConfirmSuspend}
                        disabled={!suspendReason.trim() || updatingAccess}
                        className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                      >
                        {updatingAccess ? "Suspending..." : "Suspend Account"}
                      </AlertDialogAction>
                    </AlertDialogFooter>
                  </AlertDialogContent>
                </AlertDialog>
            </TabsContent>

            {/* Family Tab */}
            <TabsContent value="family">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {/* Siblings Section */}
                    {student.family && student.family.siblings && student.family.siblings.length > 0 && (
                        <Card className="md:col-span-2 border-border bg-muted/50 shadow-none">
                            <CardHeader>
                                <div className="flex items-center justify-between">
                                    <div className="flex items-center gap-2">
                                        <Users className="w-5 h-5 text-gray-700 dark:text-gray-300" />
                                        <CardTitle className="text-gray-900 dark:text-gray-100">
                                            Siblings ({student.family.siblings.length})
                                        </CardTitle>
                                    </div>
                                    {student.family.name && (
                                        <Badge variant="outline" className="bg-muted text-foreground border-border">
                                            {student.family.name}
                                        </Badge>
                                    )}
                                </div>
                                <CardDescription>Other children in the same family</CardDescription>
                            </CardHeader>
                            <CardContent>
                                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                                    {student.family.siblings.map((sibling: {
                                        id: string;
                                        firstName: string;
                                        lastName: string;
                                        dateOfBirth: string | null;
                                        gender: string;
                                        grade: string | null;
                                        section: string | null;
                                        pictures3Key: string | null;
                                    }) => (
                                        <div
                                            key={sibling.id}
                                            className="flex items-center gap-3 p-3 rounded-lg border border-border bg-card hover:border-border/80 transition-colors cursor-pointer"
                                            onClick={() => router.push(`/admin/students/${sibling.id}`)}
                                        >
                                            <Avatar className="h-12 w-12">
                                                <AvatarFallback className="bg-gray-700 dark:bg-gray-600 text-white font-bold">
                                                    {sibling.firstName.charAt(0)}{sibling.lastName.charAt(0)}
                                                </AvatarFallback>
                                            </Avatar>
                                            <div className="flex-1 min-w-0">
                                                <p className="font-medium text-gray-900 dark:text-gray-100 truncate">
                                                    {sibling.firstName} {sibling.lastName}
                                                </p>
                                                <p className="text-sm text-muted-foreground">
                                                    {sibling.grade ? `${sibling.grade}${sibling.section ? ` - ${sibling.section}` : ''}` : 'Not enrolled'}
                                                </p>
                                                <p className="text-xs text-muted-foreground">
                                                    {sibling.gender} • {sibling.dateOfBirth ? formatDate(sibling.dateOfBirth) : 'DOB not set'}
                                                </p>
                                            </div>
                                            <ArrowLeft className="w-4 h-4 text-muted-foreground rotate-180" />
                                        </div>
                                    ))}
                                </div>
                            </CardContent>
                        </Card>
                    )}

                    <Card className="border-none shadow-none bg-card">
                        <CardHeader>
                            <CardTitle className="text-gray-900 dark:text-gray-100">Father's Details</CardTitle>
                            <CardDescription>Primary contact information</CardDescription>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            <DataField label="Full Name" value={student.fatherName} icon={User} />
                            <DataField label="Phone Number" value={student.fatherPhoneNumber} icon={Phone} isLink />
                            <DataField label="Email Address" value={student.fatherEmail} icon={Mail} isLink />
                            <DataField label="Occupation" value={student.fatherOccupation} />
                            <DataField label="Qualification" value={student.fatherQualification} />
                        </CardContent>
                    </Card>

                    <Card className="border-none shadow-none bg-card">
                        <CardHeader>
                            <CardTitle className="text-gray-900 dark:text-gray-100">Mother's Details</CardTitle>
                            <CardDescription>Secondary contact information</CardDescription>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            <DataField label="Full Name" value={student.motherName} icon={User} />
                            <DataField label="Phone Number" value={student.motherPhoneNumber} icon={Phone} isLink />
                            <DataField label="Email Address" value={student.motherEmail} icon={Mail} isLink />
                            <DataField label="Occupation" value={student.motherOccupation} />
                            <DataField label="Qualification" value={student.motherQualification} />
                        </CardContent>
                    </Card>

                    <Card className="md:col-span-2 border-orange-200 dark:border-orange-900 bg-orange-50/50 dark:bg-orange-950/30 shadow-none">
                        <CardHeader>
                            <div className="flex items-center gap-2">
                                <ShieldAlert className="w-5 h-5 text-orange-600 dark:text-orange-400" />
                                <CardTitle className="text-orange-900 dark:text-orange-100">Emergency Contact</CardTitle>
                            </div>
                        </CardHeader>
                        <CardContent>
                            <div className="flex items-center gap-4">
                                <div className="p-3 bg-card rounded-full border border-border">
                                    <Phone className="w-5 h-5 text-orange-600 dark:text-orange-400" />
                                </div>
                                <div>
                                    <p className="text-xs text-muted-foreground uppercase">Emergency Number</p>
                                    <p className="text-lg font-bold text-gray-900 dark:text-gray-100">{student.guardianPhoneNumber || "Not provided"}</p>
                                    {student.guardianName && (
                                        <p className="text-sm text-muted-foreground mt-1">Guardian: {student.guardianName}</p>
                                    )}
                                </div>
                            </div>
                        </CardContent>
                    </Card>
                </div>
            </TabsContent>

            {/* Transport Tab */}
            <TabsContent value="transport">
                <Card className="border-none shadow-none bg-card">
                    <CardHeader>
                        <CardTitle className="text-lg text-gray-900 dark:text-gray-100 flex items-center gap-2">
                            <Bus className="w-5 h-5" /> Transport Configuration
                        </CardTitle>
                    </CardHeader>
                    <CardContent>
                        {student.requiresSchoolTransport ? (
                            <div className="grid gap-6">
                                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                                    <div className="p-4 rounded-lg border border-border bg-muted/20 flex flex-col items-center text-center gap-2">
                                        <Bus className="w-8 h-8 text-gray-700 dark:text-gray-300 mb-2" />
                                        <p className="text-sm text-muted-foreground">Vehicle Number</p>
                                        <p className="font-bold text-lg text-gray-900 dark:text-gray-100">{student.transportRoute?.vehicleNumber || "Pending"}</p>
                                    </div>
                                    <div className="p-4 rounded-lg border border-border bg-muted/20 flex flex-col items-center text-center gap-2">
                                        <MapPin className="w-8 h-8 text-green-600 dark:text-green-400 mb-2" />
                                        <p className="text-sm text-muted-foreground">Route Name</p>
                                        <p className="font-bold text-lg text-gray-900 dark:text-gray-100">{student.transportRouteStop?.routeName || "Pending"}</p>
                                    </div>
                                    <div className="p-4 rounded-lg border border-border bg-muted/20 flex flex-col items-center text-center gap-2">
                                        <Home className="w-8 h-8 text-gray-700 dark:text-gray-300 mb-2" />
                                        <p className="text-sm text-muted-foreground">Stop Name</p>
                                        <p className="font-bold text-lg text-gray-900 dark:text-gray-100">{student.transportRouteStop?.stopName || "Pending"}</p>
                                    </div>
                                </div>
                                
                                <Separator />
                                
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                                    <div>
                                        <h4 className="font-medium mb-4 flex items-center gap-2 text-gray-900 dark:text-gray-100">
                                            <div className="w-2 h-2 rounded-full bg-green-500" /> Pickup Details
                                        </h4>
                                        <div className="pl-4 border-l-2 border-muted dark:border-gray-700 space-y-2">
                                            <p className="text-sm text-gray-900 dark:text-gray-100"><strong>Route:</strong> {student.transportRouteStop?.routeName}</p>
                                            <p className="text-sm text-gray-900 dark:text-gray-100"><strong>Stop:</strong> {student.transportRouteStop?.stopName}</p>
                                        </div>
                                    </div>
                                    <div>
                                        <h4 className="font-medium mb-4 flex items-center gap-2 text-gray-900 dark:text-gray-100">
                                            <div className="w-2 h-2 rounded-full bg-red-500" /> Drop-off Details
                                        </h4>
                                        <div className="pl-4 border-l-2 border-muted dark:border-gray-700 space-y-2">
                                            <p className="text-sm text-gray-900 dark:text-gray-100"><strong>Route:</strong> {student.transportRouteStop?.routeName}</p>
                                            <p className="text-sm text-gray-900 dark:text-gray-100"><strong>Stop:</strong> {student.transportRouteStop?.stopName}</p>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        ) : (
                            <div className="text-center py-12">
                                <div className="inline-flex h-12 w-12 items-center justify-center rounded-full bg-muted mb-4">
                                    <Bus className="h-6 w-6 text-muted-foreground" />
                                </div>
                                <h3 className="text-lg font-medium text-gray-900 dark:text-gray-100">No Transport Assigned</h3>
                                <p className="text-muted-foreground mt-1">This student is marked as a Day Scholar.</p>
                            </div>
                        )}
                    </CardContent>
                </Card>
            </TabsContent>

            {/* Tab: Edit */}
            <TabsContent value="edit" className="animate-in fade-in-50 duration-300">
              <Card className="border-none shadow-sm bg-card">
                <CardHeader className="flex flex-row items-center justify-between">
                  <div>
                    <CardTitle className="text-lg text-gray-900 dark:text-gray-100">Edit Student Profile</CardTitle>
                    <CardDescription>Update student information and details</CardDescription>
                  </div>
                  <div className="flex items-center gap-2">
                    <Button
                      variant="outline"
                      onClick={() => {
                        setEditFormData(student ? { ...student } : null);
                      }}
                    >
                      Reset
                    </Button>
                    <Button onClick={handleSaveEdit} disabled={saving || !editFormData}>
                      {saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                      Save Changes
                    </Button>
                  </div>
                </CardHeader>
                <CardContent>
                  {editFormData ? (
                    <EditStudentForm
                      formData={editFormData}
                      onChange={setEditFormData}
                      pictureFile={pictureFile}
                      picturePreview={picturePreview}
                      onPictureChange={(file: File | null, preview: string | null) => {
                        setPictureFile(file);
                        setPicturePreview(preview);
                      }}
                      currentPictureUrl={pictureUrl}
                    />
                  ) : (
                    <div className="text-center py-12 text-muted-foreground">
                      <User className="w-12 h-12 mx-auto mb-4 opacity-50" />
                      <p>Loading form data...</p>
                    </div>
                  )}
                </CardContent>
              </Card>
            </TabsContent>

        </Tabs>
      </main>

      {/* Ticket Detail Sheet */}
      {selectedTicket && (
        <TicketDetailSheet
          ticket={selectedTicket}
          open={sheetOpen}
          onOpenChange={setSheetOpen}
          onUpdate={handleUpdateTicket}
          onAddComment={handleAddComment}
          onRefresh={fetchTickets}
          staffMembers={staffMembers}
          student={student}
        />
      )}
    </div>
  );
}

// Edit Student Form Component
interface EditStudentFormProps {
  formData: Partial<StudentDetails>;
  onChange: (data: Partial<StudentDetails>) => void;
  pictureFile: File | null;
  picturePreview: string | null;
  onPictureChange: (file: File | null, preview: string | null) => void;
  currentPictureUrl: string | null;
}

function EditStudentForm({ formData, onChange, pictureFile, picturePreview, onPictureChange, currentPictureUrl }: EditStudentFormProps) {
  const updateField = (field: string, value: any) => {
    onChange({ ...formData, [field]: value });
  };

  const getInitials = (first: string, last: string) => `${first.charAt(0)}${last.charAt(0)}`.toUpperCase();

  const handlePictureUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      // Validate file type
      const validTypes = ["image/jpeg", "image/jpg", "image/png", "image/gif", "image/webp"];
      if (!validTypes.includes(file.type)) {
        toastError("Please select a valid image file (JPG, PNG, GIF, or WEBP)");
        return;
      }

      // Validate file size (10MB max)
      const maxSize = 10 * 1024 * 1024; // 10MB
      if (file.size > maxSize) {
        toastError("Image size must be less than 10MB");
        return;
      }

      // Create preview
      const reader = new FileReader();
      reader.onloadend = () => {
        onPictureChange(file, reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  return (
    <div className="space-y-6">
      <Tabs defaultValue="personal" className="w-full">
        <TabsList className="grid w-full grid-cols-4 bg-muted/50">
          <TabsTrigger value="personal">Personal</TabsTrigger>
          <TabsTrigger value="academic">Academic</TabsTrigger>
          <TabsTrigger value="family">Family</TabsTrigger>
          <TabsTrigger value="contact">Contact</TabsTrigger>
        </TabsList>

        {/* Personal Information Tab */}
        <TabsContent value="personal" className="space-y-6 mt-6">
          <Card className="border-none shadow-sm bg-card">
            <CardHeader>
              <CardTitle className="text-base text-gray-900 dark:text-gray-100">Personal Information</CardTitle>
            </CardHeader>
            <CardContent>
              {/* Student Picture Upload */}
              <div className="mb-6 pb-6 border-b border-gray-200 dark:border-gray-700">
                <Label className="text-sm font-medium text-gray-900 dark:text-gray-100 mb-3 block">
                  Student Photo
                </Label>
                <div className="flex items-center gap-4">
                  <Avatar className="h-24 w-24 border-2 border-gray-200 dark:border-gray-700">
                    <AvatarImage src={picturePreview || currentPictureUrl || undefined} />
                    <AvatarFallback className="text-xl font-bold bg-gray-700 dark:bg-gray-600 text-white">
                      {getInitials(formData.firstName || "", formData.lastName || "")}
                    </AvatarFallback>
                  </Avatar>
                  <div className="flex-1">
                    <Input
                      type="file"
                      accept="image/*"
                      onChange={handlePictureUpload}
                      className="cursor-pointer"
                    />
                    <p className="mt-1 text-xs text-muted-foreground">
                      Max size: 10MB. Accepted formats: JPG, PNG, GIF, WEBP
                    </p>
                    {pictureFile && (
                      <p className="mt-1 text-xs text-green-600 dark:text-green-400">
                        New picture selected: {pictureFile.name}
                      </p>
                    )}
                  </div>
                </div>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-2">
              <Label htmlFor="firstName">First Name *</Label>
              <Input
                id="firstName"
                value={formData.firstName || ""}
                onChange={(e) => updateField("firstName", e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="middleName">Middle Name</Label>
              <Input
                id="middleName"
                value={formData.middleName || ""}
                onChange={(e) => updateField("middleName", e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="lastName">Last Name *</Label>
              <Input
                id="lastName"
                value={formData.lastName || ""}
                onChange={(e) => updateField("lastName", e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="dateOfBirth">Date of Birth *</Label>
              <Input
                id="dateOfBirth"
                type="date"
                value={formData.dateOfBirth ? new Date(formData.dateOfBirth).toISOString().split('T')[0] : ""}
                onChange={(e) => updateField("dateOfBirth", e.target.value ? new Date(e.target.value).toISOString() : null)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="gender">Gender *</Label>
              <Select
                value={formData.gender || ""}
                onValueChange={(value) => updateField("gender", value)}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select gender" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Male">Male</SelectItem>
                  <SelectItem value="Female">Female</SelectItem>
                  <SelectItem value="Other">Other</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="bloodGroup">Blood Group</Label>
              <Select
                value={formData.bloodGroup ? String(formData.bloodGroup) : ""}
                onValueChange={(value) => updateField("bloodGroup", value)}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select blood group" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="A+">A+</SelectItem>
                  <SelectItem value="A-">A-</SelectItem>
                  <SelectItem value="B+">B+</SelectItem>
                  <SelectItem value="B-">B-</SelectItem>
                  <SelectItem value="AB+">AB+</SelectItem>
                  <SelectItem value="AB-">AB-</SelectItem>
                  <SelectItem value="O+">O+</SelectItem>
                  <SelectItem value="O-">O-</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="aadhaarNumber">Aadhaar Number</Label>
              <Input
                id="aadhaarNumber"
                value={formData.aadhaarNumber || ""}
                onChange={(e) => updateField("aadhaarNumber", e.target.value)}
                maxLength={12}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="motherTongue">Mother Tongue</Label>
              <Input
                id="motherTongue"
                value={formData.motherTongue || ""}
                onChange={(e) => updateField("motherTongue", e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="nationality">Nationality</Label>
              <Input
                id="nationality"
                value={formData.nationality || ""}
                onChange={(e) => updateField("nationality", e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="category">Category</Label>
              <Select
                value={formData.category || ""}
                onValueChange={(value) => updateField("category", value)}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select category" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="None">None</SelectItem>
                  <SelectItem value="OBC">OBC</SelectItem>
                  <SelectItem value="OBC-II">OBC-II</SelectItem>
                  <SelectItem value="OC">OC</SelectItem>
                  <SelectItem value="SC-MALA">SC-MALA</SelectItem>
                  <SelectItem value="ST">ST</SelectItem>
                  <SelectItem value="BC">BC</SelectItem>
                  <SelectItem value="BC (IB)">BC (IB)</SelectItem>
                </SelectContent>
              </Select>
            </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Academic Information Tab */}
        <TabsContent value="academic" className="space-y-6 mt-6">
          <Card className="border-none shadow-sm bg-card">
            <CardHeader>
              <CardTitle className="text-base text-gray-900 dark:text-gray-100">Academic Information</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-2">
              <Label htmlFor="grade">Grade</Label>
              <Input
                id="grade"
                value={formData.grade || ""}
                onChange={(e) => updateField("grade", e.target.value)}
                disabled
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="section">Section</Label>
              <Input
                id="section"
                value={formData.section || ""}
                onChange={(e) => updateField("section", e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="rollNumber">Roll Number</Label>
              <Input
                id="rollNumber"
                value={formData.rollNumber || ""}
                onChange={(e) => updateField("rollNumber", e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="previousSchoolName">Previous School</Label>
              <Input
                id="previousSchoolName"
                value={formData.previousSchoolName || ""}
                onChange={(e) => updateField("previousSchoolName", e.target.value)}
              />
            </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Family Information Tab */}
        <TabsContent value="family" className="space-y-6 mt-6">
          <div className="space-y-6">
            <Card className="border-none shadow-sm bg-card">
              <CardHeader>
                <CardTitle className="text-base text-gray-900 dark:text-gray-100">Father's Information</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-2">
                  <Label htmlFor="fatherName">Father's Name</Label>
                  <Input
                    id="fatherName"
                    value={formData.fatherName || ""}
                    onChange={(e) => updateField("fatherName", e.target.value)}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="fatherPhoneNumber">Father's Phone</Label>
                  <Input
                    id="fatherPhoneNumber"
                    value={formData.fatherPhoneNumber || ""}
                    onChange={(e) => updateField("fatherPhoneNumber", e.target.value)}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="fatherEmail">Father's Email</Label>
                  <Input
                    id="fatherEmail"
                    type="email"
                    value={formData.fatherEmail || ""}
                    onChange={(e) => updateField("fatherEmail", e.target.value)}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="fatherOccupation">Father's Occupation</Label>
                  <Select
                    value={formData.fatherOccupation || ""}
                    onValueChange={(value) => updateField("fatherOccupation", value)}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select occupation" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Business">Business</SelectItem>
                      <SelectItem value="Service">Service</SelectItem>
                      <SelectItem value="Teaching">Teaching</SelectItem>
                      <SelectItem value="Self-employed">Self-employed</SelectItem>
                      <SelectItem value="Homemaker">Homemaker</SelectItem>
                      <SelectItem value="Retired">Retired</SelectItem>
                      <SelectItem value="Other">Other</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                </div>
              </CardContent>
            </Card>
            <Card className="border-none shadow-sm bg-card">
              <CardHeader>
                <CardTitle className="text-base text-gray-900 dark:text-gray-100">Mother's Information</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-2">
                  <Label htmlFor="motherName">Mother's Name</Label>
                  <Input
                    id="motherName"
                    value={formData.motherName || ""}
                    onChange={(e) => updateField("motherName", e.target.value)}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="motherPhoneNumber">Mother's Phone</Label>
                  <Input
                    id="motherPhoneNumber"
                    value={formData.motherPhoneNumber || ""}
                    onChange={(e) => updateField("motherPhoneNumber", e.target.value)}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="motherEmail">Mother's Email</Label>
                  <Input
                    id="motherEmail"
                    type="email"
                    value={formData.motherEmail || ""}
                    onChange={(e) => updateField("motherEmail", e.target.value)}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="motherOccupation">Mother's Occupation</Label>
                  <Select
                    value={formData.motherOccupation || ""}
                    onValueChange={(value) => updateField("motherOccupation", value)}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select occupation" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Business">Business</SelectItem>
                      <SelectItem value="Service">Service</SelectItem>
                      <SelectItem value="Teaching">Teaching</SelectItem>
                      <SelectItem value="Self-employed">Self-employed</SelectItem>
                      <SelectItem value="Homemaker">Homemaker</SelectItem>
                      <SelectItem value="Retired">Retired</SelectItem>
                      <SelectItem value="Other">Other</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                </div>
              </CardContent>
            </Card>
            <Card className="border-none shadow-sm bg-card">
              <CardHeader>
                <CardTitle className="text-base text-gray-900 dark:text-gray-100">Guardian Information</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-2">
                  <Label htmlFor="guardianName">Guardian Name</Label>
                  <Input
                    id="guardianName"
                    value={formData.guardianName || ""}
                    onChange={(e) => updateField("guardianName", e.target.value)}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="guardianPhoneNumber">Guardian Phone</Label>
                  <Input
                    id="guardianPhoneNumber"
                    value={formData.guardianPhoneNumber || ""}
                    onChange={(e) => updateField("guardianPhoneNumber", e.target.value)}
                  />
                </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* Contact Information Tab */}
        <TabsContent value="contact" className="space-y-6 mt-6">
          <Card className="border-none shadow-sm bg-card">
            <CardHeader>
              <CardTitle className="text-base text-gray-900 dark:text-gray-100">Contact Information</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 gap-6">
            <div className="space-y-2">
              <Label htmlFor="residentialAddress">Residential Address</Label>
              <Textarea
                id="residentialAddress"
                value={formData.residentialAddress || ""}
                onChange={(e) => updateField("residentialAddress", e.target.value)}
                rows={3}
              />
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="residentialPinCode">Pin Code</Label>
                <Input
                  id="residentialPinCode"
                  value={formData.residentialPinCode || ""}
                  onChange={(e) => updateField("residentialPinCode", e.target.value)}
                  maxLength={10}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="mobileNumber">Mobile Number</Label>
                <Input
                  id="mobileNumber"
                  value={formData.mobileNumber || ""}
                  onChange={(e) => updateField("mobileNumber", e.target.value)}
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="primaryEmail">Primary Email</Label>
              <Input
                id="primaryEmail"
                type="email"
                value={formData.primaryEmail || ""}
                onChange={(e) => updateField("primaryEmail", e.target.value)}
              />
            </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}

// Ticket Detail Sheet Component
interface TicketDetailSheetProps {
  ticket: any;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onUpdate: (ticketId: string, status: 'Open' | 'In Progress' | 'Resolved', assignedToId?: string | null) => Promise<void>;
  onAddComment: (ticketId: string, content: string) => Promise<boolean>;
  onRefresh: () => Promise<void>;
  staffMembers: any[];
  student: StudentDetails | null;
}

function TicketDetailSheet({
  ticket,
  open,
  onOpenChange,
  onUpdate,
  onAddComment,
  onRefresh,
  staffMembers,
  student,
}: TicketDetailSheetProps) {
  const [localStatus, setLocalStatus] = useState<'Open' | 'In Progress' | 'Resolved'>('Open');
  const [localAssignee, setLocalAssignee] = useState<string>('Unassigned');
  const [comment, setComment] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  // Map DB status to UI status
  const mapDbStatusToUIStatus = (status: string): 'Open' | 'In Progress' | 'Resolved' => {
    if (status === 'RESOLVED') return 'Resolved';
    if (status === 'IN_PROGRESS') return 'In Progress';
    return 'Open';
  };

  // Build timeline
  const buildTimeline = () => {
    const allEvents: Array<{ type: 'history' | 'comment' | 'created'; data: any; date: Date }> = [];

    // Add creation event
    allEvents.push({
      type: 'created',
      data: { ticket },
      date: new Date(ticket.createdAt),
    });

    // Add history events
    if (ticket.history && Array.isArray(ticket.history)) {
      ticket.history.forEach((h: any) => {
        allEvents.push({
          type: 'history',
          data: h,
          date: new Date(h.createdAt),
        });
      });
    }

    // Add comment events
    if (ticket.comments && Array.isArray(ticket.comments)) {
      ticket.comments.forEach((c: any) => {
        allEvents.push({
          type: 'comment',
          data: c,
          date: new Date(c.createdAt),
        });
      });
    }

    // Sort by date (oldest first)
    allEvents.sort((a, b) => a.date.getTime() - b.date.getTime());

    return allEvents.map((event, idx) => {
      let title = '';
      let description = '';

      if (event.type === 'created') {
        title = 'Ticket Created';
        description = `Ticket created by ${student?.firstName} ${student?.lastName}${student?.rollNumber ? ` (${student.rollNumber})` : ''}`;
      } else if (event.type === 'history') {
        if (event.data.description?.includes('assigned to') || event.data.description?.includes('unassigned')) {
          title = 'Assignment Changed';
        } else {
          title = `Status Updated: ${mapDbStatusToUIStatus(event.data.status)}`;
        }
        description = event.data.description || `Status changed to ${mapDbStatusToUIStatus(event.data.status)}`;
      } else if (event.type === 'comment') {
        title = 'Comment Added';
        description = event.data.content;
      }

      return {
        id: idx,
        date: new Date(event.date).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" }),
        title,
        description,
      };
    });
  };

  useEffect(() => {
    if (ticket) {
      const uiStatus = mapDbStatusToUIStatus(ticket.status);
      setLocalStatus(uiStatus);
      setLocalAssignee(ticket.assignedTo?.id || 'Unassigned');
      setComment('');
    }
  }, [ticket]);

  const handleSave = async () => {
    setIsSaving(true);
    try {
      await onUpdate(ticket.id, localStatus, localAssignee === 'Unassigned' ? null : localAssignee);
      await onRefresh();
      onOpenChange(false);
    } finally {
      setIsSaving(false);
    }
  };

  const handlePostComment = async () => {
    if (!comment.trim()) return;
    
    setIsSaving(true);
    try {
      const success = await onAddComment(ticket.id, comment);
      if (success) {
        setComment('');
        await onRefresh();
      }
    } finally {
      setIsSaving(false);
    }
  };

  const formatDate = (dateString: string | null) => {
    if (!dateString) return "-";
    return new Date(dateString).toLocaleDateString("en-GB", { 
      day: "numeric", month: "short", year: "numeric" 
    });
  };

  // Generate ticket number from ID (convert to numeric hash, then take last 6 digits)
  const getTicketNumber = (id: string): string => {
    let hash = 0;
    for (let i = 0; i < id.length; i++) {
      const char = id.charCodeAt(i);
      hash = ((hash << 5) - hash) + char;
      hash = hash & hash; // Convert to 32bit integer
    }
    return Math.abs(hash).toString().slice(-6).padStart(6, '0');
  };
  const ticketNumber = ticket.id ? getTicketNumber(ticket.id) : '000000';

  const timeline = buildTimeline();

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="sm:max-w-[600px] p-0 flex flex-col h-full">
        <SheetHeader className="px-6 py-4 border-b shrink-0">
          <SheetTitle className="text-xl">
            Ticket #{ticketNumber}
          </SheetTitle>
          <div className="text-sm text-muted-foreground mt-1">
            {ticket.type.replace(/_/g, " ").toUpperCase()} • {formatDate(ticket.createdAt)}
          </div>
        </SheetHeader>

        <ScrollArea className="flex-1 px-6 py-4 min-h-0">
          <div className="space-y-6">
            {/* Ticket Description */}
            <div>
              <h3 className="font-semibold text-base mb-2">{ticket.title}</h3>
              <div className="p-4 rounded-lg bg-muted/30 border text-sm leading-relaxed">
                {ticket.description || 'No description provided.'}
              </div>
            </div>

            {/* Status Change */}
            <div className="space-y-2 p-4 rounded-lg bg-muted/50 border-2 border-border">
              <Label className="text-sm font-semibold flex items-center gap-2">
                Update Status
              </Label>
              <Select value={localStatus} onValueChange={(v: 'Open' | 'In Progress' | 'Resolved') => setLocalStatus(v)}>
                <SelectTrigger className="w-full h-11 text-base font-medium">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Open">Open Queue</SelectItem>
                  <SelectItem value="In Progress">In Progress</SelectItem>
                  <SelectItem value="Resolved">Resolved</SelectItem>
                </SelectContent>
              </Select>
              <p className="text-xs text-muted-foreground mt-1">
                Change the ticket status to track progress
              </p>
            </div>

            {/* Assignment */}
            <div className="space-y-2">
              <Label className="text-sm font-medium">Assign To</Label>
              <Select value={localAssignee} onValueChange={setLocalAssignee}>
                <SelectTrigger>
                  <div className="flex items-center gap-2">
                    <User className="size-4" />
                    <SelectValue placeholder="Select staff member" />
                  </div>
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Unassigned">Unassigned</SelectItem>
                  {staffMembers.map((staff) => (
                    <SelectItem key={staff.id} value={staff.id}>
                      {staff.name} - {staff.role}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Timeline */}
            <div className="space-y-4">
              <Label className="text-sm font-medium flex items-center gap-2">
                <Clock className="size-4" />
                Activity Timeline
              </Label>
              <div className="space-y-3 pl-2">
                {timeline.map((event, i) => (
                  <div key={`timeline-${event.id}-${i}`} className="flex gap-3 text-sm relative">
                    {i !== timeline.length - 1 && (
                      <div className="absolute left-[11px] top-6 bottom-[-12px] w-px bg-border" />
                    )}
                    <Avatar className="size-6 mt-0.5 border shrink-0">
                      <AvatarFallback className="text-[9px]">Sys</AvatarFallback>
                    </Avatar>
                    <div className="flex-1 pb-2">
                      <div className="flex items-center justify-between mb-0.5">
                        <span className="font-medium text-xs">{event.title}</span>
                        <span className="text-[10px] text-muted-foreground">{event.date}</span>
                      </div>
                      <p className="text-muted-foreground text-xs">{event.description}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Add Comment */}
            <div className="space-y-2 pt-2 border-t">
              <Label className="text-sm font-medium">Add Comment</Label>
              <div className="space-y-2">
                <Textarea
                  placeholder="Add a comment or update..."
                  className="min-h-[80px] resize-none"
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                />
                <Button
                  size="sm"
                  variant="outline"
                  onClick={handlePostComment}
                  disabled={!comment.trim() || isSaving}
                  className="w-full"
                >
                  <Send className="size-3 mr-2" />
                  Post Comment
                </Button>
              </div>
            </div>
          </div>
        </ScrollArea>

        <SheetFooter className="px-6 py-4 border-t bg-background shrink-0 sticky bottom-0 z-10">
          <SheetClose asChild>
            <Button variant="outline">Cancel</Button>
          </SheetClose>
          <Button onClick={handleSave} disabled={isSaving}>
            {isSaving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
            Save Changes
          </Button>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
}

// Helper component for the Family icon
function UsersSectionIcon(props: any) {
    return (
        <svg
            {...props}
            xmlns="http://www.w3.org/2000/svg"
            width="24"
            height="24"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
        >
            <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
            <circle cx="9" cy="7" r="4" />
            <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
            <path d="M16 3.13a4 4 0 0 1 0 7.75" />
        </svg>
    )
}