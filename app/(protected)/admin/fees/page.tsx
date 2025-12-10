"use client";

import React, { useState, useMemo, useRef, useEffect } from "react";
import { 
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer 
} from "recharts";
import { 
  Wallet, Users, AlertCircle, Search, MoreHorizontal, 
  Check, Plus, Settings, Bus, LayoutDashboard, ArrowUpRight, 
  Download, Phone, Mail, CreditCard, FileText, Clock, 
  ChevronRight, X, Loader2, ArrowLeft, CheckCircle2, Printer, Calendar as CalendarIcon, Send, Pencil,
  Trash2, Edit2, Save, FileSpreadsheet, Ticket
} from "lucide-react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Label } from "@/components/ui/label";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Separator } from "@/components/ui/separator";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Checkbox } from "@/components/ui/checkbox";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import { format } from "date-fns";
import { toastSuccess, toastError } from "@/lib/toast-helpers";
import { getTotalCollected } from "@/features/admin/fees/queries/get-total-collected";
import { getPendingAmount } from "@/features/admin/fees/queries/get-pending-amount";
import { getActiveStudentsCount, getAllActiveStudents } from "@/features/admin/students/queries/get-all-active-students";
import { createInvoice } from "@/features/admin/fees/mutations/create-invoice";
import { recordPayment } from "@/features/admin/fees/mutations/record-payment";
import { getRecentActivity } from "@/features/admin/fees/queries/get-recent-activity";
import { updateFee } from "@/features/admin/fees/mutations/update-fee";
import { getMonthlyRevenueYTD } from "@/features/admin/fees/queries/get-monthly-revenue-ytd";
import { FEE_COMPONENT_OPTIONS as FEE_CATEGORIES, SCHOOL_NAME, LOGO, SCHOOL_CONTACT, SCHOOL_BANK_DETAILS } from "@/lib/school_constants";
import { LogType } from "@prisma/client";

// --- Utility ---
const formatINR = (value: number) => 
  new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(value);

const formatDate = (dateString: string) => {
  return new Date(dateString).toLocaleDateString('en-IN', {
    day: 'numeric', month: 'short', year: 'numeric'
  });
};

const formatTimeAgo = (dateString: string) => {
  const date = new Date(dateString);
  const now = new Date();
  const diffInSeconds = Math.floor((now.getTime() - date.getTime()) / 1000);
  
  if (diffInSeconds < 60) return `${diffInSeconds} second${diffInSeconds === 1 ? '' : 's'} ago`;
  if (diffInSeconds < 3600) {
    const minutes = Math.floor(diffInSeconds / 60);
    return `${minutes} minute${minutes === 1 ? '' : 's'} ago`;
  }
  if (diffInSeconds < 86400) {
    const hours = Math.floor(diffInSeconds / 3600);
    return `${hours} hour${hours === 1 ? '' : 's'} ago`;
  }
  const days = Math.floor(diffInSeconds / 86400);
  return `${days} day${days === 1 ? '' : 's'} ago`;
};

// --- Types ---
type PaymentStatus = "Paid" | "Partial" | "Overdue" | "Pending";


interface Transaction {
  id: string;
  date: string;
  description: string;
  amount: number;
  status: "Paid" | "Failed" | "Pending";
  method: string; // "Invoice", "UPI", etc.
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
  status: PaymentStatus;
  totalFee: number;
  paidAmount: number;
  balance: number;
  lastPaymentDate: string;
  dueDate?: string; // Due date for fees
  transactions: Transaction[];
  fees?: Fee[]; // Pending fees
  allFees?: Fee[]; // All fees including paid ones
  address?: string; // Added for invoice
}

// --- Initial Data ---
const INITIAL_STUDENTS: Student[] = [
  { 
    id: "STU-001", 
    name: "Aarav Patel", 
    parentName: "Rajesh Patel", 
    email: "rajesh.p@example.com", 
    phone: "+91 98765 43210", 
    grade: "10-A", 
    avatar: "https://i.pravatar.cc/150?u=1", 
    status: "Paid", 
    totalFee: 120000, 
    paidAmount: 120000, 
    balance: 0, 
    lastPaymentDate: "2024-10-15",
    dueDate: "2024-12-31",
    address: "42, Green Valley, MG Road, Mumbai",
    transactions: [
      { id: "TX-101", date: "2024-10-15", description: "Term 2 Tuition", amount: 60000, status: "Paid", method: "UPI" },
      { id: "TX-102", date: "2024-04-10", description: "Term 1 Tuition", amount: 60000, status: "Paid", method: "Bank Transfer" }
    ]
  },
  { 
    id: "STU-002", 
    name: "Sara Khan", 
    parentName: "Amir Khan", 
    email: "amir.k@example.com", 
    phone: "+91 98765 12345", 
    grade: "10-A", 
    avatar: "https://i.pravatar.cc/150?u=2", 
    status: "Partial", 
    totalFee: 120000, 
    paidAmount: 70000, 
    balance: 50000, 
    lastPaymentDate: "2024-09-20",
    dueDate: new Date(Date.now() + 4 * 24 * 60 * 60 * 1000).toISOString().split('T')[0], // Due in 4 days
    address: "12B, Skyline Apartments, Pune",
    transactions: [
      { id: "TX-201", date: "2024-09-20", description: "Term 2 Partial", amount: 10000, status: "Paid", method: "Cash" },
      { id: "TX-202", date: "2024-04-12", description: "Term 1 Tuition", amount: 60000, status: "Paid", method: "Credit Card" }
    ]
  },
  { 
    id: "STU-003", 
    name: "Rohan Gupta", 
    parentName: "Sunita Gupta", 
    email: "s.gupta@example.com", 
    phone: "+91 99887 77665", 
    grade: "11-B", 
    avatar: "https://i.pravatar.cc/150?u=3", 
    status: "Overdue", 
    totalFee: 145000, 
    paidAmount: 20000, 
    balance: 125000, 
    lastPaymentDate: "2024-02-10",
    dueDate: "2024-10-01", // Overdue
    address: "77, Rose Gardens, Delhi",
    transactions: [
      { id: "TX-301", date: "2024-02-10", description: "Admission Fee", amount: 20000, status: "Paid", method: "Bank Transfer" }
    ]
  },
  { 
    id: "STU-004", 
    name: "Priya Sharma", 
    parentName: "Vikram Sharma", 
    email: "vikram.s@example.com", 
    phone: "+91 98765 11111", 
    grade: "9-C", 
    avatar: "https://i.pravatar.cc/150?u=4", 
    status: "Overdue", 
    totalFee: 110000, 
    paidAmount: 30000, 
    balance: 80000, 
    lastPaymentDate: "2024-09-15",
    dueDate: "2024-09-30", // Overdue
    address: "45, Park Avenue, Bangalore",
    transactions: [
      { id: "TX-401", date: "2024-09-15", description: "Term 1 Partial", amount: 30000, status: "Paid", method: "UPI" }
    ]
  },
  { 
    id: "STU-005", 
    name: "Arjun Reddy", 
    parentName: "Suresh Reddy", 
    email: "suresh.r@example.com", 
    phone: "+91 98765 22222", 
    grade: "12-A", 
    avatar: "https://i.pravatar.cc/150?u=5", 
    status: "Partial", 
    totalFee: 150000, 
    paidAmount: 100000, 
    balance: 50000, 
    lastPaymentDate: "2024-10-20",
    dueDate: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000).toISOString().split('T')[0], // Due in 3 days
    address: "88, Tech Park, Hyderabad",
    transactions: [
      { id: "TX-501", date: "2024-10-20", description: "Term 2 Partial", amount: 50000, status: "Paid", method: "Credit Card" }
    ]
  },
  { 
    id: "STU-006", 
    name: "Meera Joshi", 
    parentName: "Anil Joshi", 
    email: "anil.j@example.com", 
    phone: "+91 98765 33333", 
    grade: "10-B", 
    avatar: "https://i.pravatar.cc/150?u=6", 
    status: "Overdue", 
    totalFee: 130000, 
    paidAmount: 40000, 
    balance: 90000, 
    lastPaymentDate: "2024-08-10",
    dueDate: "2024-09-15", // Overdue
    address: "12, Hill View, Pune",
    transactions: [
      { id: "TX-601", date: "2024-08-10", description: "Term 1 Partial", amount: 40000, status: "Paid", method: "Bank Transfer" }
    ]
  },
  { 
    id: "STU-007", 
    name: "Karan Singh", 
    parentName: "Rajesh Singh", 
    email: "rajesh.s@example.com", 
    phone: "+91 98765 44444", 
    grade: "11-A", 
    avatar: "https://i.pravatar.cc/150?u=7", 
    status: "Partial", 
    totalFee: 140000, 
    paidAmount: 80000, 
    balance: 60000, 
    lastPaymentDate: "2024-10-18",
    dueDate: new Date(Date.now() + 6 * 24 * 60 * 60 * 1000).toISOString().split('T')[0], // Due in 6 days
    address: "23, Green Park, Delhi",
    transactions: [
      { id: "TX-701", date: "2024-10-18", description: "Term 2 Partial", amount: 30000, status: "Paid", method: "UPI" }
    ]
  },
  { 
    id: "STU-008", 
    name: "Ananya Desai", 
    parentName: "Mohan Desai", 
    email: "mohan.d@example.com", 
    phone: "+91 98765 55555", 
    grade: "9-A", 
    avatar: "https://i.pravatar.cc/150?u=8", 
    status: "Overdue", 
    totalFee: 115000, 
    paidAmount: 25000, 
    balance: 90000, 
    lastPaymentDate: "2024-07-20",
    dueDate: "2024-08-31", // Overdue
    address: "56, Sea View, Mumbai",
    transactions: [
      { id: "TX-801", date: "2024-07-20", description: "Admission Fee", amount: 25000, status: "Paid", method: "Cash" }
    ]
  },
  { 
    id: "STU-009", 
    name: "Rahul Verma", 
    parentName: "Amit Verma", 
    email: "amit.v@example.com", 
    phone: "+91 98765 66666", 
    grade: "12-B", 
    avatar: "https://i.pravatar.cc/150?u=9", 
    status: "Partial", 
    totalFee: 155000, 
    paidAmount: 95000, 
    balance: 60000, 
    lastPaymentDate: "2024-10-22",
    dueDate: new Date(Date.now() + 2 * 24 * 60 * 60 * 1000).toISOString().split('T')[0], // Due in 2 days
    address: "34, Main Street, Kolkata",
    transactions: [
      { id: "TX-901", date: "2024-10-22", description: "Term 2 Partial", amount: 35000, status: "Paid", method: "UPI" }
    ]
  },
  { 
    id: "STU-010", 
    name: "Isha Nair", 
    parentName: "Ravi Nair", 
    email: "ravi.n@example.com", 
    phone: "+91 98765 77777", 
    grade: "10-C", 
    avatar: "https://i.pravatar.cc/150?u=10", 
    status: "Overdue", 
    totalFee: 125000, 
    paidAmount: 35000, 
    balance: 90000, 
    lastPaymentDate: "2024-09-05",
    dueDate: "2024-09-20", // Overdue
    address: "67, Garden City, Chennai",
    transactions: [
      { id: "TX-1001", date: "2024-09-05", description: "Term 1 Partial", amount: 35000, status: "Paid", method: "Bank Transfer" }
    ]
  },
];

// Chart data will be fetched from database

// Stat card component matching admin dashboard style
interface StatCardProps {
  title: string;
  value: string | number;
  icon?: React.ReactNode;
  colorScheme: {
    bg: string;
    text: string;
    border: string;
  };
  isLoading?: boolean;
  subtext?: string;
}

const StatCard = ({ title, value, icon, colorScheme, isLoading, subtext }: StatCardProps) => {
  return (
    <div className={`rounded-sm border p-4 ${colorScheme.bg} ${colorScheme.border}`}>
      <div className="flex items-center justify-between">
        {isLoading ? (
          <div className="h-8 flex items-center">
            <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
    </div>
        ) : (
          <div className="text-2xl font-semibold">{value}</div>
        )}
        {icon && <div className={`opacity-60 ${colorScheme.text}`}>{icon}</div>}
    </div>
      <div className={`text-xs font-medium mt-1 ${colorScheme.text}`}>{title}</div>
      {subtext && <div className="text-[10px] text-muted-foreground mt-1">{subtext}</div>}
  </div>
);
};

export default function FeesDashboard() {
  const router = useRouter();
  
  // Main Data State
  const [students, setStudents] = useState<Student[]>([]);
  const [isLoadingStudents, setIsLoadingStudents] = useState(true);
  
  // UI States
  const [activeTab, setActiveTab] = useState("all");
  const [mainView, setMainView] = useState<"overview" | "collection">("overview");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedStudent, setSelectedStudent] = useState<Student | null>(null); // Detailed View Sheet
  const [selectedStudentIds, setSelectedStudentIds] = useState<Set<string>>(new Set()); // Bulk selection
  const [isReminderSheetOpen, setIsReminderSheetOpen] = useState(false);
  const [reminderTab, setReminderTab] = useState<"automatic" | "manual">("automatic");
  const [reminderFilter, setReminderFilter] = useState<"overdue" | "dueIn5Days">("overdue");
  const [reminderManualSelectedStudents, setReminderManualSelectedStudents] = useState<Student[]>([]);
  const [reminderSearchQuery, setReminderSearchQuery] = useState("");
  const [isSendingReminders, setIsSendingReminders] = useState(false);
  
  // Collection Tab States
  const [collectionSearchQuery, setCollectionSearchQuery] = useState("");
  const [collectionSelectedStudent, setCollectionSelectedStudent] = useState<Student | null>(null);
  const [collectionPaymentData, setCollectionPaymentData] = useState<Array<{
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
  }>>([]);
  const [collectionPaymentMode, setCollectionPaymentMode] = useState("Cash");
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
    cardNumber?: string;
    cardHolderName?: string;
    cardType?: string;
  }>({});
  
  // --- SHEET STATES ---
  // 1. Payment Sheet
  const [isPaymentSheetOpen, setIsPaymentSheetOpen] = useState(false);
  
  // Fee Edit State
  const [editingFeeId, setEditingFeeId] = useState<string | null>(null);
  const [editFeeAmount, setEditFeeAmount] = useState<string>("");
  const [editFeeDueDate, setEditFeeDueDate] = useState<Date | undefined>(undefined);
  const [isUpdatingFee, setIsUpdatingFee] = useState(false);
  const [paymentSearchQuery, setPaymentSearchQuery] = useState("");
  const [paymentSelectedStudent, setPaymentSelectedStudent] = useState<Student | null>(null);
  const [paymentAmount, setPaymentAmount] = useState("");
  const [paymentMethod, setPaymentMethod] = useState("UPI");
  
  // 2. Invoice Sheet
  const [isInvoiceSheetOpen, setIsInvoiceSheetOpen] = useState(false);
  const [invoiceSearchQuery, setInvoiceSearchQuery] = useState("");
  const [invoiceSelectedStudent, setInvoiceSelectedStudent] = useState<Student | null>(null);
  const [invoiceAmount, setInvoiceAmount] = useState("");
  const [invoiceDescription, setInvoiceDescription] = useState<string>(FEE_CATEGORIES[0]);
  const [invoiceDueDate, setInvoiceDueDate] = useState<Date | undefined>(undefined);
  const [isCalendarOpen, setIsCalendarOpen] = useState(false);

  
  // Generic Processing State
  const [isProcessing, setIsProcessing] = useState(false);
  const [successMessage, setSuccessMessage] = useState("");
  
  // Server Data State
  const [totalCollected, setTotalCollected] = useState<number>(0);
  const [pendingAmount, setPendingAmount] = useState<number>(0);
  const [activeStudentsCount, setActiveStudentsCount] = useState<number>(0);
  const [isLoadingStats, setIsLoadingStats] = useState(true);
  const [recentActivity, setRecentActivity] = useState<any[]>([]);
  const [isLoadingActivity, setIsLoadingActivity] = useState(true);
  const [chartData, setChartData] = useState<Array<{ month: string; collected: number }>>([]);
  const [isLoadingChart, setIsLoadingChart] = useState(true);

  // Fetch stats from server
  useEffect(() => {
    const fetchStats = async () => {
      try {
        setIsLoadingStats(true);
        const [collected, pending, activeCount] = await Promise.all([
          getTotalCollected(),
          getPendingAmount(),
          getActiveStudentsCount(),
        ]);
        setTotalCollected(Number(collected));
        setPendingAmount(Number(pending));
        setActiveStudentsCount(Number(activeCount));
      } catch (error) {
        console.error("Error fetching stats:", error);
        toastError("Failed to load statistics");
      } finally {
        setIsLoadingStats(false);
      }
    };

    const fetchChartData = async () => {
      try {
        setIsLoadingChart(true);
        const data = await getMonthlyRevenueYTD();
        setChartData(data);
      } catch (error) {
        console.error("Error fetching chart data:", error);
        toastError("Failed to load revenue chart data");
      } finally {
        setIsLoadingChart(false);
      }
    };

    fetchStats();
    fetchChartData();
  }, []);

  // Fetch recent activity
  useEffect(() => {
    const fetchActivity = async () => {
      try {
        setIsLoadingActivity(true);
        const activity = await getRecentActivity(4, LogType.FEES);
        setRecentActivity(activity);
      } catch (error) {
        console.error("Error fetching activity:", error);
      } finally {
        setIsLoadingActivity(false);
      }
    };

    fetchActivity();
  }, []);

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

  // Filter logic for main table
  const filteredStudents = useMemo(() => {
    return students.filter(s => {
      const matchesSearch = s.name.toLowerCase().includes(searchQuery.toLowerCase());
      const matchesTab = activeTab === "all" ? true : s.status.toLowerCase() === activeTab;
      return matchesSearch && matchesTab;
    });
  }, [students, searchQuery, activeTab]);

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
    ).slice(0, 10); // Limit to 10 results
  }, [collectionSearchQuery, students]);

  // Get students eligible for reminders based on filter
  const getEligibleStudentsForReminders = useMemo(() => {
    if (reminderTab === "manual") {
      // Return manually selected students
      return reminderManualSelectedStudents.filter(s => s.balance > 0);
    }
    
    // Automatic mode
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const fiveDaysFromNow = new Date(today);
    fiveDaysFromNow.setDate(today.getDate() + 5);

    return filteredStudents.filter(s => {
      if (s.balance <= 0) return false; // Skip students with no balance
      
      if (reminderFilter === "overdue") {
        if (!s.dueDate) return s.status === "Overdue";
        const dueDate = new Date(s.dueDate);
        dueDate.setHours(0, 0, 0, 0);
        return dueDate < today || s.status === "Overdue";
      } else {
        // dueIn5Days
        if (!s.dueDate) return false;
        const dueDate = new Date(s.dueDate);
        dueDate.setHours(0, 0, 0, 0);
        return dueDate >= today && dueDate <= fiveDaysFromNow;
      }
    });
  }, [filteredStudents, reminderFilter, reminderTab, reminderManualSelectedStudents]);

  // Get search results for manual mode
  const reminderSearchResults = useMemo(() => {
    if (!reminderSearchQuery) return [];
    return students.filter(s => 
      (s.name.toLowerCase().includes(reminderSearchQuery.toLowerCase()) ||
       s.id.toLowerCase().includes(reminderSearchQuery.toLowerCase())) &&
      s.balance > 0 && // Only show students with outstanding balance
      !reminderManualSelectedStudents.find(selected => selected.id === s.id) // Don't show already selected
    );
  }, [reminderSearchQuery, students, reminderManualSelectedStudents]);

  // Toggle student selection
  const toggleStudentSelection = (studentId: string) => {
    setSelectedStudentIds(prev => {
      const newSet = new Set(prev);
      if (newSet.has(studentId)) {
        newSet.delete(studentId);
      } else {
        newSet.add(studentId);
      }
      return newSet;
    });
  };

  // Toggle all students selection
  const toggleAllStudentsSelection = () => {
    if (selectedStudentIds.size === filteredStudents.filter(s => s.balance > 0).length) {
      setSelectedStudentIds(new Set());
    } else {
      setSelectedStudentIds(new Set(filteredStudents.filter(s => s.balance > 0).map(s => s.id)));
    }
  };

  // Send bulk reminders
  const handleSendReminders = async () => {
    const eligibleStudents = getEligibleStudentsForReminders;
    
    if (eligibleStudents.length === 0) {
      toastError("No students selected for reminders");
      return;
    }

    setIsSendingReminders(true);
    try {
      const reminders = eligibleStudents.map(student => ({
        to: student.email,
        studentName: student.name,
        amount: student.balance,
        dueDate: student.dueDate ? formatDate(student.dueDate) : "Immediately",
        invoiceId: `INV-${student.id}`,
      }));

      const response = await fetch("/api/email/fee-reminder/bulk", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ reminders }),
      });

      const result = await response.json();

      if (result.success) {
        if (result.failed === 0) {
          toastSuccess(`Successfully sent ${result.sent} reminder${result.sent === 1 ? '' : 's'}`);
        } else {
          toast.warning(`Sent ${result.sent} reminder${result.sent === 1 ? '' : 's'}, ${result.failed} failed`);
        }
        setSelectedStudentIds(new Set());
        setReminderManualSelectedStudents([]);
        setIsReminderSheetOpen(false);
      } else {
        toastError(`Failed to send reminders: ${result.error}`);
      }
    } catch (error) {
      console.error("Error sending reminders:", error);
      toastError("An error occurred while sending reminders");
    } finally {
      setIsSendingReminders(false);
    }
  };

  // Search logic (Reusable)
  const getStudentResults = (query: string) => {
    if (!query) return [];
    return students.filter(s => 
      s.name.toLowerCase().includes(query.toLowerCase()) ||
      s.id.toLowerCase().includes(query.toLowerCase())
    );
  };

  const paymentStudentResults = getStudentResults(paymentSearchQuery);
  const invoiceStudentResults = getStudentResults(invoiceSearchQuery);

  // --- Handlers ---

  // 1. PAYMENT HANDLER
  const handleOpenPaymentSheet = (preSelected?: Student) => {
    setPaymentSearchQuery("");
    setPaymentSelectedStudent(preSelected || null);
    setPaymentAmount(preSelected ? (preSelected.balance > 0 ? preSelected.balance.toString() : "") : "");
    setPaymentMethod("UPI");
    setSuccessMessage("");
    setIsPaymentSheetOpen(true);
  };

  const handleProcessPayment = async () => {
    if (!paymentSelectedStudent || !paymentAmount) return;
    
    // Check if student has balance
    if (paymentSelectedStudent.balance <= 0) {
      toastError("Student has no outstanding balance");
      return;
    }
    
    const amount = parseFloat(paymentAmount);
    if (isNaN(amount) || amount <= 0) {
      toastError("Please enter a valid amount");
      return;
    }

    // Check if payment amount exceeds balance
    if (amount > paymentSelectedStudent.balance) {
      toastError(`Payment amount cannot exceed outstanding balance of ${formatINR(paymentSelectedStudent.balance)}`);
      return;
    }

    setIsProcessing(true);
    try {
      await recordPayment({
        studentId: paymentSelectedStudent.id,
        amount,
        method: paymentMethod,
      });

      // Refresh students data
      const activeStudents = await getAllActiveStudents();
      setStudents(activeStudents as Student[]);

      // Refresh stats
      const [collected, pending, activity] = await Promise.all([
        getTotalCollected(),
        getPendingAmount(),
        getRecentActivity(4, LogType.FEES),
      ]);
      setTotalCollected(Number(collected));
      setPendingAmount(Number(pending));
      setRecentActivity(activity);

      // Update selected student if it's the same one
      if (selectedStudent?.id === paymentSelectedStudent.id) {
        const updatedStudent = activeStudents.find(
          (s) => s.id === paymentSelectedStudent.id
        );
        if (updatedStudent) {
          setSelectedStudent(updatedStudent as Student);
        }
      }

      setSuccessMessage("Payment recorded successfully!");
      toastSuccess("Payment recorded successfully!");
      
      setTimeout(() => {
        setIsPaymentSheetOpen(false);
        setPaymentSelectedStudent(null);
        setPaymentAmount("");
        setSuccessMessage("");
      }, 1500);
    } catch (error) {
      console.error("Error processing payment:", error);
      toastError(
        error instanceof Error
          ? error.message
          : "Failed to record payment"
      );
    } finally {
      setIsProcessing(false);
    }
  };

  // 2. INVOICE HANDLER
  const handleOpenInvoiceSheet = () => {
    setInvoiceSearchQuery("");
    setInvoiceSelectedStudent(null);
    setInvoiceAmount("");
    setInvoiceDescription(FEE_CATEGORIES[0]);
    setInvoiceDueDate(undefined);
    setIsCalendarOpen(false);
    setSuccessMessage("");
    setIsInvoiceSheetOpen(true);
  };

  // 3. REMINDER HANDLER
  const handleOpenReminderSheet = () => {
    setReminderTab("automatic");
    setReminderFilter("overdue");
    setReminderManualSelectedStudents([]);
    setReminderSearchQuery("");
    setIsReminderSheetOpen(true);
  };

  // Add student to manual reminder selection
  const addStudentToReminder = (student: Student) => {
    if (!reminderManualSelectedStudents.find(s => s.id === student.id)) {
      setReminderManualSelectedStudents(prev => [...prev, student]);
    }
    setReminderSearchQuery(""); // Clear search after selection
  };

  // Remove student from manual reminder selection
  const removeStudentFromReminder = (studentId: string) => {
    setReminderManualSelectedStudents(prev => prev.filter(s => s.id !== studentId));
  };

  const handleCreateInvoice = async () => {
    if (!invoiceSelectedStudent || !invoiceAmount || !invoiceDueDate) return;
    
    const amount = parseFloat(invoiceAmount);
    if (isNaN(amount) || amount <= 0) {
      toastError("Please enter a valid amount");
      return;
    }

    setIsProcessing(true);
    try {
      await createInvoice({
        studentId: invoiceSelectedStudent.id,
        amount,
        category: invoiceDescription,
        dueDate: invoiceDueDate,
      });

      // Refresh students data
      const activeStudents = await getAllActiveStudents();
      setStudents(activeStudents as Student[]);

      // Refresh stats
      const [collected, pending, activity] = await Promise.all([
        getTotalCollected(),
        getPendingAmount(),
        getRecentActivity(4, LogType.FEES),
      ]);
      setTotalCollected(Number(collected));
      setPendingAmount(Number(pending));
      setRecentActivity(activity);

      // Update selected student if it's the same one
      if (selectedStudent?.id === invoiceSelectedStudent.id) {
        const updatedStudent = activeStudents.find(
          (s) => s.id === invoiceSelectedStudent.id
        );
        if (updatedStudent) {
          setSelectedStudent(updatedStudent as Student);
        }
      }

      setSuccessMessage("Invoice created & sent!");
      toastSuccess("Invoice created successfully!");
      
      setTimeout(() => {
        setIsInvoiceSheetOpen(false);
        setInvoiceSelectedStudent(null);
        setInvoiceAmount("");
        setInvoiceDueDate(undefined);
        setSuccessMessage("");
      }, 1500);
    } catch (error) {
      console.error("Error creating invoice:", error);
      toastError(
        error instanceof Error
          ? error.message
          : "Failed to create invoice"
      );
    } finally {
      setIsProcessing(false);
    }
  };

  // Helper to update student state
  const updateStudentData = (id: string, updater: (s: Student) => Partial<Student>) => {
    setStudents(prev => prev.map(s => {
      if (s.id === id) {
        const updates = updater(s);
        const updatedStudent = { ...s, ...updates };
        // Update detailed view if open
        if (selectedStudent?.id === id) setSelectedStudent(updatedStudent);
        return updatedStudent;
      }
      return s;
    }));
  };

  // Print Handler
  const handlePrint = () => {
    window.print();
  };

  // Helper: Number to Words
  const numberToWords = (num: number): string => {
    const ones = ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten',
      'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen'];
    const tens = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];
    
    if (num === 0) return 'Zero';
    if (num < 20) return ones[num];
    if (num < 100) return tens[Math.floor(num / 10)] + (num % 10 ? ' ' + ones[num % 10] : '');
    if (num < 1000) return ones[Math.floor(num / 100)] + ' Hundred' + (num % 100 ? ' ' + numberToWords(num % 100) : '');
    if (num < 100000) return numberToWords(Math.floor(num / 1000)) + ' Thousand' + (num % 1000 ? ' ' + numberToWords(num % 1000) : '');
    if (num < 10000000) return numberToWords(Math.floor(num / 100000)) + ' Lakh' + (num % 100000 ? ' ' + numberToWords(num % 100000) : '');
    return numberToWords(Math.floor(num / 10000000)) + ' Crore' + (num % 10000000 ? ' ' + numberToWords(num % 10000000) : '');
  };

  // PDF Download Handler - School Fee Invoice (Single Page)
  const handleDownloadInvoice = async (student: Student) => {
    const doc = new jsPDF();
    const pageWidth = doc.internal.pageSize.width;
    const pageHeight = doc.internal.pageSize.height;
    const margin = 12;
    let yPos = 8;

    // Invoice Number and Date
    const invoiceNumber = `FEE/${new Date().getFullYear()}/${String(Math.floor(Math.random() * 10000)).padStart(5, '0')}`;
    const invoiceDate = format(new Date(), "dd-MMM-yyyy");
    const academicYear = "2024-2025";

    // ========== COMPACT HEADER ==========
    // Logo on left, School info on right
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
      doc.addImage(logoDataUrl, "PNG", margin, yPos, 18, 18);
      URL.revokeObjectURL(logoUrl);
    } catch {
      doc.setFillColor(22, 101, 52);
      doc.circle(margin + 9, yPos + 9, 9, "F");
      doc.setTextColor(255, 255, 255);
      doc.setFontSize(8);
      doc.setFont("helvetica", "bold");
      doc.text("IIS", margin + 9, yPos + 11, { align: "center" });
    }

    // School Name and Address (right of logo)
    doc.setTextColor(22, 101, 52);
    doc.setFontSize(14);
    doc.setFont("helvetica", "bold");
    doc.text(SCHOOL_NAME.toUpperCase(), margin + 22, yPos + 6);
    
    doc.setFontSize(7);
    doc.setFont("helvetica", "normal");
    doc.setTextColor(100, 116, 139);
    doc.text(LOGO.description + " | Ph: " + SCHOOL_CONTACT.phone, margin + 22, yPos + 12);

    // FEE INVOICE badge on right
    doc.setFillColor(22, 101, 52);
    doc.roundedRect(pageWidth - margin - 40, yPos + 2, 40, 12, 2, 2, "F");
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(9);
    doc.setFont("helvetica", "bold");
    doc.text("FEE INVOICE", pageWidth - margin - 20, yPos + 10, { align: "center" });

    yPos += 22;

    // ========== INVOICE + STUDENT INFO (SINGLE ROW) ==========
    doc.setDrawColor(22, 101, 52);
    doc.setLineWidth(0.5);
    doc.line(margin, yPos, pageWidth - margin, yPos);
    yPos += 4;

    doc.setFontSize(8);
    const col1X = margin;
    const col2X = margin + 28;
    const col3X = pageWidth / 2 - 10;
    const col4X = pageWidth / 2 + 18;
    const col5X = pageWidth - margin - 55;
    const col6X = pageWidth - margin - 28;
    
    // Row 1: Invoice No | Student Name | Academic Year
    doc.setTextColor(100, 116, 139);
    doc.setFont("helvetica", "normal");
    doc.text("Invoice No:", col1X, yPos);
    doc.setTextColor(15, 23, 42);
    doc.setFont("helvetica", "bold");
    doc.text(invoiceNumber, col2X, yPos);
    
    doc.setTextColor(100, 116, 139);
    doc.setFont("helvetica", "normal");
    doc.text("Student:", col3X, yPos);
    doc.setTextColor(15, 23, 42);
    doc.setFont("helvetica", "bold");
    doc.text(student.name, col4X, yPos);
    
    doc.setTextColor(100, 116, 139);
    doc.setFont("helvetica", "normal");
    doc.text("Year:", col5X, yPos);
    doc.setTextColor(15, 23, 42);
    doc.text(academicYear, col6X, yPos);
    yPos += 5;

    // Row 2: Date | Class | Due Date
    doc.setTextColor(100, 116, 139);
    doc.text("Date:", col1X, yPos);
    doc.setTextColor(15, 23, 42);
    doc.text(invoiceDate, col2X, yPos);
    
    doc.setTextColor(100, 116, 139);
    doc.text("Class:", col3X, yPos);
    doc.setTextColor(15, 23, 42);
    doc.text(student.grade, col4X, yPos);
    
    doc.setTextColor(100, 116, 139);
    doc.text("Due:", col5X, yPos);
    doc.setTextColor(15, 23, 42);
    doc.text(student.dueDate ? format(new Date(student.dueDate), "dd-MMM-yyyy") : "On Receipt", col6X, yPos);
    yPos += 5;

    // Row 3: Admission No | Parent | Roll No
    doc.setTextColor(100, 116, 139);
    doc.text("Adm No:", col1X, yPos);
    doc.setTextColor(15, 23, 42);
    doc.text(student.id, col2X, yPos);
    
    doc.setTextColor(100, 116, 139);
    doc.text("Parent:", col3X, yPos);
    doc.setTextColor(15, 23, 42);
    const parentDisplay = student.parentName.length > 20 ? student.parentName.substring(0, 18) + "..." : student.parentName;
    doc.text(parentDisplay, col4X, yPos);
    
    doc.setTextColor(100, 116, 139);
    doc.text("Roll:", col5X, yPos);
    doc.setTextColor(15, 23, 42);
    doc.text(student.rollNumber || "N/A", col6X, yPos);
    yPos += 3;

    doc.setDrawColor(22, 101, 52);
    doc.line(margin, yPos, pageWidth - margin, yPos);
    yPos += 5;

    // ========== FEE DETAILS TABLE ==========
    let feeItems: Array<{ category: string; amount: number; paid: number; balance: number }> = [];
    
    if (student.allFees && student.allFees.length > 0) {
      feeItems = student.allFees.map(fee => ({
        category: fee.category,
        amount: fee.amount,
        paid: fee.paidAmount,
        balance: fee.balance
      }));
    } else {
      feeItems = [
        { category: "Tuition Fee", amount: student.totalFee * 0.65, paid: student.paidAmount * 0.65, balance: student.balance * 0.65 },
        { category: "Development Fee", amount: student.totalFee * 0.15, paid: student.paidAmount * 0.15, balance: student.balance * 0.15 },
        { category: "Activity Fee", amount: student.totalFee * 0.10, paid: student.paidAmount * 0.10, balance: student.balance * 0.10 },
        { category: "Other Charges", amount: student.totalFee * 0.10, paid: student.paidAmount * 0.10, balance: student.balance * 0.10 },
      ];
    }

    const tableHead = ["S.No", "Fee Particulars", "Fee Amount (Rs.)", "Paid (Rs.)", "Balance (Rs.)"];
    const tableBody = feeItems.map((item, idx) => [
      String(idx + 1),
      item.category,
      Math.round(item.amount).toLocaleString("en-IN"),
      Math.round(item.paid).toLocaleString("en-IN"),
      Math.round(item.balance).toLocaleString("en-IN"),
    ]);

    const totalFee = feeItems.reduce((sum, item) => sum + item.amount, 0);
    const totalPaid = feeItems.reduce((sum, item) => sum + item.paid, 0);
    const totalBalance = feeItems.reduce((sum, item) => sum + item.balance, 0);

    const tableWidth = pageWidth - margin * 2;
    
    tableBody.push([
      "",
      "TOTAL",
      Math.round(totalFee).toLocaleString("en-IN"),
      Math.round(totalPaid).toLocaleString("en-IN"),
      Math.round(totalBalance).toLocaleString("en-IN"),
    ]);

    autoTable(doc, {
      startY: yPos,
      head: [tableHead],
      body: tableBody,
      theme: "grid",
      tableWidth: tableWidth,
      margin: { left: margin, right: margin },
      headStyles: {
        fillColor: [22, 101, 52],
        textColor: [255, 255, 255],
        fontStyle: "bold",
        fontSize: 8,
        halign: "center",
        cellPadding: 2,
      },
      bodyStyles: {
        fontSize: 8,
        textColor: [15, 23, 42],
        cellPadding: 2,
      },
      columnStyles: {
        0: { halign: "center", cellWidth: 12 },
        1: { halign: "left", cellWidth: tableWidth * 0.38 },
        2: { halign: "right", cellWidth: tableWidth * 0.17 },
        3: { halign: "right", cellWidth: tableWidth * 0.17 },
        4: { halign: "right", cellWidth: tableWidth * 0.17 },
      },
      didParseCell: function(data: any) {
        if (data.section === 'body' && data.row.index === tableBody.length - 1) {
          data.cell.styles.fillColor = [22, 101, 52];
          data.cell.styles.textColor = [255, 255, 255];
          data.cell.styles.fontStyle = 'bold';
          data.cell.styles.fontSize = 9;
        }
      },
    });

    yPos = (doc as any).lastAutoTable.finalY + 6;

    // ========== AMOUNT IN WORDS + SUMMARY (SIDE BY SIDE) ==========
    const leftBoxWidth = (pageWidth - margin * 2) * 0.58;
    const rightBoxWidth = (pageWidth - margin * 2) * 0.40;
    const rightBoxX = margin + leftBoxWidth + 4;

    // Left: Amount in words
    doc.setFillColor(255, 251, 235);
    doc.rect(margin, yPos, leftBoxWidth, 18, "F");
    doc.setFontSize(7);
    doc.setFont("helvetica", "bold");
    doc.setTextColor(15, 23, 42);
    doc.text("Amount Due (in words):", margin + 2, yPos + 5);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8);
    const amountInWords = numberToWords(Math.round(totalBalance)) + " Rupees Only";
    // Word wrap if too long
    const splitWords = doc.splitTextToSize(amountInWords, leftBoxWidth - 4);
    doc.text(splitWords, margin + 2, yPos + 11);

    // Right: Payment Summary
    doc.setDrawColor(22, 101, 52);
    doc.setLineWidth(0.5);
    doc.rect(rightBoxX, yPos, rightBoxWidth, 18);
      
    doc.setFontSize(7);
      doc.setFont("helvetica", "normal");
    doc.setTextColor(15, 23, 42);
    
    doc.text("Total Fee:", rightBoxX + 3, yPos + 5);
    doc.text(`Rs. ${Math.round(totalFee).toLocaleString("en-IN")}`, rightBoxX + rightBoxWidth - 3, yPos + 5, { align: "right" });
    
    doc.text("Paid:", rightBoxX + 3, yPos + 10);
    doc.setTextColor(22, 101, 52);
    doc.text(`Rs. ${Math.round(totalPaid).toLocaleString("en-IN")}`, rightBoxX + rightBoxWidth - 3, yPos + 10, { align: "right" });
    
      doc.setFont("helvetica", "bold");
    doc.setTextColor(220, 38, 38);
    doc.text("Balance Due:", rightBoxX + 3, yPos + 15);
    doc.text(`Rs. ${Math.round(totalBalance).toLocaleString("en-IN")}`, rightBoxX + rightBoxWidth - 3, yPos + 15, { align: "right" });
      
    yPos += 22;

    // ========== PAYMENT DETAILS + NOTES (SIDE BY SIDE) ==========
    doc.setDrawColor(200, 200, 200);
    doc.line(margin, yPos, pageWidth - margin, yPos);
    yPos += 4;
    
    const halfWidth = (pageWidth - margin * 2 - 6) / 2;

    // Left: Payment Details
      doc.setFontSize(8);
    doc.setFont("helvetica", "bold");
    doc.setTextColor(15, 23, 42);
    doc.text("Payment Details", margin, yPos);
    
    // Right: Important Notes
    doc.text("Important Notes", margin + halfWidth + 6, yPos);
    yPos += 5;

    doc.setFontSize(7);
    doc.setFont("helvetica", "normal");
    doc.setTextColor(100, 116, 139);
    
    // Payment details (left column)
    doc.text("A/C: " + SCHOOL_BANK_DETAILS.accountName, margin, yPos);
    doc.text("1. Pay before due date to avoid late fee.", margin + halfWidth + 6, yPos);
    yPos += 4;
    doc.text("A/C No: " + SCHOOL_BANK_DETAILS.accountNumber, margin, yPos);
    doc.text("2. Fee once paid is non-refundable.", margin + halfWidth + 6, yPos);
    yPos += 4;
    doc.text(`Bank: ${SCHOOL_BANK_DETAILS.bankShortName} | IFSC: ${SCHOOL_BANK_DETAILS.ifscCode}`, margin, yPos);
    doc.text("3. Mention name & adm no. while paying.", margin + halfWidth + 6, yPos);
    yPos += 4;
    doc.text("UPI: " + SCHOOL_BANK_DETAILS.upiId, margin, yPos);
    doc.text("4. Contact Accounts for queries.", margin + halfWidth + 6, yPos);

    yPos += 8;

    // ========== SIGNATURE SECTION ==========
    doc.setDrawColor(200, 200, 200);
    doc.line(margin, yPos, pageWidth - margin, yPos);
    yPos += 8;
    
    doc.setFontSize(7);
    doc.setFont("helvetica", "normal");
    doc.setTextColor(100, 116, 139);
    
    // Three signature areas
    doc.line(margin, yPos + 8, margin + 45, yPos + 8);
    doc.text("Parent/Guardian Signature", margin + 22, yPos + 13, { align: "center" });
    
    doc.text("Date: ________________", pageWidth / 2, yPos + 13, { align: "center" });
    
    doc.line(pageWidth - margin - 45, yPos + 8, pageWidth - margin, yPos + 8);
    doc.text("Authorized Signatory", pageWidth - margin - 22, yPos + 13, { align: "center" });
    
    // Footer
    doc.setFontSize(6);
    doc.setTextColor(150, 150, 150);
    doc.text("This is a computer-generated invoice. For official receipt, please collect after payment.", pageWidth / 2, pageHeight - 8, { align: "center" });

    // Generate filename and save
    const fileName = `Fee_Invoice_${student.name.replace(/\s+/g, "_")}_${invoiceNumber.replace(/\//g, "-")}.pdf`;
    doc.save(fileName);
    toastSuccess("Invoice downloaded successfully");
  };

  // Generate Receipt PDF (School Copy and Parent Copy)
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
    
    // Generate receipt number
    const receiptNumber = `LAP/${new Date().getFullYear()}/${Date.now().toString().slice(-2)}`;
    const receiptDate = selectedFees[0]?.date || format(new Date(), "dd-MM-yyyy");
    const totalAmount = selectedFees.reduce((sum, fee) => sum + (parseFloat(fee.paymentAmount) || 0), 0);
    const amountInWords = numberToWords(Math.floor(totalAmount)) + ' Rupees Only';

    // Function to draw a receipt page
    const drawReceiptPage = async (copyType: "School Copy" | "Parent Copy") => {
      let yPos = margin;

      // School Logo (Left)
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
      } catch (error) {
        doc.setFillColor(34, 197, 94);
        doc.circle(margin + 10, yPos + 10, 10, "F");
        doc.setTextColor(255, 255, 255);
        doc.setFontSize(8);
        doc.setFont("helvetica", "bold");
        doc.text("DPS", margin + 10, yPos + 12, { align: "center" });
      }

      // School Name (Right of logo)
      doc.setTextColor(22, 101, 52);
      doc.setFontSize(14);
      doc.setFont("helvetica", "bold");
      doc.text(SCHOOL_NAME.toUpperCase(), margin + 25, yPos + 8);
      doc.setFontSize(8);
      doc.setFont("helvetica", "normal");
      doc.setTextColor(100, 116, 139);
      doc.text(LOGO.description, margin + 25, yPos + 13);
      doc.text(`Phone: ${SCHOOL_CONTACT.phone} | Email: ${SCHOOL_CONTACT.email}`, margin + 25, yPos + 18);

      // Copy Type (Top Right)
      doc.setTextColor(15, 23, 42);
      doc.setFontSize(10);
      doc.setFont("helvetica", "bold");
      doc.text(copyType, pageWidth - margin, yPos + 5, { align: "right" });

      yPos += 25;

      // Horizontal line
      doc.setDrawColor(200, 200, 200);
      doc.line(margin, yPos, pageWidth - margin, yPos);
      yPos += 8;

      // FEE RECEIPT Title
      doc.setFontSize(16);
      doc.setFont("helvetica", "bold");
      doc.setTextColor(15, 23, 42);
      doc.text("FEE RECEIPT", pageWidth / 2, yPos, { align: "center" });
      yPos += 12;

      // Receipt Details (Two columns)
      const leftColX = margin;
      const rightColX = pageWidth / 2 + 20;
      
      doc.setFontSize(9);
      doc.setFont("helvetica", "normal");
      doc.setTextColor(15, 23, 42);
      
      // Left Column
      doc.text(`Receipt No: ${receiptNumber}`, leftColX, yPos);
      doc.text(`Admission No: ${student.id}`, leftColX, yPos + 6);
      doc.text(`Student Name: ${student.name.toUpperCase()}`, leftColX, yPos + 12);
      
      // Right Column
      doc.text(`Receipt Date: ${receiptDate}`, rightColX, yPos);
      doc.text(`Class: ${student.grade}`, rightColX, yPos + 6);
      doc.text(`Parent Name: ${student.parentName}`, rightColX, yPos + 12);

      yPos += 20;

      // Fee Particulars Table
      const tableHead = ["Particulars", "Amount"];
      const tableBody = selectedFees.map(fee => [
        fee.feeCategory,
        formatINR(parseFloat(fee.paymentAmount) || 0).replace("₹", ""),
      ]);
      
      // Add total row
      tableBody.push([
        "Total Amount",
        formatINR(totalAmount).replace("₹", ""),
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

      // Payment Information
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

      // Footer
      doc.setFontSize(8);
      doc.setTextColor(100, 116, 139);
      doc.text("This is Computer generated receipt, signature is not required", margin, yPos);
      
      // Cashier (Right aligned)
      doc.setFontSize(9);
      doc.setTextColor(15, 23, 42);
      doc.text("Cashier", pageWidth - margin, yPos, { align: "right" });
    };

    // Draw School Copy
    await drawReceiptPage("School Copy");
    
    // Add new page for Parent Copy
    doc.addPage();
    await drawReceiptPage("Parent Copy");

    // Save the PDF
    const fileName = `Fee_Receipt_${student.name.replace(/\s+/g, "_")}_${receiptNumber.replace(/\//g, "_")}.pdf`;
    doc.save(fileName);
    toastSuccess("Receipt generated successfully");
  };

  // Summary stats configuration
  const summaryStats = [
    {
      title: "Total Collected",
      value: formatINR(totalCollected),
      icon: <Check className="h-5 w-5" />,
      colorScheme: {
        bg: "bg-emerald-50/50 dark:bg-emerald-900/10",
        text: "text-emerald-700 dark:text-emerald-400",
        border: "border-emerald-200/50 dark:border-emerald-800/50",
      },
      subtext: "This academic year",
    },
    {
      title: "Outstanding Dues",
      value: formatINR(pendingAmount),
      icon: <AlertCircle className="h-5 w-5" />,
      colorScheme: {
        bg: "bg-rose-50/50 dark:bg-rose-900/10",
        text: "text-rose-700 dark:text-rose-400",
        border: "border-rose-200/50 dark:border-rose-800/50",
      },
      subtext: "Total pending from all students",
    },
    {
      title: "Active Students",
      value: activeStudentsCount,
      icon: <Users className="h-5 w-5" />,
      colorScheme: {
        bg: "bg-blue-50/50 dark:bg-blue-900/10",
        text: "text-blue-700 dark:text-blue-400",
        border: "border-blue-200/50 dark:border-blue-800/50",
      },
    },
    {
      title: "Overdue Accounts",
      value: filteredStudents.filter(s => s.status === 'Overdue').length,
      icon: <Clock className="h-5 w-5" />,
      colorScheme: {
        bg: "bg-amber-50/50 dark:bg-amber-900/10",
        text: "text-amber-700 dark:text-amber-400",
        border: "border-amber-200/50 dark:border-amber-800/50",
      },
      subtext: "Require attention",
    },
  ];

  return (
    <div className="min-h-screen bg-muted/5 dark:bg-background font-sans">
      <div className="p-6 md:p-8 max-w-[1600px] mx-auto space-y-6">
        
        {/* Header Section */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
            <h1 className="text-2xl md:text-3xl font-medium tracking-tight text-foreground">Finance Overview</h1>
            <p className="text-sm text-muted-foreground mt-1.5">
              Track fee collections, outstanding dues, and payment activity
            </p>
            </div>
          <div className="flex items-center gap-2">
            <Button 
              variant="outline" 
              size="sm" 
              onClick={() => router.push('/admin/fees/payments')}
            >
              <CreditCard className="w-4 h-4 mr-2" /> History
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
            <Button 
              variant="outline" 
              size="sm" 
              disabled={filteredStudents.filter(s => s.balance > 0).length === 0}
              onClick={handleOpenReminderSheet}
            >
              <Send className="w-4 h-4 mr-2" /> Reminders
            </Button>
            <Button 
              variant="outline"
              size="sm" 
              onClick={handleOpenInvoiceSheet}
            >
              <FileText className="h-4 w-4 mr-2" />
              Invoice
            </Button>
            <Button 
              onClick={() => handleOpenPaymentSheet()}
              className="gap-2"
            >
              <Plus className="h-4 w-4" />
              Record Payment
            </Button>
        </div>
      </div>

        {mainView === "overview" ? (
          <>
            {/* Summary Stats */}
            <div className="grid grid-cols-4 gap-4">
              {summaryStats.map((stat, index) => (
                <StatCard key={index} {...stat} isLoading={isLoadingStats} />
              ))}
            </div>

            {/* Chart + Recent Activity Row */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {/* Revenue Chart - Takes 2/3 */}
              <div className="lg:col-span-2 rounded-sm border bg-background p-6">
                <div className="flex justify-between items-center mb-4">
                  <h3 className="font-semibold">Revenue Flow (Year to Date)</h3>
                  </div>
                <div className="h-[240px] w-full">
                    {isLoadingChart ? (
                      <div className="flex items-center justify-center h-full">
                      <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
                      </div>
                    ) : chartData.length === 0 ? (
                      <div className="flex items-center justify-center h-full">
                      <p className="text-sm text-muted-foreground">No revenue data available</p>
                      </div>
                    ) : (
                      <ResponsiveContainer>
                        <AreaChart data={chartData}>
                          <defs>
                            <linearGradient id="colorCol" x1="0" y1="0" x2="0" y2="1">
                              <stop offset="5%" stopColor="#4f46e5" stopOpacity={0.2}/>
                              <stop offset="95%" stopColor="#4f46e5" stopOpacity={0}/>
                            </linearGradient>
                          </defs>
                          <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#71717a" strokeOpacity={0.2} />
                          <XAxis dataKey="month" axisLine={false} tickLine={false} tick={{fontSize: 12, fill: '#71717a'}} dy={10} />
                          <YAxis axisLine={false} tickLine={false} tick={{fontSize: 12, fill: '#71717a'}} tickFormatter={(v) => `₹${v/1000}k`} />
                          <Tooltip 
                          contentStyle={{borderRadius: '6px', border: '1px solid #e4e4e7', boxShadow: '0 4px 12px rgba(0,0,0,0.1)', backgroundColor: '#fff'}} 
                            formatter={(value: number) => formatINR(value)}
                          />
                        <Area type="monotone" dataKey="collected" stroke="#4f46e5" strokeWidth={2} fill="url(#colorCol)" />
                        </AreaChart>
                      </ResponsiveContainer>
                    )}
                  </div>
                </div>
                
              {/* Recent Activity - Takes 1/3 */}
              <div className="rounded-sm border bg-background flex flex-col">
                <div className="flex items-center justify-between p-4 border-b">
                  <h3 className="font-semibold">Recent Activity</h3>
                  <Badge variant="secondary" className="text-xs font-normal">Today</Badge>
                </div>
                <div className="p-4 space-y-3 flex-1 overflow-y-auto max-h-[220px]">
                  {isLoadingActivity ? (
                    <div className="flex items-center justify-center py-6">
                      <Loader2 className="w-4 h-4 animate-spin text-muted-foreground" />
                    </div>
                  ) : recentActivity.length === 0 ? (
                    <p className="text-sm text-muted-foreground text-center py-6">No recent activity</p>
                  ) : (
                    recentActivity.slice(0, 6).map((log, i) => {
                      const descriptionLines = log.description.split('\n');
                      const mainDescription = descriptionLines[0];
                      const subDescription = descriptionLines[1] || '';
                      return (
                        <div key={log.id} className="flex gap-2.5 items-start relative">
                          {i < Math.min(recentActivity.length, 6) - 1 && (
                            <div className="absolute left-[4px] top-5 bottom-0 w-px bg-border -z-10" />
                          )}
                          <div className="mt-1 w-2 h-2 rounded-full bg-primary shrink-0" />
                          <div className="flex-1 min-w-0">
                            <p className="text-xs font-medium truncate">{mainDescription}</p>
                            {subDescription && (
                              <p className="text-[10px] text-muted-foreground truncate">{subDescription}</p>
                            )}
                            <p className="text-[10px] text-muted-foreground mt-0.5">{formatTimeAgo(log.createdAt)}</p>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
                <div className="p-3 border-t mt-auto">
                  <Button variant="outline" size="sm" className="w-full text-xs h-8">View Audit Log</Button>
                </div>
              </div>
            </div>

            {/* Students Table - Full Width */}
            <div className="rounded-sm border bg-background overflow-hidden">
              <div className="p-4 border-b flex flex-col sm:flex-row justify-between gap-4">
                <div className="flex items-center gap-2">
                  <h3 className="font-semibold">Students</h3>
                  <Tabs value={activeTab} onValueChange={setActiveTab} className="ml-4">
                    <TabsList className="h-8">
                      <TabsTrigger value="all" className="text-xs px-3 h-7">All</TabsTrigger>
                      <TabsTrigger value="overdue" className="text-xs px-3 h-7 data-[state=active]:text-rose-600">Overdue</TabsTrigger>
                      <TabsTrigger value="paid" className="text-xs px-3 h-7 data-[state=active]:text-emerald-600">Paid</TabsTrigger>
                      </TabsList>
                    </Tabs>
                </div>
                    <div className="relative w-full sm:w-64">
                  <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                      <Input 
                        placeholder="Search students..." 
                    className="pl-9 h-9 text-sm" 
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                      />
                    </div>
                  </div>

              {isLoadingStudents ? (
                <div className="flex items-center justify-center py-12">
                  <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
                </div>
              ) : filteredStudents.length === 0 ? (
                <div className="text-center py-12 text-muted-foreground">
                  <p>No students found.</p>
                </div>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="w-[50px]">
                            <Checkbox
                              checked={filteredStudents.filter(s => s.balance > 0).length > 0 && selectedStudentIds.size === filteredStudents.filter(s => s.balance > 0).length}
                              onCheckedChange={toggleAllStudentsSelection}
                              onClick={(e) => e.stopPropagation()}
                            />
                      </TableHead>
                      <TableHead className="w-[60px]">#</TableHead>
                      <TableHead>Student</TableHead>
                      <TableHead className="w-[120px]">Class</TableHead>
                      <TableHead className="w-[150px]">Contact</TableHead>
                      <TableHead className="w-[100px]">Status</TableHead>
                      <TableHead className="w-[140px] text-right">Balance</TableHead>
                      <TableHead className="w-[100px]">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredStudents.map((s, index) => (
                      <TableRow
                        key={s.id}
                        className="cursor-pointer hover:bg-muted/50 transition-colors"
                        onClick={() => setSelectedStudent(s)}
                      >
                        <TableCell onClick={(e) => e.stopPropagation()}>
                              {s.balance > 0 && (
                                <Checkbox
                                  checked={selectedStudentIds.has(s.id)}
                                  onCheckedChange={() => toggleStudentSelection(s.id)}
                                  onClick={(e) => e.stopPropagation()}
                                />
                              )}
                        </TableCell>
                        <TableCell className="text-muted-foreground font-medium">{index + 1}</TableCell>
                        <TableCell>
                              <div className="flex items-center gap-3">
                            <Avatar className="h-9 w-9">
                                  <AvatarImage src={s.avatar} />
                              <AvatarFallback>{s.name[0]}</AvatarFallback>
                                </Avatar>
                                <div>
                              <div className="font-medium">{s.name}</div>
                              <div className="text-xs text-muted-foreground">{s.parentName}</div>
                                </div>
                              </div>
                        </TableCell>
                        <TableCell>
                          <span className="text-sm font-medium">{s.grade}</span>
                          {s.rollNumber && (
                            <div className="text-xs text-muted-foreground">Roll: {s.rollNumber}</div>
                          )}
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-1 text-sm text-muted-foreground">
                            <Phone className="h-3 w-3" />
                            <span className="text-xs">{s.phone}</span>
                          </div>
                        </TableCell>
                        <TableCell>
                          <Badge 
                            variant="outline" 
                            className={`text-xs ${
                              s.status === 'Paid' 
                                ? 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/20 dark:text-emerald-400 dark:border-emerald-900' 
                                : s.status === 'Overdue' 
                                ? 'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/20 dark:text-rose-400 dark:border-rose-900' 
                                : 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/20 dark:text-amber-400 dark:border-amber-900'
                            }`}
                          >
                                {s.status}
                              </Badge>
                        </TableCell>
                        <TableCell className="text-right font-semibold">
                              {formatINR(s.balance)}
                        </TableCell>
                        <TableCell>
                      <Button 
                            size="sm" 
                            variant="ghost"
                            onClick={(e) => {
                              e.stopPropagation();
                              setSelectedStudent(s);
                            }}
                            className="h-7 px-2"
                          >
                            View
                      </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
                               )}
            </div>
          </>
        ) : (
          /* Collection View - Single Student Focus */
          <div className="space-y-6">
            {/* Search Section */}
            <div className="rounded-sm border bg-background p-4">
              <div className="space-y-4">
                <div>
                  <Label className="text-sm font-medium mb-2 block">
                    Search Student
                  </Label>
                  <div className="relative">
                    <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
                    <Input 
                      placeholder="Search by name, roll number, admission number, grade, email, or phone..." 
                      className="pl-10" 
                      value={collectionSearchQuery}
                      onChange={(e) => setCollectionSearchQuery(e.target.value)}
                    />
                  </div>
                </div>
                
                {/* Search Results */}
                {collectionSearchQuery && collectionSearchResults.length > 0 && (
                  <div className="border rounded-sm bg-background max-h-64 overflow-y-auto">
                    {collectionSearchResults.map((student) => (
                      <div
                        key={student.id}
                        onClick={() => {
                          setCollectionSelectedStudent(student);
                          setCollectionSearchQuery("");
                          // Initialize payment data from pending fees
                          if (student.fees && student.fees.length > 0) {
                            const paymentData = student.fees.map(fee => ({
                              feeId: fee.id,
                              feeCategory: fee.category,
                              dueDate: fee.dueDate,
                              totalAmount: fee.amount,
                              paidAmount: fee.paidAmount,
                              balance: fee.balance,
                              paymentAmount: fee.balance.toString(),
                              date: format(new Date(), "dd-MM-yyyy"),
                              remarks: "",
                              selected: false,
                            }));
                            setCollectionPaymentData(paymentData);
                            setCollectionPaymentMode("Cash");
                            setCollectionPaymentDetails({});
                          } else {
                            setCollectionPaymentData([]);
                            setCollectionPaymentMode("Cash");
                            setCollectionPaymentDetails({});
                          }
                        }}
                        className="flex items-center gap-3 p-3 hover:bg-muted/50 cursor-pointer border-b last:border-0"
                      >
                        <Avatar className="h-10 w-10">
                          <AvatarImage src={student.avatar} />
                          <AvatarFallback>{student.name[0]}</AvatarFallback>
                        </Avatar>
                        <div className="flex-1">
                          <p className="font-medium">{student.name}</p>
                          <p className="text-xs text-muted-foreground">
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
                  <div className="text-sm text-muted-foreground text-center py-4">
                    No students found
                  </div>
                )}
              </div>
            </div>

            {/* Student Info & Pending Fees Table */}
            {collectionSelectedStudent ? (
              <div className="rounded-sm border bg-background overflow-hidden">
                {/* Student Info Header */}
                <div className="p-4 border-b bg-muted/30">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-4">
                      <Avatar className="h-14 w-14">
                        <AvatarImage src={collectionSelectedStudent.avatar} />
                        <AvatarFallback className="text-lg">{collectionSelectedStudent.name[0]}</AvatarFallback>
                      </Avatar>
                      <div>
                        <h3 className="text-lg font-semibold">{collectionSelectedStudent.name}</h3>
                        <p className="text-sm text-muted-foreground">
                          {collectionSelectedStudent.grade} • Roll: {collectionSelectedStudent.rollNumber || "N/A"} • Adm: {collectionSelectedStudent.id}
                        </p>
                        <p className="text-xs text-muted-foreground mt-0.5">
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
                          setCollectionSelectedStudent(null);
                          setCollectionPaymentData([]);
                          setCollectionSearchQuery("");
                        }}
                      >
                        <X className="w-4 h-4 mr-2" />
                        Clear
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
                            <th className="px-4 py-2 text-center border border-zinc-200 dark:border-zinc-700 text-xs font-semibold w-20">Action</th>
                          </tr>
                        </thead>
                        <tbody>
                          {collectionSelectedStudent.transactions
                            .filter(tx => tx.status === "Paid")
                            .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
                            .map((transaction) => (
                            <tr key={transaction.id} className="hover:bg-zinc-50 dark:hover:bg-zinc-800/50">
                              <td className="px-4 py-2 border border-zinc-200 dark:border-zinc-700 text-zinc-600 dark:text-zinc-400">
                                {formatDate(transaction.date)}
                              </td>
                              <td className="px-4 py-2 border border-zinc-200 dark:border-zinc-700 font-medium text-zinc-900 dark:text-zinc-100">
                                {transaction.description}
                              </td>
                              <td className="px-4 py-2 border border-zinc-200 dark:border-zinc-700 text-right font-mono text-emerald-600 dark:text-emerald-400">
                                {formatINR(transaction.amount)}
                              </td>
                              <td className="px-4 py-2 border border-zinc-200 dark:border-zinc-700 text-zinc-600 dark:text-zinc-400">
                                {transaction.method}
                              </td>
                              <td className="px-4 py-2 border border-zinc-200 dark:border-zinc-700">
                                <Badge variant="outline" className="bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/20 dark:text-emerald-400">
                                  {transaction.status}
                                </Badge>
                              </td>
                              <td className="px-4 py-2 border border-zinc-200 dark:border-zinc-700 text-center">
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  className="h-7 w-7 text-rose-600 hover:text-rose-700 hover:bg-rose-50 dark:hover:bg-rose-950/20"
                                  onClick={async () => {
                                    if (confirm("Are you sure you want to cancel this transaction? This action cannot be undone.")) {
                                      try {
                                        // TODO: Connect to backend cancel transaction API
                                        toast.info("Cancel transaction functionality will be connected to backend");
                                        // After cancel, refresh student data
                                        // const activeStudents = await getAllActiveStudents();
                                        // setStudents(activeStudents as Student[]);
                                        // if (collectionSelectedStudent?.id === transaction.studentId) {
                                        //   const updated = activeStudents.find(s => s.id === collectionSelectedStudent.id);
                                        //   if (updated) setCollectionSelectedStudent(updated);
                                        // }
                                      } catch (error) {
                                        toastError("Failed to cancel transaction");
                                      }
                                    }
                                  }}
                                >
                                  <X className="w-3 h-3" />
                                </Button>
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
                      <div className="flex items-center justify-between">
                        <h4 className="font-semibold text-zinc-800 dark:text-zinc-200">Pending Fees</h4>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => {
                            // Select all fees
                            setCollectionPaymentData(prev => prev.map(fee => ({ ...fee, selected: true })));
                          }}
                        >
                          <Check className="w-4 h-4 mr-2" />
                          Select All
                        </Button>
                      </div>
                      
                      <div className="overflow-x-auto">
                        <table className="w-full text-sm border-collapse">
                          <thead className="bg-zinc-100 dark:bg-zinc-800">
                            <tr>
                              <th className="px-4 py-3 text-left border border-zinc-200 dark:border-zinc-700 text-xs font-semibold">
                                <Checkbox
                                  checked={collectionPaymentData.length > 0 && collectionPaymentData.every(f => f.selected)}
                                  onCheckedChange={(checked) => {
                                    setCollectionPaymentData(prev => prev.map(fee => ({ ...fee, selected: !!checked })));
                                  }}
                                />
                              </th>
                              <th className="px-4 py-3 text-left border border-zinc-200 dark:border-zinc-700 text-xs font-semibold">Fee Category</th>
                              <th className="px-4 py-3 text-left border border-zinc-200 dark:border-zinc-700 text-xs font-semibold">Due Date</th>
                              <th className="px-4 py-3 text-right border border-zinc-200 dark:border-zinc-700 text-xs font-semibold">Total Amount</th>
                              <th className="px-4 py-3 text-right border border-zinc-200 dark:border-zinc-700 text-xs font-semibold">Paid</th>
                              <th className="px-4 py-3 text-right border border-zinc-200 dark:border-zinc-700 text-xs font-semibold">Balance</th>
                              <th className="px-4 py-3 text-right border border-zinc-200 dark:border-zinc-700 text-xs font-semibold">Payment Amount</th>
                              <th className="px-4 py-3 text-left border border-zinc-200 dark:border-zinc-700 text-xs font-semibold">Date</th>
                              <th className="px-4 py-3 text-left border border-zinc-200 dark:border-zinc-700 text-xs font-semibold">Remarks</th>
                            </tr>
                          </thead>
                          <tbody>
                            {collectionPaymentData.map((fee, index) => (
                              <tr key={fee.feeId} className="hover:bg-zinc-50 dark:hover:bg-zinc-800/50">
                                <td className="px-4 py-3 border border-zinc-200 dark:border-zinc-700">
                                  <Checkbox
                                    checked={fee.selected}
                                    onCheckedChange={(checked) => {
                                      const updated = [...collectionPaymentData];
                                      updated[index].selected = !!checked;
                                      setCollectionPaymentData(updated);
                                    }}
                                  />
                                </td>
                                <td className="px-4 py-3 border border-zinc-200 dark:border-zinc-700 font-medium text-zinc-900 dark:text-zinc-100">
                                  {fee.feeCategory}
                                </td>
                                <td className="px-4 py-3 border border-zinc-200 dark:border-zinc-700 text-zinc-600 dark:text-zinc-400">
                                  {formatDate(fee.dueDate)}
                                </td>
                                <td className="px-4 py-3 border border-zinc-200 dark:border-zinc-700 text-right font-mono text-zinc-900 dark:text-zinc-100">
                                  {formatINR(fee.totalAmount)}
                                </td>
                                <td className="px-4 py-3 border border-zinc-200 dark:border-zinc-700 text-right font-mono text-emerald-600 dark:text-emerald-400">
                                  {formatINR(fee.paidAmount)}
                                </td>
                                <td className="px-4 py-3 border border-zinc-200 dark:border-zinc-700 text-right font-mono font-semibold text-rose-600 dark:text-rose-400">
                                  {formatINR(fee.balance)}
                                </td>
                                <td className="px-4 py-3 border border-zinc-200 dark:border-zinc-700">
                                  <Input
                                    type="number"
                                    value={fee.paymentAmount}
                                    onChange={(e) => {
                                      const updated = [...collectionPaymentData];
                                      const amount = parseFloat(e.target.value) || 0;
                                      updated[index].paymentAmount = amount > fee.balance ? fee.balance.toString() : e.target.value;
                                      setCollectionPaymentData(updated);
                                    }}
                                    placeholder="0"
                                    className="border border-zinc-200 dark:border-zinc-700 text-xs font-mono h-8 w-24"
                                    max={fee.balance}
                                  />
                                </td>
                                <td className="px-4 py-3 border border-zinc-200 dark:border-zinc-700">
                                  <Popover>
                                    <PopoverTrigger asChild>
                                      <Button variant="outline" size="sm" className="h-8 text-xs">
                                        {fee.date}
                                      </Button>
                                    </PopoverTrigger>
                                    <PopoverContent className="w-auto p-0">
                                      <Calendar
                                        mode="single"
                                        selected={(() => {
                                          try {
                                            const [day, month, year] = fee.date.split("-");
                                            return new Date(`${year}-${month}-${day}`);
                                          } catch {
                                            return new Date();
                                          }
                                        })()}
                                        onSelect={(date) => {
                                          if (date) {
                                            const updated = [...collectionPaymentData];
                                            updated[index].date = format(date, "dd-MM-yyyy");
                                            setCollectionPaymentData(updated);
                                          }
                                        }}
                                      />
                                    </PopoverContent>
                                  </Popover>
                                </td>
                                <td className="px-4 py-3 border border-zinc-200 dark:border-zinc-700">
                                  <Input
                                    value={fee.remarks}
                                    onChange={(e) => {
                                      const updated = [...collectionPaymentData];
                                      updated[index].remarks = e.target.value;
                                      setCollectionPaymentData(updated);
                                    }}
                                    placeholder="Remarks..."
                                    className="border border-zinc-200 dark:border-zinc-700 text-xs h-8"
                                  />
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>

                      {/* Payment Method & Details Section */}
                      <div className="pt-4 border-t border-zinc-200 dark:border-zinc-800 space-y-4">
                        <div className="flex items-center justify-between">
                          <div className="text-sm">
                            <span className="text-zinc-600 dark:text-zinc-400">Total Selected: </span>
                            <span className="font-semibold text-zinc-900 dark:text-zinc-100">
                              {formatINR(collectionPaymentData.filter(f => f.selected).reduce((sum, fee) => sum + (parseFloat(fee.paymentAmount) || 0), 0))}
                            </span>
                          </div>
                        </div>

                        {/* Payment Method Selection */}
                        <div className="space-y-3">
                          <div>
                            <Label className="text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-2 block">
                              Payment Method
                            </Label>
                            <Select
                              value={collectionPaymentMode}
                              onValueChange={(value) => {
                                setCollectionPaymentMode(value);
                                setCollectionPaymentDetails({}); // Clear details when method changes
                              }}
                            >
                              <SelectTrigger className="w-full">
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="Cash">Cash</SelectItem>
                                <SelectItem value="Cheque">Cheque</SelectItem>
                                <SelectItem value="DD">DD</SelectItem>
                                <SelectItem value="Bank">Bank Transfer</SelectItem>
                                <SelectItem value="UPI">UPI</SelectItem>
                                <SelectItem value="Credit/Debit Card">Credit/Debit Card</SelectItem>
                              </SelectContent>
                            </Select>
                          </div>

                          {/* Conditional Payment Details Fields */}
                          {collectionPaymentMode === "Cheque" && (
                            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 p-4 bg-zinc-50 dark:bg-zinc-800/50 rounded-lg border border-zinc-200 dark:border-zinc-700">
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
                                <Popover>
                                  <PopoverTrigger asChild>
                                    <Button variant="outline" className="w-full h-9 text-sm justify-start text-left font-normal">
                                      {collectionPaymentDetails.chequeDate || "Select date"}
                                    </Button>
                                  </PopoverTrigger>
                                  <PopoverContent className="w-auto p-0">
                                    <Calendar
                                      mode="single"
                                      selected={collectionPaymentDetails.chequeDate ? (() => {
                                        try {
                                          const [day, month, year] = collectionPaymentDetails.chequeDate!.split("-");
                                          return new Date(`${year}-${month}-${day}`);
                                        } catch {
                                          return undefined;
                                        }
                                      })() : undefined}
                                      onSelect={(date) => {
                                        if (date) {
                                          setCollectionPaymentDetails(prev => ({ ...prev, chequeDate: format(date, "dd-MM-yyyy") }));
                                        }
                                      }}
                                    />
                                  </PopoverContent>
                                </Popover>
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
                            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 p-4 bg-zinc-50 dark:bg-zinc-800/50 rounded-lg border border-zinc-200 dark:border-zinc-700">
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
                                <Popover>
                                  <PopoverTrigger asChild>
                                    <Button variant="outline" className="w-full h-9 text-sm justify-start text-left font-normal">
                                      {collectionPaymentDetails.ddDate || "Select date"}
                                    </Button>
                                  </PopoverTrigger>
                                  <PopoverContent className="w-auto p-0">
                                    <Calendar
                                      mode="single"
                                      selected={collectionPaymentDetails.ddDate ? (() => {
                                        try {
                                          const [day, month, year] = collectionPaymentDetails.ddDate!.split("-");
                                          return new Date(`${year}-${month}-${day}`);
                                        } catch {
                                          return undefined;
                                        }
                                      })() : undefined}
                                      onSelect={(date) => {
                                        if (date) {
                                          setCollectionPaymentDetails(prev => ({ ...prev, ddDate: format(date, "dd-MM-yyyy") }));
                                        }
                                      }}
                                    />
                                  </PopoverContent>
                                </Popover>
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

                          {collectionPaymentMode === "Bank" && (
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 p-4 bg-zinc-50 dark:bg-zinc-800/50 rounded-lg border border-zinc-200 dark:border-zinc-700">
                              <div>
                                <Label className="text-xs text-zinc-600 dark:text-zinc-400 mb-1 block">Bank Name</Label>
                                <Input
                                  value={collectionPaymentDetails.bankNameBank || ""}
                                  onChange={(e) => setCollectionPaymentDetails(prev => ({ ...prev, bankNameBank: e.target.value }))}
                                  placeholder="Enter bank name"
                                  className="h-9 text-sm"
                                />
                              </div>
                              <div>
                                <Label className="text-xs text-zinc-600 dark:text-zinc-400 mb-1 block">Account Number</Label>
                                <Input
                                  value={collectionPaymentDetails.accountNumber || ""}
                                  onChange={(e) => setCollectionPaymentDetails(prev => ({ ...prev, accountNumber: e.target.value }))}
                                  placeholder="Enter account number"
                                  className="h-9 text-sm"
                                />
                              </div>
                              <div className="md:col-span-2">
                                <Label className="text-xs text-zinc-600 dark:text-zinc-400 mb-1 block">Transaction ID</Label>
                                <Input
                                  value={collectionPaymentDetails.transactionId || ""}
                                  onChange={(e) => setCollectionPaymentDetails(prev => ({ ...prev, transactionId: e.target.value }))}
                                  placeholder="Enter transaction ID"
                                  className="h-9 text-sm"
                                />
                              </div>
                            </div>
                          )}

                          {collectionPaymentMode === "UPI" && (
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 p-4 bg-zinc-50 dark:bg-zinc-800/50 rounded-lg border border-zinc-200 dark:border-zinc-700">
                              <div>
                                <Label className="text-xs text-zinc-600 dark:text-zinc-400 mb-1 block">UPI ID</Label>
                                <Input
                                  value={collectionPaymentDetails.upiId || ""}
                                  onChange={(e) => setCollectionPaymentDetails(prev => ({ ...prev, upiId: e.target.value }))}
                                  placeholder="Enter UPI ID"
                                  className="h-9 text-sm"
                                />
                              </div>
                              <div>
                                <Label className="text-xs text-zinc-600 dark:text-zinc-400 mb-1 block">Transaction ID</Label>
                                <Input
                                  value={collectionPaymentDetails.upiTransactionId || ""}
                                  onChange={(e) => setCollectionPaymentDetails(prev => ({ ...prev, upiTransactionId: e.target.value }))}
                                  placeholder="Enter transaction ID"
                                  className="h-9 text-sm"
                                />
                              </div>
                            </div>
                          )}

                          {collectionPaymentMode === "Credit/Debit Card" && (
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 p-4 bg-zinc-50 dark:bg-zinc-800/50 rounded-lg border border-zinc-200 dark:border-zinc-700">
                              <div>
                                <Label className="text-xs text-zinc-600 dark:text-zinc-400 mb-1 block">Card Number (Last 4 digits)</Label>
                                <Input
                                  value={collectionPaymentDetails.cardNumber || ""}
                                  onChange={(e) => setCollectionPaymentDetails(prev => ({ ...prev, cardNumber: e.target.value.replace(/\D/g, "").slice(-4) }))}
                                  placeholder="Last 4 digits"
                                  maxLength={4}
                                  className="h-9 text-sm"
                                />
                              </div>
                              <div>
                                <Label className="text-xs text-zinc-600 dark:text-zinc-400 mb-1 block">Card Type</Label>
                                <Select
                                  value={collectionPaymentDetails.cardType || ""}
                                  onValueChange={(value) => setCollectionPaymentDetails(prev => ({ ...prev, cardType: value }))}
                                >
                                  <SelectTrigger className="h-9 text-sm">
                                    <SelectValue placeholder="Select card type" />
                                  </SelectTrigger>
                                  <SelectContent>
                                    <SelectItem value="Credit">Credit Card</SelectItem>
                                    <SelectItem value="Debit">Debit Card</SelectItem>
                                  </SelectContent>
                                </Select>
                              </div>
                              <div className="md:col-span-2">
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
                        </div>

                        {/* Action Buttons */}
                        <div className="flex gap-2 pt-2">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => {
                              if (!collectionSelectedStudent) return;
                              handleGenerateInvoicePDF(collectionSelectedStudent, collectionPaymentData.filter(f => f.selected));
                            }}
                            disabled={collectionPaymentData.filter(f => f.selected).length === 0}
                          >
                            <FileText className="w-4 h-4 mr-2" />
                            Generate Invoice
                          </Button>
                          <Button
                            size="sm"
                            className="bg-indigo-600 hover:bg-indigo-700 text-white"
                            onClick={async () => {
                              const selectedFees = collectionPaymentData.filter(f => f.selected);
                              if (selectedFees.length === 0) {
                                toastError("Please select at least one fee to process payment");
                                return;
                              }
                              // Validate payment details based on method
                              if (collectionPaymentMode !== "Cash") {
                                if (collectionPaymentMode === "Cheque" && (!collectionPaymentDetails.chequeNumber || !collectionPaymentDetails.bankName)) {
                                  toastError("Please fill all cheque details");
                                  return;
                                }
                                if (collectionPaymentMode === "DD" && (!collectionPaymentDetails.ddNumber || !collectionPaymentDetails.bankNameDD)) {
                                  toastError("Please fill all DD details");
                                  return;
                                }
                                if (collectionPaymentMode === "Bank" && (!collectionPaymentDetails.bankNameBank || !collectionPaymentDetails.transactionId)) {
                                  toastError("Please fill all bank transfer details");
                                  return;
                                }
                                if (collectionPaymentMode === "UPI" && (!collectionPaymentDetails.upiId || !collectionPaymentDetails.upiTransactionId)) {
                                  toastError("Please fill all UPI details");
                                  return;
                                }
                                if (collectionPaymentMode === "Credit/Debit Card" && (!collectionPaymentDetails.cardNumber || !collectionPaymentDetails.cardType)) {
                                  toastError("Please fill all card details");
                                  return;
                                }
                              }
                              toast.info("Process payment functionality will be connected to backend");
                            }}
                            disabled={collectionPaymentData.filter(f => f.selected).length === 0}
                          >
                            <CreditCard className="w-4 h-4 mr-2" />
                            Process Payment
                          </Button>
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="text-center py-12">
                      <CheckCircle2 className="w-12 h-12 text-emerald-500 mx-auto mb-4" />
                      <p className="text-zinc-600 dark:text-zinc-400">No pending fees for this student</p>
                    </div>
                  )}
                </div>
              </div>
            ) : (
              <div className="rounded-sm border bg-background p-12 text-center">
                <FileSpreadsheet className="w-16 h-16 text-muted-foreground mx-auto mb-4" />
                <p className="text-muted-foreground">Search and select a student to view pending fees and process payments</p>
              </div>
            )}
          </div>
        )}
      </div>

      {/* --- SHEET: RECORD PAYMENT --- */}
      <Sheet open={isPaymentSheetOpen} onOpenChange={(open) => { if(!open) { setIsPaymentSheetOpen(false); setPaymentSelectedStudent(null); setPaymentSearchQuery(""); } else { setIsPaymentSheetOpen(true); }}}>
        <SheetContent className="w-full sm:max-w-md bg-white dark:bg-zinc-950 p-0 border-l border-zinc-200 dark:border-zinc-800">
          <div className="h-full flex flex-col">
             <div className="p-6 border-b border-zinc-200 dark:border-zinc-800 bg-zinc-50/50 dark:bg-zinc-900/50">
                <SheetTitle className="text-xl font-bold dark:text-white">Record Payment</SheetTitle>
                <p className="text-sm text-zinc-500 dark:text-zinc-400 mt-1">Receive fees from student.</p>
             </div>
             <div className="flex-1 overflow-y-auto p-6">
                {!paymentSelectedStudent ? (
                  <div className="space-y-6">
                     <div className="relative">
                        <Search className="absolute left-3 top-3 h-4 w-4 text-zinc-400" />
                        <Input autoFocus placeholder="Search student..." className="pl-10 h-11 dark:bg-zinc-900 dark:border-zinc-700" value={paymentSearchQuery} onChange={(e) => setPaymentSearchQuery(e.target.value)} />
                     </div>
                     {paymentSearchQuery && (
                        <div className="space-y-2">
                           {paymentStudentResults.map(student => (
                              <div key={student.id} onClick={() => { setPaymentSelectedStudent(student); setPaymentAmount(student.balance > 0 ? student.balance.toString() : ""); }} className="flex items-center gap-4 p-3 rounded-xl hover:bg-zinc-100 dark:hover:bg-zinc-800 cursor-pointer border border-transparent hover:border-zinc-200 dark:hover:border-zinc-700">
                                 <Avatar className="h-10 w-10 border dark:border-zinc-700"><AvatarImage src={student.avatar} /><AvatarFallback>{student.name[0]}</AvatarFallback></Avatar>
                                 <div className="flex-1"><p className="font-medium text-zinc-900 dark:text-white">{student.name}</p><p className="text-xs text-zinc-500">{student.rollNumber || student.id}</p></div>
                              </div>
                           ))}
                        </div>
                     )}
                  </div>
                ) : (
                   <div className="space-y-6 animate-in fade-in slide-in-from-right-5 duration-200">
                      {successMessage ? (
                         <div className="flex flex-col items-center justify-center py-10 text-center space-y-4">
                            <div className="h-16 w-16 bg-emerald-100 dark:bg-emerald-900/30 text-emerald-600 dark:text-emerald-400 rounded-full flex items-center justify-center"><CheckCircle2 className="w-8 h-8" /></div>
                            <div><h3 className="text-lg font-bold text-zinc-900 dark:text-white">Payment Recorded!</h3></div>
                         </div>
                      ) : (
                         <>
                           <div className="bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-4 flex items-center justify-between">
                              <div className="flex items-center gap-3">
                                 <Avatar className="h-10 w-10"><AvatarImage src={paymentSelectedStudent.avatar} /><AvatarFallback>{paymentSelectedStudent.name[0]}</AvatarFallback></Avatar>
                                 <div><p className="font-bold text-sm dark:text-white">{paymentSelectedStudent.name}</p><p className="text-xs text-zinc-500">{paymentSelectedStudent.id}</p></div>
                              </div>
                              <Button variant="ghost" size="sm" onClick={() => setPaymentSelectedStudent(null)} disabled={isProcessing}><span className="text-xs text-indigo-600 dark:text-indigo-400">Change</span></Button>
                           </div>
                           <div className="space-y-4">
                              <div className="space-y-2"><Label>Amount to Collect</Label><div className="relative"><span className="absolute left-3 top-2.5 text-zinc-500 font-sans">₹</span><Input type="number" className="pl-7 text-lg font-mono" value={paymentAmount} onChange={(e) => setPaymentAmount(e.target.value)} placeholder="0.00" disabled={isProcessing} /></div></div>
                              <div className="space-y-2"><Label>Payment Method</Label><div className="grid grid-cols-3 gap-2">{["UPI", "Cash", "Card"].map((method) => (<div key={method} onClick={() => !isProcessing && setPaymentMethod(method)} className={`cursor-pointer text-center py-3 rounded-lg border text-sm font-medium transition-all ${paymentMethod === method ? 'bg-indigo-50 dark:bg-indigo-900/20 border-indigo-600 text-indigo-700 dark:text-indigo-300' : 'bg-white dark:bg-zinc-900 border-zinc-200 dark:border-zinc-700'}`}>{method}</div>))}</div></div>
                           </div>
                         </>
                      )}
                   </div>
                )}
             </div>
             {paymentSelectedStudent && !successMessage && (
                <div className="p-4 border-t border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 flex gap-3">
                   <Button variant="outline" className="flex-1" onClick={() => setPaymentSelectedStudent(null)} disabled={isProcessing}><ArrowLeft className="w-4 h-4 mr-2" /> Back</Button>
                   <Button 
                     className="flex-[2] bg-indigo-600 hover:bg-indigo-700 text-white" 
                     onClick={handleProcessPayment} 
                     disabled={isProcessing || !paymentAmount || paymentSelectedStudent.balance <= 0}
                   >
                     {isProcessing ? (
                       <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                     ) : paymentSelectedStudent.balance <= 0 ? (
                       "No Outstanding Balance"
                     ) : (
                       `Confirm ${formatINR(parseFloat(paymentAmount || "0"))}`
                     )}
                   </Button>
                </div>
             )}
          </div>
        </SheetContent>
      </Sheet>

      {/* --- SHEET: CREATE INVOICE (New) --- */}
      <Sheet open={isInvoiceSheetOpen} onOpenChange={(open) => { if(!open) { setIsInvoiceSheetOpen(false); setInvoiceSelectedStudent(null); setInvoiceSearchQuery(""); } else { setIsInvoiceSheetOpen(true); }}}>
        <SheetContent className="w-full sm:max-w-md bg-white dark:bg-zinc-950 p-0 border-l border-zinc-200 dark:border-zinc-800">
          <div className="h-full flex flex-col">
             <div className="p-6 border-b border-zinc-200 dark:border-zinc-800 bg-zinc-50/50 dark:bg-zinc-900/50">
                <SheetTitle className="text-xl font-bold dark:text-white">Create Invoice</SheetTitle>
                <p className="text-sm text-zinc-500 dark:text-zinc-400 mt-1">Generate a new fee request.</p>
             </div>
             <div className="flex-1 overflow-y-auto p-6">
                {!invoiceSelectedStudent ? (
                  <div className="space-y-6">
                     <div className="relative">
                        <Search className="absolute left-3 top-3 h-4 w-4 text-zinc-400" />
                        <Input autoFocus placeholder="Search student..." className="pl-10 h-11 dark:bg-zinc-900 dark:border-zinc-700" value={invoiceSearchQuery} onChange={(e) => setInvoiceSearchQuery(e.target.value)} />
                     </div>
                     {invoiceSearchQuery && (
                        <div className="space-y-2">
                           {invoiceStudentResults.map(student => (
                              <div key={student.id} onClick={() => setInvoiceSelectedStudent(student)} className="flex items-center gap-4 p-3 rounded-xl hover:bg-zinc-100 dark:hover:bg-zinc-800 cursor-pointer border border-transparent hover:border-zinc-200 dark:hover:border-zinc-700">
                                 <Avatar className="h-10 w-10 border dark:border-zinc-700"><AvatarImage src={student.avatar} /><AvatarFallback>{student.name[0]}</AvatarFallback></Avatar>
                                 <div className="flex-1"><p className="font-medium text-zinc-900 dark:text-white">{student.name}</p><p className="text-xs text-zinc-500">{student.rollNumber || student.id} • {student.grade}</p></div>
                              </div>
                           ))}
                        </div>
                     )}
                  </div>
                ) : (
                   <div className="space-y-6 animate-in fade-in slide-in-from-right-5 duration-200">
                      {successMessage ? (
                         <div className="flex flex-col items-center justify-center py-10 text-center space-y-4">
                            <div className="h-16 w-16 bg-emerald-100 dark:bg-emerald-900/30 text-emerald-600 dark:text-emerald-400 rounded-full flex items-center justify-center"><CheckCircle2 className="w-8 h-8" /></div>
                            <div><h3 className="text-lg font-bold text-zinc-900 dark:text-white">Invoice Sent!</h3></div>
                         </div>
                      ) : (
                         <>
                           <div className="bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-4 flex items-center justify-between">
                              <div className="flex items-center gap-3">
                                 <Avatar className="h-10 w-10"><AvatarImage src={invoiceSelectedStudent.avatar} /><AvatarFallback>{invoiceSelectedStudent.name[0]}</AvatarFallback></Avatar>
                                 <div><p className="font-bold text-sm dark:text-white">{invoiceSelectedStudent.name}</p><p className="text-xs text-zinc-500">{invoiceSelectedStudent.id}</p></div>
                              </div>
                              <Button variant="ghost" size="sm" onClick={() => setInvoiceSelectedStudent(null)} disabled={isProcessing}><span className="text-xs text-indigo-600 dark:text-indigo-400">Change</span></Button>
                           </div>
                           <div className="space-y-4">
                              <div className="space-y-2">
                                <Label>Fee Category</Label>
                                <Select value={invoiceDescription} onValueChange={setInvoiceDescription} disabled={isProcessing}>
                                  <SelectTrigger className="dark:bg-zinc-900 dark:border-zinc-700">
                                    <SelectValue placeholder="Select category" />
                                  </SelectTrigger>
                                  <SelectContent>
                                    {FEE_CATEGORIES.map((category) => (
                                      <SelectItem key={category} value={category}>
                                        {category}
                                      </SelectItem>
                                    ))}
                                  </SelectContent>
                                </Select>
                              </div>
                              <div className="space-y-2">
                                <Label>Due Date</Label>
                                <Popover open={isCalendarOpen} onOpenChange={setIsCalendarOpen}>
                                  <PopoverTrigger asChild>
                                    <Button
                                      variant="outline"
                                      className={`w-full justify-start text-left font-normal dark:bg-zinc-900 dark:border-zinc-700 ${!invoiceDueDate ? "text-muted-foreground" : ""}`}
                                      disabled={isProcessing}
                                    >
                                      <CalendarIcon className="mr-2 h-4 w-4" />
                                      {invoiceDueDate ? (
                                        formatDate(invoiceDueDate.toISOString())
                                      ) : (
                                        <span>Pick a date</span>
                                      )}
                                    </Button>
                                  </PopoverTrigger>
                                  <PopoverContent className="w-auto p-0 dark:bg-zinc-900 dark:border-zinc-700" align="start">
                                    <Calendar
                                      mode="single"
                                      selected={invoiceDueDate}
                                      onSelect={(date) => {
                                        setInvoiceDueDate(date);
                                        setIsCalendarOpen(false);
                                      }}
                                      initialFocus
                                      className="rounded-lg border border-zinc-200 dark:border-zinc-700 p-2 bg-white dark:bg-zinc-900"
                                      classNames={{
                                        month_caption: "ms-2.5 me-20 justify-start",
                                        nav: "justify-end",
                                      }}
                                    />
                                  </PopoverContent>
                                </Popover>
                              </div>
                              <div className="space-y-2"><Label>Amount</Label><div className="relative"><span className="absolute left-3 top-1.5 text-zinc-500 font-sans">₹</span><Input type="number" className="pl-7 text-lg font-mono" value={invoiceAmount} onChange={(e) => setInvoiceAmount(e.target.value)} placeholder="0.00" disabled={isProcessing} /></div></div>
                           </div>
                         </>
                      )}
                   </div>
                )}
             </div>
             {invoiceSelectedStudent && !successMessage && (
                <div className="p-4 border-t border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 flex gap-3">
                   <Button variant="outline" className="flex-1" onClick={() => setInvoiceSelectedStudent(null)} disabled={isProcessing}><ArrowLeft className="w-4 h-4 mr-2" /> Back</Button>
                   <Button className="flex-[2] bg-indigo-600 hover:bg-indigo-700 text-white" onClick={handleCreateInvoice} disabled={isProcessing || !invoiceAmount || !invoiceDueDate}>{isProcessing ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : `Create Invoice`}</Button>
                </div>
             )}
          </div>
        </SheetContent>
      </Sheet>

      {/* Send Reminders Sheet */}
      <Sheet open={isReminderSheetOpen} onOpenChange={(open) => {
        if (!open) {
          setIsReminderSheetOpen(false);
          setReminderTab("automatic");
          setReminderManualSelectedStudents([]);
          setReminderSearchQuery("");
        } else {
          setIsReminderSheetOpen(true);
        }
      }}>
        <SheetContent className="w-full sm:max-w-md p-0">
          <div className="h-full flex flex-col">
            <div className="p-6 border-b">
              <SheetTitle className="text-xl font-semibold">Send Fee Reminders</SheetTitle>
              <p className="text-sm text-muted-foreground mt-1.5">Select students to send payment reminders.</p>
            </div>
            
            <div className="flex-1 overflow-y-auto p-6">
              <Tabs value={reminderTab} onValueChange={(value) => setReminderTab(value as "automatic" | "manual")} className="w-full">
                <TabsList className="grid w-full grid-cols-2 mb-6">
                  <TabsTrigger value="automatic">Automatic</TabsTrigger>
                  <TabsTrigger value="manual">Manual</TabsTrigger>
                </TabsList>

                {/* Automatic Tab */}
                {reminderTab === "automatic" && (
                  <div className="space-y-6">
                    <RadioGroup value={reminderFilter} onValueChange={(value) => setReminderFilter(value as "overdue" | "dueIn5Days")}>
                      <div className="flex items-center space-x-3 p-4 rounded-sm border hover:bg-muted/50 cursor-pointer transition-colors">
                        <RadioGroupItem value="overdue" id="overdue" />
                        <Label htmlFor="overdue" className="cursor-pointer flex-1">
                          <div>
                            <div className="font-medium">Overdue</div>
                            <div className="text-sm text-muted-foreground">Students with overdue fees</div>
                          </div>
                        </Label>
                      </div>
                      <div className="flex items-center space-x-3 p-4 rounded-sm border hover:bg-muted/50 cursor-pointer transition-colors">
                        <RadioGroupItem value="dueIn5Days" id="dueIn5Days" />
                        <Label htmlFor="dueIn5Days" className="cursor-pointer flex-1">
                          <div>
                            <div className="font-medium">Due in 5 Days</div>
                            <div className="text-sm text-muted-foreground">Fees due within the next 5 days</div>
                          </div>
                        </Label>
                      </div>
                    </RadioGroup>

                    <div className="pt-4 border-t">
                      <div className="flex items-center justify-between mb-3">
                        <p className="text-sm font-medium">
                          Eligible Students: {getEligibleStudentsForReminders.length}
                        </p>
                        {getEligibleStudentsForReminders.length > 5 && (
                          <p className="text-xs text-muted-foreground">Scroll to see all</p>
                        )}
                      </div>
                      {getEligibleStudentsForReminders.length > 0 ? (
                        <div className="space-y-2 max-h-[400px] overflow-y-auto">
                          {getEligibleStudentsForReminders.map(student => (
                            <div key={student.id} className="p-3 rounded-sm border bg-background hover:bg-muted/50 transition-colors">
                              <div className="flex items-center justify-between">
                                <div className="flex items-center gap-3 flex-1 min-w-0">
                                  <Avatar className="h-8 w-8 shrink-0">
                                    <AvatarImage src={student.avatar} />
                                    <AvatarFallback className="text-xs">{student.name[0]}</AvatarFallback>
                                  </Avatar>
                                  <div className="flex-1 min-w-0">
                                    <p className="font-medium text-sm truncate">{student.name}</p>
                                    <p className="text-xs text-muted-foreground">{student.rollNumber || student.id} • {student.grade}</p>
                                  </div>
                                </div>
                                <div className="text-right ml-3 shrink-0">
                                  <p className="font-semibold text-sm text-rose-600 dark:text-rose-400">{formatINR(student.balance)}</p>
                                  {student.dueDate && (
                                    <p className="text-xs text-muted-foreground">Due: {formatDate(student.dueDate)}</p>
                                  )}
                                </div>
                              </div>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <p className="text-sm text-muted-foreground italic">No eligible students found</p>
                      )}
                    </div>
                  </div>
                )}

                {/* Manual Tab */}
                {reminderTab === "manual" && (
                  <div className="space-y-6">
                    <div className="relative">
                      <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
                      <Input 
                        autoFocus 
                        placeholder="Search student..." 
                        className="pl-10" 
                        value={reminderSearchQuery} 
                        onChange={(e) => setReminderSearchQuery(e.target.value)} 
                      />
                    </div>

                    {reminderSearchQuery && reminderSearchResults.length > 0 && (
                      <div className="space-y-2">
                        <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide">Search Results</p>
                        {reminderSearchResults.map(student => (
                          <div 
                            key={student.id} 
                            onClick={() => addStudentToReminder(student)} 
                            className="flex items-center gap-3 p-3 rounded-sm border hover:bg-muted/50 cursor-pointer transition-colors"
                          >
                            <Avatar className="h-10 w-10">
                              <AvatarImage src={student.avatar} />
                              <AvatarFallback>{student.name[0]}</AvatarFallback>
                            </Avatar>
                            <div className="flex-1">
                              <p className="font-medium">{student.name}</p>
                              <p className="text-xs text-muted-foreground">{student.id} • {student.grade}</p>
                            </div>
                            <div className="text-right">
                              <p className="font-semibold text-sm text-rose-600 dark:text-rose-400">{formatINR(student.balance)}</p>
                              <p className="text-xs text-muted-foreground">Outstanding</p>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}

                    {reminderManualSelectedStudents.length > 0 && (
                      <div className="pt-4 border-t">
                        <div className="flex items-center justify-between mb-3">
                          <p className="text-sm font-medium">
                            Selected Students ({reminderManualSelectedStudents.length})
                          </p>
                          <Button 
                            variant="ghost" 
                            size="sm" 
                            className="text-xs h-auto p-1 text-destructive hover:text-destructive"
                            onClick={() => setReminderManualSelectedStudents([])}
                          >
                            Clear All
                          </Button>
                        </div>
                        <div className="space-y-2 max-h-[400px] overflow-y-auto">
                          {reminderManualSelectedStudents.map(student => (
                            <div key={student.id} className="p-3 rounded-sm border bg-background flex items-center justify-between group">
                              <div className="flex items-center gap-3 flex-1">
                                <Avatar className="h-8 w-8">
                                  <AvatarImage src={student.avatar} />
                                  <AvatarFallback className="text-xs">{student.name[0]}</AvatarFallback>
                                </Avatar>
                                <div className="flex-1">
                                  <p className="font-medium text-sm">{student.name}</p>
                                  <p className="text-xs text-muted-foreground">{student.rollNumber || student.id}</p>
                                </div>
                              </div>
                              <div className="text-right mr-2">
                                <p className="font-semibold text-sm text-rose-600 dark:text-rose-400">{formatINR(student.balance)}</p>
                              </div>
                              <Button
                                variant="ghost"
                                size="icon"
                                className="h-7 w-7 opacity-0 group-hover:opacity-100 text-muted-foreground hover:text-destructive"
                                onClick={() => removeStudentFromReminder(student.id)}
                              >
                                <X className="h-4 w-4" />
                              </Button>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {!reminderSearchQuery && reminderManualSelectedStudents.length === 0 && (
                      <div className="text-center py-8">
                        <p className="text-sm text-muted-foreground">Search for students to add them to the reminder list</p>
                      </div>
                    )}
                  </div>
                )}
              </Tabs>
            </div>

            <div className="p-4 border-t flex gap-3">
              <Button 
                variant="outline" 
                className="flex-1" 
                onClick={() => setIsReminderSheetOpen(false)} 
                disabled={isSendingReminders}
              >
                Cancel
              </Button>
              <Button 
                onClick={handleSendReminders} 
                disabled={isSendingReminders || getEligibleStudentsForReminders.length === 0}
                className="flex-[2]"
              >
                {isSendingReminders ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" /> Sending...
                  </>
                ) : (
                  <>
                    <Send className="w-4 h-4 mr-2" /> Send to {getEligibleStudentsForReminders.length} {getEligibleStudentsForReminders.length === 1 ? 'Student' : 'Students'}
                  </>
                )}
              </Button>
            </div>
          </div>
        </SheetContent>
      </Sheet>

      {/* --- DETAILED STUDENT SHEET (With View PDF Link) --- */}
      <Sheet open={!!selectedStudent} onOpenChange={(o) => !o && setSelectedStudent(null)}>
        <SheetContent className="w-full sm:max-w-lg overflow-y-auto p-0">
          {selectedStudent && (
            <>
              <SheetHeader className="p-6 border-b">
                <div className="flex items-center gap-4 mb-4">
                  <Avatar className="h-12 w-12">
                       <AvatarImage src={selectedStudent.avatar} />
                    <AvatarFallback className="bg-primary/10 text-primary">{selectedStudent.name[0]}</AvatarFallback>
                     </Avatar>
                     <div>
                    <SheetTitle className="text-xl font-semibold">{selectedStudent.name}</SheetTitle>
                    <div className="flex items-center gap-2 mt-1">
                      <Badge variant="secondary" className="text-xs">
                        {selectedStudent.grade}
                      </Badge>
                          {selectedStudent.rollNumber && (
                            <>
                          <span className="text-muted-foreground">•</span>
                          <span className="text-xs text-muted-foreground font-mono">{selectedStudent.rollNumber}</span>
                            </>
                          )}
                       </div>
                     </div>
                   </div>
                <div className="flex items-center gap-2">
                  <Badge variant="outline" className={
                    selectedStudent.status === 'Paid' ? 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/20 dark:text-emerald-400' :
                    selectedStudent.status === 'Overdue' ? 'bg-destructive/10 text-destructive border-destructive/20' :
                    'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/20 dark:text-amber-400'
                  }>
                    {selectedStudent.status}
                  </Badge>
                  <Button variant="outline" size="sm" className="flex-1">
                    <Mail className="w-4 h-4 mr-2" /> 
                    Email
                      </Button>
                  <Button variant="outline" size="sm" className="flex-1">
                    <Phone className="w-4 h-4 mr-2" /> 
                    Call
                      </Button>
                   </div>
              </SheetHeader>
  
              <div className="space-y-6 p-6">
                   {/* Financial Snapshot */}
                   <div className="grid grid-cols-2 gap-4">
                  <div className="p-4 rounded-sm border bg-emerald-50 dark:bg-emerald-950/20">
                    <span className="text-xs text-emerald-700 dark:text-emerald-400 font-medium">Total Paid</span>
                    <p className="text-xl font-semibold text-emerald-700 dark:text-emerald-400 mt-1">{formatINR(selectedStudent.paidAmount)}</p>
                    <p className="text-xs text-muted-foreground mt-1">Last: {formatDate(selectedStudent.lastPaymentDate)}</p>
                      </div>
                  <div className="p-4 rounded-sm border bg-destructive/10">
                    <span className="text-xs text-destructive font-medium">Balance Due</span>
                    <p className="text-xl font-semibold text-destructive mt-1">{formatINR(selectedStudent.balance)}</p>
                    <p className="text-xs text-muted-foreground mt-1">
                           {selectedStudent.dueDate ? (() => {
                             const due = new Date(selectedStudent.dueDate);
                             const today = new Date();
                             today.setHours(0, 0, 0, 0);
                             due.setHours(0, 0, 0, 0);
                             if (due < today) {
                               return "Due Immediately";
                             } else if (due.getTime() === today.getTime()) {
                               return "Due Today";
                             } else {
                               return `Due ${formatDate(selectedStudent.dueDate)}`;
                             }
                           })() : "No due date"}
                         </p>
                      </div>
                   </div>
                   
                   {/* All Fees Breakdown */}
                   {selectedStudent.allFees && selectedStudent.allFees.length > 0 && (
                     <div>
                       <div className="flex items-center justify-between mb-4">
                      <h4 className="font-semibold flex items-center gap-2">
                        <FileText className="w-4 h-4 text-muted-foreground" /> All Fees Breakdown
                         </h4>
                      <Badge variant="secondary">
                           {selectedStudent.allFees.length} {selectedStudent.allFees.length === 1 ? 'Fee' : 'Fees'}
                         </Badge>
                       </div>
                       <div className="space-y-3">
                         {selectedStudent.allFees.map((fee) => {
                           const isOverdue = fee.dueDate && new Date(fee.dueDate) < new Date();
                           const isPaid = fee.balance === 0;
                           const isEditing = editingFeeId === fee.id;
                           
                           return (
                          <div key={fee.id} className="border rounded-sm overflow-hidden bg-background">
                               {!isEditing ? (
                              <div className="flex justify-between items-start p-4 hover:bg-muted/50 transition-colors group">
                                   <div className="flex-1">
                                     <div className="flex items-center gap-2 mb-1">
                                    <p className="text-sm font-semibold">{fee.category}</p>
                                       {isOverdue && !isPaid && (
                                      <Badge variant="outline" className="bg-destructive/10 text-destructive border-destructive/20 text-xs">
                                           Overdue
                                         </Badge>
                                       )}
                                       {isPaid && (
                                      <Badge variant="outline" className="bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/20 dark:text-emerald-400 text-xs">
                                           Paid
                                         </Badge>
                                       )}
                                     </div>
                                     <div className="flex items-center gap-2 mt-1">
                                    <p className="text-xs text-muted-foreground">Due: {formatDate(fee.dueDate)}</p>
                                       {fee.paidAmount > 0 && (
                                         <>
                                        <span className="w-1 h-1 bg-muted-foreground rounded-full" />
                                        <p className="text-xs text-muted-foreground">Paid: {formatINR(fee.paidAmount)}</p>
                                         </>
                                       )}
                                     </div>
                                   </div>
                                   <div className="text-right ml-4">
                                  <span className="block text-sm font-semibold">{formatINR(fee.balance)}</span>
                                  <span className="text-xs text-muted-foreground">of {formatINR(fee.amount)}</span>
                                   </div>
                                   <Button
                                     variant="ghost"
                                     size="sm"
                                     className="ml-2"
                                     onClick={() => {
                                       setEditingFeeId(fee.id);
                                       setEditFeeAmount(fee.amount.toString());
                                       setEditFeeDueDate(new Date(fee.dueDate));
                                     }}
                                   >
                                     <Pencil className="w-4 h-4" />
                                   </Button>
                                 </div>
                               ) : (
                              <div className="p-4 space-y-4 bg-muted/30">
                                   <div className="flex items-center justify-between mb-2">
                                  <p className="text-sm font-semibold">{fee.category}</p>
                                     <Button
                                       variant="ghost"
                                       size="sm"
                                       onClick={() => {
                                         setEditingFeeId(null);
                                         setEditFeeAmount("");
                                         setEditFeeDueDate(undefined);
                                       }}
                                       disabled={isUpdatingFee}
                                     >
                                       <X className="w-4 h-4" />
                                     </Button>
                                   </div>
                                   <div className="space-y-3">
                                     <div className="space-y-2">
                                       <Label className="text-xs">Amount</Label>
                                       <div className="relative">
                                      <span className="absolute left-3 top-2.5 text-muted-foreground">₹</span>
                                         <Input
                                           type="number"
                                           className="pl-7"
                                           value={editFeeAmount}
                                           onChange={(e) => setEditFeeAmount(e.target.value)}
                                           placeholder="0"
                                           disabled={isUpdatingFee}
                                         />
                                       </div>
                                       {fee.paidAmount > 0 && (
                                         <p className="text-xs text-amber-600 dark:text-amber-400">
                                           Note: Paid amount is ₹{formatINR(fee.paidAmount)}. New amount must be at least this value.
                                         </p>
                                       )}
                                     </div>
                                     <div className="space-y-2">
                                       <Label className="text-xs">Due Date</Label>
                                       <Popover>
                                         <PopoverTrigger asChild>
                                           <Button
                                             variant="outline"
                                          className={`w-full justify-start text-left font-normal ${!editFeeDueDate ? "text-muted-foreground" : ""}`}
                                             disabled={isUpdatingFee}
                                           >
                                             <CalendarIcon className="mr-2 h-4 w-4" />
                                             {editFeeDueDate ? formatDate(editFeeDueDate.toISOString()) : "Pick a date"}
                                           </Button>
                                         </PopoverTrigger>
                                      <PopoverContent className="w-auto p-0" align="start">
                                           <Calendar
                                             mode="single"
                                             selected={editFeeDueDate}
                                             onSelect={(date) => setEditFeeDueDate(date)}
                                             initialFocus
                                           />
                                         </PopoverContent>
                                       </Popover>
                                     </div>
                                     <div className="flex gap-2 pt-2">
                                       <Button
                                         variant="outline"
                                         className="flex-1"
                                         onClick={() => {
                                           setEditingFeeId(null);
                                           setEditFeeAmount("");
                                           setEditFeeDueDate(undefined);
                                         }}
                                         disabled={isUpdatingFee}
                                       >
                                         Cancel
                                       </Button>
                                       <Button
                                      className="flex-1"
                                         onClick={async () => {
                                           if (!editingFeeId || !selectedStudent) return;
                                           
                                           setIsUpdatingFee(true);
                                           try {
                                             const amount = parseFloat(editFeeAmount);
                                             if (isNaN(amount) || amount < 0) {
                                               toastError("Please enter a valid amount");
                                               return;
                                             }
                                             
                                             if (amount < fee.paidAmount) {
                                               toastError(`Amount cannot be less than paid amount (${formatINR(fee.paidAmount)})`);
                                               return;
                                             }
                                             
                                             const result = await updateFee({
                                               feeId: editingFeeId,
                                               amount: amount !== fee.amount ? amount : undefined,
                                               dueDate: editFeeDueDate && editFeeDueDate.toISOString().split("T")[0] !== fee.dueDate ? editFeeDueDate : undefined,
                                             });
                                             
                                             // Refresh student data
                                             const updatedStudents = await getAllActiveStudents();
                                             setStudents(updatedStudents as Student[]);
                                             
                                             // Update selected student
                                             const updatedStudent = updatedStudents.find(s => s.id === selectedStudent.id);
                                             if (updatedStudent) {
                                               setSelectedStudent(updatedStudent as Student);
                                             }
                                             
                                             setEditingFeeId(null);
                                             setEditFeeAmount("");
                                             setEditFeeDueDate(undefined);
                                             toastSuccess("Fee updated successfully");
                                           } catch (error: any) {
                                             console.error("Error updating fee:", error);
                                             toastError(error.message || "Failed to update fee");
                                           } finally {
                                             setIsUpdatingFee(false);
                                           }
                                         }}
                                         disabled={isUpdatingFee || !editFeeAmount || !editFeeDueDate}
                                       >
                                         {isUpdatingFee ? (
                                           <>
                                             <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                                             Updating...
                                           </>
                                         ) : (
                                           "Save Changes"
                                         )}
                                       </Button>
                                     </div>
                                   </div>
                                 </div>
                               )}
                             </div>
                           );
                         })}
                       </div>
                     </div>
                   )}
                   
                   {/* Transactions */}
                   <div>
                      <div className="flex items-center justify-between mb-4">
                    <h4 className="font-semibold flex items-center gap-2">
                      <FileText className="w-4 h-4 text-muted-foreground" /> Transaction History
                        </h4>
                    <Button variant="link" className="text-xs h-auto p-0">View All</Button>
                      </div>
                      <div className="space-y-3">
                        {selectedStudent.transactions.map((tx) => (
                      <div key={tx.id} className="flex justify-between items-center p-4 border rounded-sm hover:bg-muted/50 transition-colors group">
                             <div className="flex items-center gap-4">
                          <div className="bg-primary/10 p-2.5 rounded-sm text-primary group-hover:scale-105 transition-transform">
                                  <Check className="w-4 h-4" />
                                </div>
                                <div>
                            <p className="text-sm font-semibold">{tx.description}</p>
                                  <div className="flex items-center gap-2 mt-0.5">
                              <p className="text-xs text-muted-foreground">{formatDate(tx.date)}</p>
                              <span className="w-1 h-1 bg-muted-foreground rounded-full" />
                              <p className="text-xs text-muted-foreground">{tx.method}</p>
                                  </div>
                                </div>
                             </div>
                             <div className="text-right">
                          <span className="block text-sm font-semibold">{formatINR(tx.amount)}</span>
                          <Badge variant="outline" className="bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/20 dark:text-emerald-400 text-xs mt-1">
                            {tx.status}
                          </Badge>
                             </div>
                          </div>
                        ))}
                      </div>
                   </div>
                </div>
  
              <div className="sticky bottom-0 left-0 w-full p-6 border-t bg-background">
                   <Button 
                  className="w-full" 
                    disabled={selectedStudent.balance <= 0}
                    onClick={() => handleOpenPaymentSheet(selectedStudent)}
                   >
                     {selectedStudent.balance > 0 ? `Record Payment` : "All Fees Paid"}
                   </Button>
                   <div className="mt-3 flex justify-center">
                     <Button 
                       variant="link" 
                    className="text-xs font-normal h-auto" 
                       onClick={async () => {
                         if (selectedStudent) {
                           await handleDownloadInvoice(selectedStudent);
                         }
                       }}
                     >
                        View Invoice PDF <ChevronRight className="w-3 h-3 ml-1" />
                     </Button>
                </div>
              </div>
            </>
          )}
        </SheetContent>
      </Sheet>

    </div>
  );
}