"use client";

import React, { useState, useMemo, useEffect } from "react";
import { 
  Users, Search, Plus, Filter, MoreHorizontal, Mail, Phone, Briefcase, 
  Calendar, Clock, CheckCircle, CheckCircle2, XCircle, AlertCircle,
  Download, UserCheck, UserX, FileText, Loader2,
  GraduationCap, Shield, MapPin, CreditCard, Edit, Save, Building, Upload, X,
  UserRound, BookOpen, CalendarDays, School
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu";
import {
  Sheet,
  SheetContent,
  SheetTitle,
  SheetHeader,
  SheetDescription,
  SheetTrigger,
} from "@/components/ui/sheet";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Separator } from "@/components/ui/separator";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { Textarea } from "@/components/ui/textarea";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { toastSuccess, toastError } from "@/lib/toast-helpers";
import { getAllStaff } from "@/features/admin/staff/queries/get-all-staff";
import { getStaffAttendanceHistory } from "@/features/admin/staff/queries/get-staff-attendance-history";
import { createStaff } from "@/features/admin/staff/mutations/create-staff";
import { updateStaff } from "@/features/admin/staff/mutations/update-staff";
import { deleteStaff } from "@/features/admin/staff/mutations/delete-staff";
import { getTeacherDetails } from "@/features/admin/teachers/queries/get-teacher-details";
import { ScheduleTable } from "@/components/teacher/schedule-table";

// --- Types ---

import { StaffDesignation } from "@prisma/client";

type StaffRole = StaffDesignation;
type StaffStatus = "Active" | "On Leave" | "Resigned" | "Suspended";
type AttendanceStatus = "Present" | "Absent" | "Late";

interface ScheduleItem {
  time: string;
  subject: string;
  location: string;
}

interface StaffMember {
  id: string;
  name: string;
  email: string;
  phone: string;
  role: StaffRole;
  department: string;
  designation: string;
  joinDate: string;
  status: StaffStatus;
  avatar: string;
  attendanceToday: AttendanceStatus;
  checkInTime?: string | null; // Check-in time from biometric scanner
  checkOutTime?: string | null; // Check-out time from biometric scanner
  performance: number;
  address: string;
  emergencyContact: string;
  biometricId?: string | null; // Biometric ID from ESSL device
  schedule: ScheduleItem[];
}

// --- Mock Data (removed - using database) ---
/*
const INITIAL_STAFF: StaffMember[] = [
  {
    id: "EMP-101",
    name: "Dr. Sarah Wilson",
    email: "sarah.w@school.edu",
    phone: "+1 234-567-8901",
    role: "Teacher",
    department: "Science",
    designation: "Senior Physics Faculty",
    joinDate: "2018-03-15",
    status: "Active",
    avatar: "https://i.pravatar.cc/150?u=10",
    salary: 65000,
    attendanceToday: "Present",
    performance: 92,
    address: "45 Maple Avenue, Springfield",
    emergencyContact: "John Wilson (+1 555-0101)",
    bankAccount: "**** **** **** 4521",
    schedule: [
      { time: "09:00 AM", subject: "Physics (10-A)", location: "Lab 1" },
      { time: "11:00 AM", subject: "Physics (12-B)", location: "Room 302" },
      { time: "02:00 PM", subject: "Science Club", location: "Auditorium" },
    ]
  },
  {
    id: "EMP-102",
    name: "Robert Fox",
    email: "r.fox@school.edu",
    phone: "+1 234-567-8902",
    role: "Admin",
    department: "Administration",
    designation: "Operations Manager",
    joinDate: "2019-06-01",
    status: "Active",
    avatar: "https://i.pravatar.cc/150?u=12",
    salary: 55000,
    attendanceToday: "Present",
    performance: 88,
    address: "88 Oak Street, Springfield",
    emergencyContact: "Maria Fox (+1 555-0102)",
    bankAccount: "**** **** **** 9982",
    schedule: [
      { time: "09:30 AM", subject: "Staff Meeting", location: "Conf Room A" },
      { time: "01:00 PM", subject: "Vendor Review", location: "Office" },
    ]
  },
  {
    id: "EMP-103",
    name: "Emily Chen",
    email: "e.chen@school.edu",
    phone: "+1 234-567-8903",
    role: "Teacher",
    department: "Mathematics",
    designation: "Math Teacher",
    joinDate: "2021-08-20",
    status: "On Leave",
    avatar: "https://i.pravatar.cc/150?u=15",
    salary: 48000,
    attendanceToday: "Absent",
    performance: 95,
    address: "12 Pine Lane, Springfield",
    emergencyContact: "David Chen (+1 555-0103)",
    bankAccount: "**** **** **** 1122",
    schedule: [
      { time: "08:30 AM", subject: "Math (9-C)", location: "Room 101" },
      { time: "10:30 AM", subject: "Math (10-A)", location: "Room 102" },
    ]
  },
  {
    id: "EMP-104",
    name: "James Carter",
    email: "j.carter@school.edu",
    phone: "+1 234-567-8904",
    role: "Support",
    department: "Security",
    designation: "Head of Security",
    joinDate: "2017-01-10",
    status: "Active",
    avatar: "https://i.pravatar.cc/150?u=20",
    salary: 42000,
    attendanceToday: "Present",
    performance: 90,
    address: "55 Elm Street, Springfield",
    emergencyContact: "Sarah Carter (+1 555-0104)",
    bankAccount: "**** **** **** 3344",
    schedule: [
      { time: "07:00 AM", subject: "Gate Check", location: "Main Gate" },
      { time: "12:00 PM", subject: "Lunch Duty", location: "Cafeteria" },
    ]
  },
  {
    id: "EMP-105",
    name: "Anita Roy",
    email: "a.roy@school.edu",
    phone: "+1 234-567-8905",
    role: "Teacher",
    department: "English",
    designation: "English HOD",
    joinDate: "2015-05-12",
    status: "Active",
    avatar: "https://i.pravatar.cc/150?u=25",
    salary: 70000,
    attendanceToday: "Late",
    performance: 96,
    address: "90 Cedar Blvd, Springfield",
    emergencyContact: "Raj Roy (+1 555-0105)",
    bankAccount: "**** **** **** 7766",
    schedule: [
      { time: "09:00 AM", subject: "English (11-A)", location: "Room 204" },
      { time: "11:30 AM", subject: "Literature Club", location: "Library" },
    ]
  },
];
*/

// --- Helper Components ---

const RoleBadge = ({ role }: { role: StaffRole }) => {
  const styles: Record<StaffDesignation, string> = {
    [StaffDesignation.TEACHER]: "bg-blue-100/80 text-blue-600 dark:bg-blue-900/15 dark:text-blue-400",
    [StaffDesignation.ADMIN]: "bg-purple-100/80 text-purple-600 dark:bg-purple-900/15 dark:text-purple-400",
    [StaffDesignation.ATTENDANT]: "bg-orange-100/80 text-orange-600 dark:bg-orange-900/15 dark:text-orange-400",
    [StaffDesignation.DRIVER]: "bg-yellow-100/80 text-yellow-600 dark:bg-yellow-900/15 dark:text-yellow-400",
    [StaffDesignation.IT_MANAGER]: "bg-indigo-100/80 text-indigo-600 dark:bg-indigo-900/15 dark:text-indigo-400",
    [StaffDesignation.ACADEMIC_COORDINATOR]: "bg-green-100/80 text-green-600 dark:bg-green-900/15 dark:text-green-400",
    [StaffDesignation.ADMINISTRATIVE_COORDINATOR]: "bg-pink-100/80 text-pink-600 dark:bg-pink-900/15 dark:text-pink-400",
    [StaffDesignation.FINANCE_COORDINATOR]: "bg-emerald-100/80 text-emerald-600 dark:bg-emerald-900/15 dark:text-emerald-400",
    [StaffDesignation.TRANSPORT_COORDINATOR]: "bg-cyan-100/80 text-cyan-600 dark:bg-cyan-900/15 dark:text-cyan-400",
    [StaffDesignation.SAFETY_COORDINATOR]: "bg-red-100/80 text-red-600 dark:bg-red-900/15 dark:text-red-400",
    [StaffDesignation.GENERAL_ISSUE_COORDINATOR]: "bg-gray-100/80 text-gray-600 dark:bg-gray-900/15 dark:text-gray-400",
  };
  
  const icons: Record<StaffDesignation, typeof Users> = {
    [StaffDesignation.TEACHER]: GraduationCap,
    [StaffDesignation.ADMIN]: Briefcase,
    [StaffDesignation.ATTENDANT]: Shield,
    [StaffDesignation.DRIVER]: Clock,
    [StaffDesignation.IT_MANAGER]: Building,
    [StaffDesignation.ACADEMIC_COORDINATOR]: GraduationCap,
    [StaffDesignation.ADMINISTRATIVE_COORDINATOR]: Briefcase,
    [StaffDesignation.FINANCE_COORDINATOR]: CreditCard,
    [StaffDesignation.TRANSPORT_COORDINATOR]: Clock,
    [StaffDesignation.SAFETY_COORDINATOR]: Shield,
    [StaffDesignation.GENERAL_ISSUE_COORDINATOR]: Users,
  };
  
  const Icon = icons[role] || Users;
  const displayName = role.replace(/_/g, " ");

  return (
    <Badge variant="outline" className={`${styles[role] || styles[StaffDesignation.ATTENDANT]} gap-1.5 !border-0`}>
      <Icon className="w-3 h-3" /> {displayName}
    </Badge>
  );
};

const StatusBadge = ({ status }: { status: StaffStatus }) => {
  if (status === 'Active') return <Badge variant="outline" className="bg-emerald-100/80 text-emerald-600 dark:bg-emerald-900/15 dark:text-emerald-400 !border-0">Active</Badge>;
  if (status === 'On Leave') return <Badge variant="outline" className="bg-amber-100/80 text-amber-600 dark:bg-amber-900/15 dark:text-amber-400 !border-0">On Leave</Badge>;
  if (status === 'Resigned') return <Badge variant="outline" className="bg-gray-100/80 text-gray-600 dark:bg-gray-900/15 dark:text-gray-400 !border-0">Resigned</Badge>;
  return <Badge variant="outline" className="bg-red-100/80 text-red-600 dark:bg-red-900/15 dark:text-red-400 !border-0">Suspended</Badge>;
};

const AttendanceDot = ({ status, checkInTime, checkOutTime }: { status: AttendanceStatus; checkInTime?: string | null; checkOutTime?: string | null }) => {
  const colors = {
    Present: "bg-emerald-400 dark:bg-emerald-500/70",
    Absent: "bg-red-400 dark:bg-red-500/70",
    Late: "bg-amber-400 dark:bg-amber-500/70",
  };
  
  const badgeStyles = {
    Present: "bg-emerald-100/80 text-emerald-600 dark:bg-emerald-900/15 dark:text-emerald-400",
    Absent: "bg-red-100/80 text-red-600 dark:bg-red-900/15 dark:text-red-400",
    Late: "bg-amber-100/80 text-amber-600 dark:bg-amber-900/15 dark:text-amber-400",
  };
  
  const title = `Today: ${status}${checkInTime ? ` | In: ${checkInTime}` : ""}${checkOutTime ? ` | Out: ${checkOutTime}` : ""}`;
  
  return (
    <div className="flex items-center gap-2" title={title}>
      {(status === "Present" || status === "Late") && (
        <div className={`w-2.5 h-2.5 rounded-full ${colors[status]} ring-2 ring-white dark:ring-gray-900`} />
      )}
      <Badge variant="outline" className={`${badgeStyles[status]} gap-1.5 !border-0`}>
        {(status === "Present" || status === "Late") && <CheckCircle className="h-3 w-3" />}
        <span className="text-sm font-medium">{status}</span>
        {checkInTime && (
          <>
            <span className="text-xs text-muted-foreground">•</span>
            <Clock className="h-3 w-3" />
            <span className="text-xs font-mono">{checkInTime}</span>
          </>
        )}
        {checkOutTime && (
          <>
            <span className="text-xs text-muted-foreground">•</span>
            <Clock className="h-3 w-3" />
            <span className="text-xs font-mono text-amber-600 dark:text-amber-400">{checkOutTime}</span>
          </>
        )}
      </Badge>
    </div>
  );
};

const Toast = ({ message, visible }: { message: string, visible: boolean }) => {
  if (!visible) return null;
  return (
    <div className="fixed bottom-6 right-6 z-[100] animate-in slide-in-from-bottom-5 fade-in duration-300">
      <div className="bg-gray-900 dark:bg-white text-white dark:text-gray-900 px-4 py-3 rounded-lg shadow-lg flex items-center gap-3">
        <CheckCircle2 className="w-4 h-4 text-emerald-400 dark:text-emerald-600" />
        <span className="text-sm font-medium">{message}</span>
      </div>
    </div>
  );
};

// --- Main Component ---

export default function StaffManagementPage() {
  // UI State
  const [toastMsg, setToastMsg] = useState({ show: false, msg: "" });

  // Data State
  const [staffList, setStaffList] = useState<StaffMember[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  
  // Filters
  const [searchQuery, setSearchQuery] = useState("");
  const [roleFilter, setRoleFilter] = useState<string>("all");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [attendanceFilter, setAttendanceFilter] = useState<string>("all");

  // Selection & Modals
  const [selectedRows, setSelectedRows] = useState<Set<string>>(new Set());
  const [selectedStaff, setSelectedStaff] = useState<StaffMember | null>(null);
  const [editingStaff, setEditingStaff] = useState<StaffMember | null>(null);
  const [staffToDelete, setStaffToDelete] = useState<StaffMember | null>(null);
  
  // Dialog States
  const [isSheetOpen, setIsSheetOpen] = useState(false);
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  
  // File upload states
  const [pictureFile, setPictureFile] = useState<File | null>(null);
  const [picturePreview, setPicturePreview] = useState<string | null>(null);
  
  // Edit picture states
  const [editPictureFile, setEditPictureFile] = useState<File | null>(null);
  const [editPicturePreview, setEditPicturePreview] = useState<string | null>(null);
  
  // Image URLs for staff pictures (presigned URLs)
  const [imageUrls, setImageUrls] = useState<Record<string, string>>({});
  const [imageLoading, setImageLoading] = useState<Record<string, boolean>>({});
  
  // Attendance history
  const [attendanceHistory, setAttendanceHistory] = useState<Array<{
    id: string;
    date: string;
    checkInTime: string | null;
    checkOutTime: string | null;
    status: string;
    isLate: boolean;
    lateMinutes: number | null;
    workHours: number | null;
    deviceSerialNo: string | null;
    verifyType: string | null;
  }>>([]);
  const [isLoadingAttendance, setIsLoadingAttendance] = useState(false);

  // Teacher details (for teachers only)
  const [teacherDetails, setTeacherDetails] = useState<Awaited<ReturnType<typeof getTeacherDetails>> | null>(null);
  const [isLoadingTeacherDetails, setIsLoadingTeacherDetails] = useState(false);

  // --- Effects ---
  useEffect(() => {
    if (toastMsg.show) {
      const timer = setTimeout(() => setToastMsg({ ...toastMsg, show: false }), 3000);
      return () => clearTimeout(timer);
    }
  }, [toastMsg]);

  // Fetch staff from database
  useEffect(() => {
    const fetchStaff = async () => {
      try {
        setIsLoading(true);
        const staff = await getAllStaff();
        setStaffList(staff);
      } catch (error) {
        console.error("Error fetching staff:", error);
        toastError("Failed to load staff members");
      } finally {
        setIsLoading(false);
      }
    };
    fetchStaff();
  }, []);

  // Fetch presigned URL for selected staff picture only
  useEffect(() => {
    const fetchSelectedStaffPicture = async () => {
      if (!selectedStaff || !selectedStaff.avatar) {
        return;
      }

      // Set loading state
      setImageLoading({ [selectedStaff.id]: true });

      try {
        const response = await fetch(`/api/staff/${selectedStaff.id}/picture`);
        if (response.ok) {
          const data = await response.json();
          setImageUrls((prev) => ({
            ...prev,
            [selectedStaff.id]: data.url,
          }));
        }
      } catch (error) {
        console.error(`Error fetching picture URL for staff ${selectedStaff.id}:`, error);
      } finally {
        setImageLoading((prev) => {
          const newState = { ...prev };
          delete newState[selectedStaff.id];
          return newState;
        });
      }
    };

    const fetchAttendanceHistory = async () => {
      if (!selectedStaff) return;
      
      setIsLoadingAttendance(true);
      try {
        const history = await getStaffAttendanceHistory(selectedStaff.id);
        setAttendanceHistory(history);
      } catch (error) {
        console.error("Error fetching attendance history:", error);
        toastError("Failed to load attendance history");
      } finally {
        setIsLoadingAttendance(false);
      }
    };

    const fetchTeacherDetails = async () => {
      if (!selectedStaff || selectedStaff.role !== StaffDesignation.TEACHER) {
        setTeacherDetails(null);
        return;
      }
      
      setIsLoadingTeacherDetails(true);
      try {
        const details = await getTeacherDetails(selectedStaff.id);
        setTeacherDetails(details);
      } catch (error) {
        console.error("Error fetching teacher details:", error);
        toastError("Failed to load teacher details");
      } finally {
        setIsLoadingTeacherDetails(false);
      }
    };

    if (selectedStaff && isSheetOpen) {
      fetchSelectedStaffPicture();
      fetchAttendanceHistory();
      fetchTeacherDetails();
    }
  }, [selectedStaff, isSheetOpen]);

  // --- Filtering Logic ---
  const filteredStaff = useMemo(() => {
    return staffList.filter(s => {
      const matchesSearch = s.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
                           s.department.toLowerCase().includes(searchQuery.toLowerCase());
      const matchesRole = roleFilter === 'all' ? true : s.role === roleFilter;
      const matchesStatus = statusFilter === 'all' ? true : s.status === statusFilter;
      const matchesAttendance = attendanceFilter === 'all' ? true : s.attendanceToday === attendanceFilter;
      
      return matchesSearch && matchesRole && matchesStatus && matchesAttendance;
    });
  }, [staffList, searchQuery, roleFilter, statusFilter, attendanceFilter]);

  // --- Stats ---
  const stats = useMemo(() => {
    const total = staffList.length;
    const present = staffList.filter(s => s.attendanceToday === 'Present' || s.attendanceToday === 'Late').length;
    const onLeave = staffList.filter(s => s.status === 'On Leave').length;
    return { total, present, onLeave };
  }, [staffList]);

  // --- Actions ---
  const showToast = (msg: string) => setToastMsg({ show: true, msg });

  // Handle picture file selection
  const handlePictureChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      // Validate image type
      if (!file.type.startsWith("image/")) {
        toastError("Please select an image file (JPG, PNG, GIF, or WEBP)");
        return;
      }
      
      // Validate file size (10MB max)
      const fileSizeMB = file.size / (1024 * 1024);
      if (fileSizeMB > 10) {
        toastError("Image size must be less than 10MB");
        return;
      }

      setPictureFile(file);
      
      // Create preview
      const reader = new FileReader();
      reader.onloadend = () => {
        setPicturePreview(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  // Remove picture
  const removePicture = () => {
    setPictureFile(null);
    setPicturePreview(null);
  };

  const handleAddStaff = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingStaff || !pictureFile) {
      toastError("Please select a picture file");
      return;
    }
    
    setIsSubmitting(true);
    try {
      // Create FormData to send file
      const formData = new FormData();
      formData.append("name", editingStaff.name);
      formData.append("email", editingStaff.email);
      formData.append("phone", editingStaff.phone);
      formData.append("role", editingStaff.role);
      formData.append("department", editingStaff.department);
      formData.append("designation", editingStaff.designation);
      formData.append("joinDate", editingStaff.joinDate);
      formData.append("status", editingStaff.status);
      formData.append("address", editingStaff.address);
      formData.append("pictureFile", pictureFile);
      formData.append("aadharNumber", editingStaff.emergencyContact); // Using emergencyContact as temp storage for aadhar
      formData.append("biometricId", editingStaff.biometricId || "");

      const newStaff = await createStaff(formData);
      
      // Refresh from database to ensure consistency
      const refreshedStaff = await getAllStaff();
      setStaffList(refreshedStaff);
      setIsAddOpen(false);
      setEditingStaff(null);
      setPictureFile(null);
      setPicturePreview(null);
      toastSuccess("Staff member added successfully");
    } catch (error: any) {
      console.error("Error adding staff:", error);
      toastError(error.message || "Failed to add staff member");
    } finally {
      setIsSubmitting(false);
    }
  };

  // Handle edit picture file selection
  const handleEditPictureChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      // Validate image type
      if (!file.type.startsWith("image/")) {
        toastError("Please select an image file (JPG, PNG, GIF, or WEBP)");
        return;
      }
      
      // Validate file size (10MB max)
      const fileSizeMB = file.size / (1024 * 1024);
      if (fileSizeMB > 10) {
        toastError("Image size must be less than 10MB");
        return;
      }

      setEditPictureFile(file);
      
      // Create preview
      const reader = new FileReader();
      reader.onloadend = () => {
        setEditPicturePreview(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  // Remove edit picture
  const removeEditPicture = () => {
    setEditPictureFile(null);
    setEditPicturePreview(null);
  };

  const handleOpenEdit = async (staff: StaffMember) => {
    setEditingStaff({ ...staff }); // Clone object to avoid direct mutation before save
    setEditPictureFile(null);
    setEditPicturePreview(null);
    
    // Fetch current image URL if available
    if (staff.avatar) {
      try {
        const response = await fetch(`/api/staff/${staff.id}/picture`);
        if (response.ok) {
          const data = await response.json();
          setEditPicturePreview(data.url);
        }
      } catch (error) {
        console.error("Error fetching picture URL:", error);
      }
    }
    
    setIsEditOpen(true);
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingStaff) return;
    setIsSubmitting(true);
    
    try {
      // Create FormData to send file if new picture is selected
      const formData = new FormData();
      formData.append("id", editingStaff.id);
      formData.append("name", editingStaff.name);
      formData.append("email", editingStaff.email);
      formData.append("phone", editingStaff.phone);
      formData.append("role", editingStaff.role);
      formData.append("department", editingStaff.department);
      formData.append("designation", editingStaff.designation);
      formData.append("joinDate", editingStaff.joinDate);
      formData.append("status", editingStaff.status);
      formData.append("address", editingStaff.address);
      formData.append("biometricId", editingStaff.biometricId || "");

      // Only append picture file if a new one is selected
      if (editPictureFile) {
        formData.append("pictureFile", editPictureFile);
      }
      
      const updatedStaff = await updateStaff(formData);
      
      // Refresh from database to ensure consistency
      const refreshedStaff = await getAllStaff();
      setStaffList(refreshedStaff);
      
      // Clear image URLs cache for this staff to force refresh
      setImageUrls((prev) => {
        const newUrls = { ...prev };
        delete newUrls[editingStaff.id];
        return newUrls;
      });
      
      // If the sheet is open for this person, update that too
      if (selectedStaff?.id === editingStaff.id) {
        const updated = refreshedStaff.find(s => s.id === editingStaff.id);
        if (updated) {
          setSelectedStaff(updated);
          // Fetch new image URL if picture was updated
          if (editPictureFile) {
            try {
              const response = await fetch(`/api/staff/${updated.id}/picture`);
              if (response.ok) {
                const data = await response.json();
                setImageUrls((prev) => ({
                  ...prev,
                  [updated.id]: data.url,
                }));
              }
            } catch (error) {
              console.error("Error fetching updated picture URL:", error);
            }
          }
        }
      }

      setIsEditOpen(false);
      setEditPictureFile(null);
      setEditPicturePreview(null);
      toastSuccess("Staff details updated successfully");
    } catch (error: any) {
      console.error("Error updating staff:", error);
      toastError(error.message || "Failed to update staff member");
    } finally {
      setIsSubmitting(false);
    }
  };

  const toggleRow = (id: string) => {
    const newSelected = new Set(selectedRows);
    if (newSelected.has(id)) newSelected.delete(id);
    else newSelected.add(id);
    setSelectedRows(newSelected);
  };

  const handleDeleteStaff = async () => {
    if (!staffToDelete) return;
    
    setIsSubmitting(true);
    try {
      await deleteStaff(staffToDelete.id);
      
      // Refresh from database
      const refreshedStaff = await getAllStaff();
      setStaffList(refreshedStaff);
      
      // Close sheet if it was open for deleted staff
      if (selectedStaff?.id === staffToDelete.id) {
        setIsSheetOpen(false);
        setSelectedStaff(null);
      }
      
      setIsDeleteOpen(false);
      setStaffToDelete(null);
      toastSuccess("Staff member deleted successfully");
    } catch (error: any) {
      console.error("Error deleting staff:", error);
      toastError(error.message || "Failed to delete staff member");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-background text-foreground font-sans transition-colors duration-300">
      <Toast message={toastMsg.msg} visible={toastMsg.show} />

      {/* --- Header --- */}
      <header className="sticky top-0 z-30 bg-background border-b border-gray-200 dark:border-gray-800 px-6 py-4">
        <div className="max-w-[1600px] mx-auto flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold tracking-tight">Staff Management</h1>
            <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
              Directory, Attendance, and HR Operations
            </p>
          </div>

          <div className="flex items-center gap-3">
            
            <Button variant="outline" className="hidden sm:flex" onClick={() => showToast("CSV Exported")}>
              <Download className="w-4 h-4 mr-2" /> Export
            </Button>
            <Sheet open={isAddOpen} onOpenChange={setIsAddOpen}>
              <SheetTrigger asChild>
                <Button 
                  className="bg-indigo-600 hover:bg-indigo-700 text-white shadow-sm"
                  onClick={() => {
                    setEditingStaff({
                      id: "",
                      name: "",
                      email: "",
                      phone: "",
                      role: StaffDesignation.TEACHER,
                      department: "",
                      designation: "",
                      joinDate: new Date().toISOString().split("T")[0],
                      status: "Active" as StaffStatus,
                      avatar: "",
                      attendanceToday: "Present" as AttendanceStatus,
                      performance: 0,
                      address: "",
                      emergencyContact: "", // Used as temp storage for aadharNumber
                      biometricId: null,
                      schedule: [],
                    });
                    setPictureFile(null);
                    setPicturePreview(null);
                  }}
                >
              <Plus className="w-4 h-4 mr-2" /> Add Staff
            </Button>
              </SheetTrigger>
              <SheetContent side="right" className="w-full sm:max-w-2xl overflow-y-auto ">
                <SheetHeader >
                  <SheetTitle>Add New Staff Member</SheetTitle>
                  <SheetDescription>
                    Fill in the details to add a new staff member. You can upload a picture for the staff member.
                  </SheetDescription>
                </SheetHeader>
                
                {editingStaff && (
                  <form onSubmit={handleAddStaff} className="space-y-6 p-6">
                    {/* Picture Upload */}
                    <div className="space-y-2">
                      <Label htmlFor="picture">
                        Staff Picture (Passport Size) <span className="text-destructive">*</span>
                      </Label>
                      <div className="space-y-2">
                        {picturePreview ? (
                          <div className="flex justify-center">
                            <div className="relative">
                              <div className="w-48 h-48 border-4 border-gray-200 dark:border-gray-700 rounded-lg overflow-hidden bg-white dark:bg-gray-800 shadow-lg">
                                <img
                                  src={picturePreview}
                                  alt="Picture preview"
                                  className="w-full h-full object-cover"
                                />
                              </div>
                              <Button
                                type="button"
                                variant="destructive"
                                size="sm"
                                onClick={removePicture}
                                className="absolute -top-2 -right-2 rounded-full h-8 w-8 p-0 shadow-md"
                              >
                                <X className="h-4 w-4" />
                              </Button>
                            </div>
                          </div>
                        ) : (
                          <div className="flex justify-center">
                            <div className="border-2 border-dashed border-gray-300 dark:border-gray-700 rounded-lg p-8 text-center w-48 h-48 flex flex-col items-center justify-center bg-gray-50 dark:bg-gray-900/50">
                              <Upload className="h-8 w-8 mx-auto mb-2 text-gray-400" />
                              <Label htmlFor="picture" className="cursor-pointer">
                                <span className="text-sm font-medium text-indigo-600 dark:text-indigo-400">
                                  Click to upload
                                </span>
                              </Label>
                              <p className="text-xs text-gray-500 dark:text-gray-400 mt-2">
                                Passport size (2x2)
                              </p>
                              <p className="text-xs text-gray-400 dark:text-gray-500 mt-1">
                                PNG, JPG up to 10MB
                              </p>
                            </div>
                          </div>
                        )}
                        <Input
                          id="picture"
                          type="file"
                          accept="image/*"
                          onChange={handlePictureChange}
                          className="hidden"
                          required
                        />
                        {!picturePreview && (
                          <div className="flex justify-center">
                            <Button
                              type="button"
                              variant="outline"
                              onClick={() => document.getElementById('picture')?.click()}
                              className="mt-2"
                            >
                              <Upload className="h-4 w-4 mr-2" />
                              Select Picture
                            </Button>
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                        <div className="grid gap-2">
                            <Label htmlFor="add-name">Full Name *</Label>
                            <Input 
                                id="add-name"
                                required
                                value={editingStaff.name} 
                                onChange={(e) => setEditingStaff({...editingStaff, name: e.target.value})}
                                placeholder="John Doe"
                            />
                        </div>
                        <div className="grid gap-2">
                            <Label htmlFor="add-email">Email *</Label>
                            <Input 
                                id="add-email"
                                type="email"
                                required
                                value={editingStaff.email} 
                                onChange={(e) => setEditingStaff({...editingStaff, email: e.target.value})}
                                placeholder="john.doe@school.edu"
                            />
                        </div>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                        <div className="grid gap-2">
                            <Label htmlFor="add-phone">Phone *</Label>
                            <Input 
                                id="add-phone"
                                required
                                value={editingStaff.phone} 
                                onChange={(e) => setEditingStaff({...editingStaff, phone: e.target.value})}
                                placeholder="+1 234-567-8900"
                            />
                        </div>
                        <div className="grid gap-2">
                            <Label htmlFor="add-role">Role *</Label>
                            <Select 
                                value={editingStaff.role} 
                                onValueChange={(v) => setEditingStaff({...editingStaff, role: v as StaffRole})}
                            >
                                <SelectTrigger id="add-role"><SelectValue /></SelectTrigger>
                                <SelectContent>
                                    <SelectItem value={StaffDesignation.TEACHER}>Teacher</SelectItem>
                                    <SelectItem value={StaffDesignation.ADMIN}>Admin</SelectItem>
                                    <SelectItem value={StaffDesignation.ATTENDANT}>Attendant</SelectItem>
                                    <SelectItem value={StaffDesignation.DRIVER}>Driver</SelectItem>
                                    <SelectItem value={StaffDesignation.IT_MANAGER}>IT Manager</SelectItem>
                                    <SelectItem value={StaffDesignation.ACADEMIC_COORDINATOR}>Academic Coordinator</SelectItem>
                                    <SelectItem value={StaffDesignation.ADMINISTRATIVE_COORDINATOR}>Administrative Coordinator</SelectItem>
                                    <SelectItem value={StaffDesignation.FINANCE_COORDINATOR}>Finance Coordinator</SelectItem>
                                    <SelectItem value={StaffDesignation.TRANSPORT_COORDINATOR}>Transport Coordinator</SelectItem>
                                    <SelectItem value={StaffDesignation.SAFETY_COORDINATOR}>Safety Coordinator</SelectItem>
                                    <SelectItem value={StaffDesignation.GENERAL_ISSUE_COORDINATOR}>General Issue Coordinator</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                        <div className="grid gap-2">
                            <Label htmlFor="add-department">Department *</Label>
                            <Input 
                                id="add-department"
                                required
                                value={editingStaff.department} 
                                onChange={(e) => setEditingStaff({...editingStaff, department: e.target.value})}
                                placeholder="Science"
                            />
                        </div>
                        <div className="grid gap-2">
                            <Label htmlFor="add-designation">Designation *</Label>
                            <Input 
                                id="add-designation"
                                required
                                value={editingStaff.designation} 
                                onChange={(e) => setEditingStaff({...editingStaff, designation: e.target.value})}
                                placeholder="Senior Physics Faculty"
                            />
                        </div>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                        <div className="grid gap-2">
                            <Label htmlFor="add-joinDate">Join Date *</Label>
                            <Input 
                                id="add-joinDate"
                                type="date"
                                required
                                value={editingStaff.joinDate} 
                                onChange={(e) => setEditingStaff({...editingStaff, joinDate: e.target.value})}
                            />
                        </div>
                        <div className="grid gap-2">
                            <Label htmlFor="add-status">Employment Status *</Label>
                            <Select 
                                value={editingStaff.status} 
                                onValueChange={(v) => setEditingStaff({...editingStaff, status: v as StaffStatus})}
                            >
                                <SelectTrigger id="add-status"><SelectValue /></SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="Active">Active</SelectItem>
                                    <SelectItem value="On Leave">On Leave</SelectItem>
                                    <SelectItem value="Resigned">Resigned</SelectItem>
                                    <SelectItem value="Suspended">Suspended</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>
                    </div>

                    <div className="grid gap-2">
                        <Label htmlFor="add-address">Address *</Label>
                        <Textarea 
                            id="add-address"
                            required
                            value={editingStaff.address} 
                            onChange={(e) => setEditingStaff({...editingStaff, address: e.target.value})}
                            placeholder="123 Main Street, City, State ZIP"
                            rows={3}
                        />
                    </div>

                    <div className="grid gap-2">
                        <Label htmlFor="add-aadhar">Aadhar Number *</Label>
                        <Input 
                            id="add-aadhar"
                            required
                            maxLength={12}
                            minLength={12}
                            value={editingStaff.emergencyContact} 
                            onChange={(e) => {
                                const value = e.target.value.replace(/\D/g, ''); // Only digits
                                if (value.length <= 12) {
                                    setEditingStaff({...editingStaff, emergencyContact: value});
                                }
                            }}
                            placeholder="123456789012"
                        />
                        <p className="text-xs text-gray-500">Must be exactly 12 digits</p>
                    </div>

                    <div className="grid gap-2">
                        <Label htmlFor="add-biometric">Biometric ID (ESSL Scanner)</Label>
                        <Input 
                            id="add-biometric"
                            value={editingStaff.biometricId || ""}
                            onChange={(e) => {
                                setEditingStaff({...editingStaff, biometricId: e.target.value});
                            }}
                            placeholder="Enter biometric ID from ESSL device (e.g., 1, 2, 3...)"
                        />
                        <p className="text-xs text-gray-500">The ID/PIN used in the ESSL fingerprint scanner</p>
                    </div>

                    <div className="flex justify-end gap-3 pt-4">
                        <Button 
                            type="button" 
                            variant="outline" 
                            onClick={() => {
                              setIsAddOpen(false);
                              setEditingStaff(null);
                              setPictureFile(null);
                              setPicturePreview(null);
                            }} 
                            disabled={isSubmitting}
                        >
                            Cancel
                        </Button>
                        <Button 
                            type="submit" 
                            disabled={isSubmitting || !pictureFile} 
                            className="bg-indigo-600 text-white hover:bg-indigo-700"
                        >
                            {isSubmitting ? (
                                <>
                                    <Loader2 className="w-4 h-4 mr-2 animate-spin" /> Adding...
                                </>
                            ) : (
                                "Add Staff"
                            )}
                        </Button>
                    </div>
                  </form>
                )}
              </SheetContent>
            </Sheet>
          </div>
        </div>
      </header>

      <main className="max-w-[1600px] mx-auto p-6 space-y-8">
        
        {/* --- Stats Cards --- */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="p-5 rounded-xl border border-gray-200 dark:border-gray-800 shadow-sm">
            <div className="flex justify-between items-start">
              <div>
                <p className="text-sm font-medium text-gray-500 dark:text-gray-400">Total Workforce</p>
                <h3 className="text-2xl font-bold mt-2">{stats.total}</h3>
              </div>
              <div className="p-2 bg-blue-50 dark:bg-blue-900/20 rounded-lg">
                <Users className="w-5 h-5 text-blue-600 dark:text-blue-400" />
              </div>
            </div>
          </div>

          <div className="p-5 rounded-xl border border-gray-200 dark:border-gray-800 shadow-sm">
            <div className="flex justify-between items-start">
              <div>
                <p className="text-sm font-medium text-gray-500 dark:text-gray-400">Present Today</p>
                <h3 className="text-2xl font-bold mt-2">{stats.present}</h3>
              </div>
              <div className="p-2 bg-emerald-50 dark:bg-emerald-900/20 rounded-lg">
                <UserCheck className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
              </div>
            </div>
          </div>

          <div className="p-5 rounded-xl border border-gray-200 dark:border-gray-800 shadow-sm">
            <div className="flex justify-between items-start">
              <div>
                <p className="text-sm font-medium text-gray-500 dark:text-gray-400">On Leave</p>
                <h3 className="text-2xl font-bold mt-2 text-amber-600">{stats.onLeave}</h3>
              </div>
              <div className="p-2 bg-amber-50 dark:bg-amber-900/20 rounded-lg">
                <Calendar className="w-5 h-5 text-amber-600 dark:text-amber-400" />
              </div>
            </div>
          </div>

        </div>

        {/* --- Filters & Actions --- */}
        <div className="rounded-xl border border-gray-200 dark:border-gray-800 shadow-sm overflow-hidden">
          <div className="p-4 border-b dark:border-gray-800 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            
            {/* Left Side Filters */}
            <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3 w-full lg:w-auto">
               {/* Role Filter */}
              <Select value={roleFilter} onValueChange={setRoleFilter}>
                <SelectTrigger className="w-full sm:w-[150px] bg-background">
                  <div className="flex items-center text-gray-500">
                     <Briefcase className="w-3.5 h-3.5 mr-2" />
                     <SelectValue placeholder="Role" />
                  </div>
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Roles</SelectItem>
                  <SelectItem value={StaffDesignation.TEACHER}>Teachers</SelectItem>
                  <SelectItem value={StaffDesignation.ADMIN}>Admin</SelectItem>
                  <SelectItem value={StaffDesignation.ATTENDANT}>Attendants</SelectItem>
                  <SelectItem value={StaffDesignation.DRIVER}>Drivers</SelectItem>
                  <SelectItem value={StaffDesignation.IT_MANAGER}>IT Managers</SelectItem>
                  <SelectItem value={StaffDesignation.ACADEMIC_COORDINATOR}>Academic Coordinators</SelectItem>
                  <SelectItem value={StaffDesignation.ADMINISTRATIVE_COORDINATOR}>Administrative Coordinators</SelectItem>
                  <SelectItem value={StaffDesignation.FINANCE_COORDINATOR}>Finance Coordinators</SelectItem>
                  <SelectItem value={StaffDesignation.TRANSPORT_COORDINATOR}>Transport Coordinators</SelectItem>
                  <SelectItem value={StaffDesignation.SAFETY_COORDINATOR}>Safety Coordinators</SelectItem>
                  <SelectItem value={StaffDesignation.GENERAL_ISSUE_COORDINATOR}>General Issue Coordinators</SelectItem>
                </SelectContent>
              </Select>

              {/* Status Filter (For finding On Leave staff) */}
              <Select value={statusFilter} onValueChange={setStatusFilter}>
                <SelectTrigger className="w-full sm:w-[150px] bg-background">
                   <div className="flex items-center text-gray-500">
                      <UserX className="w-3.5 h-3.5 mr-2" />
                      <SelectValue placeholder="Status" />
                   </div>
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Status</SelectItem>
                  <SelectItem value="Active">Active</SelectItem>
                  <SelectItem value="On Leave" className="text-amber-600 font-medium">On Leave</SelectItem>
                  <SelectItem value="Resigned">Resigned</SelectItem>
                </SelectContent>
              </Select>

              {/* Attendance Filter */}
              <Select value={attendanceFilter} onValueChange={setAttendanceFilter}>
                <SelectTrigger className="w-full sm:w-[250px] bg-background">
                   <div className="flex items-center text-gray-500">
                      <Clock className="w-3.5 h-3.5 mr-2" />
                      <SelectValue placeholder="Attendance" />
                   </div>
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Attendance</SelectItem>
                  <SelectItem value="Present">Present</SelectItem>
                  <SelectItem value="Absent" className="text-red-600 font-medium">Absent Today</SelectItem>
                  <SelectItem value="Late">Late</SelectItem>
                </SelectContent>
              </Select>
              
              {selectedRows.size > 0 && (
                <Button size="sm" variant="secondary" onClick={() => showToast("Bulk message dialog opened")}>
                  <Mail className="w-4 h-4 mr-2" /> Message ({selectedRows.size})
                </Button>
              )}
            </div>

            {/* Search */}
            <div className="relative w-full lg:w-[300px]">
              <Search className="absolute left-3 top-2.5 h-4 w-4 text-gray-400" />
              <Input 
                placeholder="Search staff name..." 
                className="pl-9 bg-background"
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
              />
            </div>
          </div>

          {/* --- Data Table --- */}
          <div className="rounded-sm overflow-hidden shadow-none">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-[40px]">
                    <Checkbox 
                      className="border-gray-300 dark:border-gray-600"
                      checked={filteredStaff.length > 0 && selectedRows.size === filteredStaff.length}
                      onCheckedChange={() => {
                        if(selectedRows.size === filteredStaff.length) setSelectedRows(new Set());
                        else setSelectedRows(new Set(filteredStaff.map(s => s.id)));
                      }}
                    />
                  </TableHead>
                  <TableHead>Employee</TableHead>
                  <TableHead>Role & Dept</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Attendance</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {isLoading ? (
                  <TableRow>
                    <TableCell colSpan={6} className="h-24 text-center">
                      <Loader2 className="w-6 h-6 animate-spin mx-auto mb-2" />
                      Loading staff members...
                    </TableCell>
                  </TableRow>
                ) : filteredStaff.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={6} className="h-24 text-center">
                      No staff members found matching criteria.
                    </TableCell>
                  </TableRow>
                ) : (
                  filteredStaff.map((staff) => (
                    <TableRow 
                      key={staff.id} 
                      data-state={selectedRows.has(staff.id) && "selected"}
                      className={`cursor-pointer hover:bg-muted/50 ${selectedRows.has(staff.id) ? 'bg-muted' : ''}`}
                      onClick={() => {
                          setSelectedStaff(staff);
                          setIsSheetOpen(true);
                      }}
                    >
                      <TableCell onClick={(e) => e.stopPropagation()}>
                        <Checkbox 
                          className="border-gray-300 dark:border-gray-600"
                          checked={selectedRows.has(staff.id)}
                          onCheckedChange={() => toggleRow(staff.id)}
                        />
                      </TableCell>
                      <TableCell>
                        <div className="font-medium">{staff.name}</div>
                      </TableCell>
                      <TableCell>
                        <RoleBadge role={staff.role} />
                      </TableCell>
                      <TableCell>
                        <StatusBadge status={staff.status} />
                      </TableCell>
                      <TableCell>
                        <AttendanceDot status={staff.attendanceToday} checkInTime={staff.checkInTime} checkOutTime={staff.checkOutTime} />
                      </TableCell>
                      <TableCell className="text-right" onClick={(e) => e.stopPropagation()}>
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" size="icon" className="h-8 w-8">
                              <MoreHorizontal className="w-4 h-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuItem onClick={() => {
                                setSelectedStaff(staff);
                                setIsSheetOpen(true);
                            }}>
                                <FileText className="w-4 h-4 mr-2" /> View Details
                            </DropdownMenuItem>
                            <DropdownMenuItem onClick={() => handleOpenEdit(staff)}>
                                <Edit className="w-4 h-4 mr-2" /> Edit Profile
                            </DropdownMenuItem>
                            <DropdownMenuSeparator />
                            <DropdownMenuItem 
                              className="text-red-600"
                              onClick={(e) => {
                                e.stopPropagation();
                                setStaffToDelete(staff);
                                setIsDeleteOpen(true);
                              }}
                            >
                                <XCircle className="w-4 h-4 mr-2" /> Delete Staff
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
        </div>
      </main>

      {/* --- Edit Staff Sheet --- */}
      <Sheet open={isEditOpen} onOpenChange={setIsEditOpen}>
        <SheetContent side="right" className="w-full sm:max-w-2xl overflow-y-auto">
          <SheetHeader>
            <SheetTitle>Edit Staff Profile</SheetTitle>
            <SheetDescription>
              Update employee information. You can also update the staff picture.
            </SheetDescription>
          </SheetHeader>
          
          {editingStaff && (
            <form onSubmit={handleSaveEdit} className="space-y-6 p-6">
              {/* Picture Upload */}
              <div className="space-y-2">
                <Label htmlFor="edit-picture">
                  Staff Picture (Passport Size)
                </Label>
                <div className="space-y-2">
                  {editPicturePreview ? (
                    <div className="flex justify-center">
                      <div className="relative">
                        <div className="w-48 h-48 border-4 border-gray-200 dark:border-gray-700 rounded-lg overflow-hidden bg-white dark:bg-gray-800 shadow-lg">
                          <img
                            src={editPicturePreview}
                            alt="Picture preview"
                            className="w-full h-full object-cover"
                          />
                        </div>
                        <Button
                          type="button"
                          variant="destructive"
                          size="sm"
                          onClick={removeEditPicture}
                          className="absolute -top-2 -right-2 rounded-full h-8 w-8 p-0 shadow-md"
                        >
                          <X className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                  ) : imageUrls[editingStaff.id] ? (
                    <div className="flex justify-center">
                      <div className="relative">
                        <div className="w-48 h-48 border-4 border-gray-200 dark:border-gray-700 rounded-lg overflow-hidden bg-white dark:bg-gray-800 shadow-lg">
                          <img
                            src={imageUrls[editingStaff.id]}
                            alt={editingStaff.name}
                            className="w-full h-full object-cover"
                          />
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="flex justify-center">
                      <div className="border-2 border-dashed border-gray-300 dark:border-gray-700 rounded-lg p-8 text-center w-48 h-48 flex flex-col items-center justify-center bg-gray-50 dark:bg-gray-900/50">
                        <Upload className="h-8 w-8 mx-auto mb-2 text-gray-400" />
                        <Label htmlFor="edit-picture" className="cursor-pointer">
                          <span className="text-sm font-medium text-indigo-600 dark:text-indigo-400">
                            Click to upload
                          </span>
                        </Label>
                        <p className="text-xs text-gray-500 dark:text-gray-400 mt-2">
                          Passport size (2x2)
                        </p>
                      </div>
                    </div>
                  )}
                  <input
                    id="edit-picture"
                    type="file"
                    accept="image/*"
                    onChange={handleEditPictureChange}
                    className="hidden"
                  />
                  {!editPicturePreview && (
                    <div className="flex justify-center">
                      <Button
                        type="button"
                        variant="outline"
                        onClick={() => document.getElementById('edit-picture')?.click()}
                        className="mt-2"
                      >
                        <Upload className="h-4 w-4 mr-2" />
                        {imageUrls[editingStaff.id] ? "Change Picture" : "Select Picture"}
                      </Button>
                    </div>
                  )}
                </div>
              </div>

                <div className="grid grid-cols-2 gap-4">
                    <div className="grid gap-2">
                  <Label htmlFor="edit-name">Full Name *</Label>
                        <Input 
                    id="edit-name"
                    required
                            value={editingStaff.name} 
                            onChange={(e) => setEditingStaff({...editingStaff, name: e.target.value})}
                        />
                    </div>
                    <div className="grid gap-2">
                  <Label htmlFor="edit-email">Email *</Label>
                        <Input 
                    id="edit-email"
                    type="email"
                    required
                            value={editingStaff.email} 
                            onChange={(e) => setEditingStaff({...editingStaff, email: e.target.value})}
                        />
                    </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                    <div className="grid gap-2">
                  <Label htmlFor="edit-phone">Phone *</Label>
                        <Input 
                    id="edit-phone"
                    required
                    value={editingStaff.phone} 
                    onChange={(e) => setEditingStaff({...editingStaff, phone: e.target.value})}
                  />
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="edit-role">Role *</Label>
                  <Select 
                    value={editingStaff.role} 
                    onValueChange={(v) => setEditingStaff({...editingStaff, role: v as StaffRole})}
                  >
                    <SelectTrigger id="edit-role"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value={StaffDesignation.TEACHER}>Teacher</SelectItem>
                      <SelectItem value={StaffDesignation.ADMIN}>Admin</SelectItem>
                      <SelectItem value={StaffDesignation.ATTENDANT}>Attendant</SelectItem>
                      <SelectItem value={StaffDesignation.DRIVER}>Driver</SelectItem>
                      <SelectItem value={StaffDesignation.IT_MANAGER}>IT Manager</SelectItem>
                      <SelectItem value={StaffDesignation.ACADEMIC_COORDINATOR}>Academic Coordinator</SelectItem>
                      <SelectItem value={StaffDesignation.ADMINISTRATIVE_COORDINATOR}>Administrative Coordinator</SelectItem>
                      <SelectItem value={StaffDesignation.FINANCE_COORDINATOR}>Finance Coordinator</SelectItem>
                      <SelectItem value={StaffDesignation.TRANSPORT_COORDINATOR}>Transport Coordinator</SelectItem>
                      <SelectItem value={StaffDesignation.SAFETY_COORDINATOR}>Safety Coordinator</SelectItem>
                      <SelectItem value={StaffDesignation.GENERAL_ISSUE_COORDINATOR}>General Issue Coordinator</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="grid gap-2">
                  <Label htmlFor="edit-department">Department *</Label>
                  <Input 
                    id="edit-department"
                    required
                            value={editingStaff.department} 
                            onChange={(e) => setEditingStaff({...editingStaff, department: e.target.value})}
                        />
                    </div>
                    <div className="grid gap-2">
                  <Label htmlFor="edit-designation">Designation *</Label>
                        <Input 
                    id="edit-designation"
                    required
                            value={editingStaff.designation} 
                            onChange={(e) => setEditingStaff({...editingStaff, designation: e.target.value})}
                        />
                    </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                    <div className="grid gap-2">
                  <Label htmlFor="edit-joinDate">Join Date *</Label>
                  <Input 
                    id="edit-joinDate"
                    type="date"
                    required
                    value={editingStaff.joinDate} 
                    onChange={(e) => setEditingStaff({...editingStaff, joinDate: e.target.value})}
                  />
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="edit-status">Employment Status *</Label>
                        <Select 
                            value={editingStaff.status} 
                            onValueChange={(v) => setEditingStaff({...editingStaff, status: v as StaffStatus})}
                        >
                    <SelectTrigger id="edit-status"><SelectValue /></SelectTrigger>
                            <SelectContent>
                                <SelectItem value="Active">Active</SelectItem>
                                <SelectItem value="On Leave">On Leave</SelectItem>
                                <SelectItem value="Resigned">Resigned</SelectItem>
                      <SelectItem value="Suspended">Suspended</SelectItem>
                            </SelectContent>
                        </Select>
                    </div>
                </div>

                <div className="grid gap-2">
                <Label htmlFor="edit-address">Address *</Label>
                    <Textarea 
                  id="edit-address"
                  required
                        value={editingStaff.address} 
                        onChange={(e) => setEditingStaff({...editingStaff, address: e.target.value})}
                  rows={3}
                    />
                </div>

                <div className="grid gap-2">
                  <Label htmlFor="edit-biometric">Biometric ID (ESSL Scanner)</Label>
                  <Input 
                    id="edit-biometric"
                    value={editingStaff.biometricId || ""}
                    onChange={(e) => {
                      setEditingStaff({...editingStaff, biometricId: e.target.value});
                    }}
                    placeholder="Enter biometric ID from ESSL device (e.g., 1, 2, 3...)"
                  />
                  <p className="text-xs text-gray-500">The ID/PIN used in the ESSL fingerprint scanner</p>
                </div>

              <div className="flex justify-end gap-3 pt-4">
                <Button 
                  type="button" 
                  variant="outline" 
                  onClick={() => {
                    setIsEditOpen(false);
                    setEditPictureFile(null);
                    setEditPicturePreview(null);
                  }} 
                  disabled={isSubmitting}
                >
                  Cancel
                </Button>
                <Button 
                  type="submit" 
                  disabled={isSubmitting} 
                  className="bg-indigo-600 text-white hover:bg-indigo-700"
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" /> Saving...
                    </>
                  ) : (
                    "Save Changes"
                  )}
                </Button>
            </div>
            </form>
          )}
        </SheetContent>
      </Sheet>

      {/* --- Staff Details Sheet --- */}
      <Sheet open={isSheetOpen} onOpenChange={setIsSheetOpen}>
        <SheetContent className="w-full sm:max-w-md md:max-w-lg p-0 bg-background border-l overflow-y-auto">
          {selectedStaff && (
            <div className="flex flex-col h-full">
              <SheetTitle className="sr-only">{selectedStaff.name} - Staff Details</SheetTitle>
              {/* Profile Header */}
              <div className="p-6 bg-muted/30 border-b dark:border-gray-800 relative">
                 <div className="flex flex-col items-center text-center">
                    <div className="flex justify-center mb-4">
                      {imageLoading[selectedStaff.id] ? (
                        <div className="w-48 h-48 border-4 border-gray-200 dark:border-gray-700 rounded-lg overflow-hidden bg-white dark:bg-gray-800 shadow-lg flex items-center justify-center">
                          <Loader2 className="w-10 h-10 animate-spin text-gray-400" />
                        </div>
                      ) : imageUrls[selectedStaff.id] ? (
                        <div className="w-48 h-48 border-4 border-gray-200 dark:border-gray-700 rounded-lg overflow-hidden bg-white dark:bg-gray-800 shadow-lg">
                          <img
                            src={imageUrls[selectedStaff.id]}
                            alt={selectedStaff.name}
                            className="w-full h-full object-cover"
                          />
                        </div>
                      ) : (
                        <div className="w-48 h-48 border-4 border-gray-200 dark:border-gray-700 rounded-lg overflow-hidden bg-white dark:bg-gray-800 shadow-lg flex items-center justify-center">
                          <span className="text-gray-500 dark:text-gray-400 text-sm">No Image</span>
                        </div>
                      )}
                    </div>
                    <h2 className="text-2xl font-bold tracking-tight">{selectedStaff.name}</h2>
                    <p className="text-gray-500 dark:text-gray-400">{selectedStaff.designation}</p>
                    
                    <div className="flex flex-wrap gap-2 justify-center mt-4">
                       <RoleBadge role={selectedStaff.role} />
                       <StatusBadge status={selectedStaff.status} />
                    </div>
                 </div>
                 
                 <div className="flex justify-center gap-3 mt-6">
                    <Button size="sm" variant="outline" onClick={() => handleOpenEdit(selectedStaff)}>
                      <Edit className="w-4 h-4 mr-2" /> Edit
                    </Button>
                 </div>
              </div>

              {/* Tabs Content */}
              <div className="flex-1">
                <Tabs defaultValue={selectedStaff.role === StaffDesignation.TEACHER ? "subjects" : "personal"} className="w-full text-sm text-muted-foreground">
                    <div className="px-6 pt-4">
                        <TabsList variant="line" className="w-full justify-center gap-6">
                            {selectedStaff.role === StaffDesignation.TEACHER && (
                            <>
                            <TabsTrigger value="subjects" className="gap-2">
                              <BookOpen className="h-4 w-4" />
                              Subjects
                            </TabsTrigger>
                            <TabsTrigger value="schedule" className="gap-2">
                              <CalendarDays className="h-4 w-4" />
                              Schedule
                            </TabsTrigger>
                            </>
                            )}
                            <TabsTrigger value="attendance" className="gap-2">
                              <Clock className="h-4 w-4" />
                              Attendance
                            </TabsTrigger>
                            <TabsTrigger value="personal" className="gap-2">
                              <UserRound className="h-4 w-4" />
                              Personal
                            </TabsTrigger>
                        </TabsList>
                    </div>

                    <div className="p-6">
                        {/* Subjects Tab - Only for Teachers */}
                        {selectedStaff.role === StaffDesignation.TEACHER && (
                        <TabsContent value="subjects" className="mt-0 space-y-4">
                          {isLoadingTeacherDetails ? (
                            <div className="flex items-center justify-center py-8">
                              <Loader2 className="w-6 h-6 animate-spin text-gray-400" />
                            </div>
                          ) : teacherDetails && teacherDetails.subjects.length > 0 ? (
                            <div className="space-y-4">
                              {teacherDetails.subjects.map((subject) => (
                                <div key={subject.id} className="p-4 border rounded-lg">
                                  <div className="flex items-center gap-2 mb-2">
                                    <BookOpen className="w-4 h-4 text-gray-400" />
                                    <h4 className="font-medium">{subject.name}</h4>
                                    {subject.code && (
                                      <Badge variant="outline" className="text-xs">
                                        {subject.code}
                                      </Badge>
                                    )}
                                  </div>
                                  {subject.sections.length > 0 && (
                                    <div className="mt-2 space-y-1">
                                      <p className="text-xs text-gray-500">Teaching in:</p>
                                      <div className="flex flex-wrap gap-2">
                                        {subject.sections.map((section) => (
                                          <Badge key={section.sectionId} variant="secondary" className="text-xs">
                                            {section.gradeName} {section.section}
                                          </Badge>
                                        ))}
                                      </div>
                                    </div>
                                  )}
                                </div>
                              ))}
                            </div>
                          ) : (
                            <div className="text-center py-8 text-gray-500">
                              No subjects assigned yet.
                            </div>
                          )}
                        </TabsContent>
                        )}

                        {/* Schedule Tab - Only for Teachers */}
                        {selectedStaff.role === StaffDesignation.TEACHER && (
                        <TabsContent value="schedule" className="mt-0">
                          {isLoadingTeacherDetails ? (
                            <div className="flex items-center justify-center py-8">
                              <Loader2 className="w-6 h-6 animate-spin text-gray-400" />
                            </div>
                          ) : teacherDetails && teacherDetails.schedule.length > 0 ? (
                            <ScheduleTable events={teacherDetails.schedule} />
                          ) : (
                            <div className="text-center py-8 text-gray-500">
                              No schedule available.
                            </div>
                          )}
                        </TabsContent>
                        )}

                        {/* Attendance History Tab */}
                        <TabsContent value="attendance" className="mt-0">
                          <div className="space-y-4">
                            <div className="flex items-center justify-between">
                              <h3 className="text-sm font-semibold text-gray-500 uppercase tracking-wider">Attendance History</h3>
                              <Badge variant="outline" className="text-xs">
                                Last 30 days
                              </Badge>
                            </div>
                            
                            {isLoadingAttendance ? (
                              <div className="flex items-center justify-center py-8">
                                <Loader2 className="w-6 h-6 animate-spin text-gray-400" />
                              </div>
                            ) : attendanceHistory.length === 0 ? (
                              <div className="text-center py-8 text-gray-500">
                                No attendance records found.
                              </div>
                            ) : (
                              <div className="border rounded-lg overflow-hidden">
                                <Table>
                                  <TableHeader>
                                    <TableRow>
                                      <TableHead className="w-[100px]">Date</TableHead>
                                      <TableHead>Check-In</TableHead>
                                      <TableHead>Check-Out</TableHead>
                                      <TableHead>Status</TableHead>
                                      <TableHead className="text-right">Work Hours</TableHead>
                                    </TableRow>
                                  </TableHeader>
                                  <TableBody>
                                    {attendanceHistory.map((record) => (
                                      <TableRow key={record.id}>
                                        <TableCell className="font-medium">
                                          {new Date(record.date).toLocaleDateString("en-US", {
                                            month: "short",
                                            day: "numeric",
                                            year: "numeric",
                                          })}
                                        </TableCell>
                                        <TableCell>
                                          {record.checkInTime ? (
                                            <div className="flex items-center gap-1.5">
                                              <Clock className="h-3 w-3 text-emerald-600 dark:text-emerald-400" />
                                              <span className="text-sm font-mono">{record.checkInTime}</span>
                                              {record.isLate && record.lateMinutes && (
                                                <Badge variant="outline" className="text-xs bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-900/20 dark:text-amber-400">
                                                  {record.lateMinutes}m late
                                                </Badge>
                                              )}
                                            </div>
                                          ) : (
                                            <span className="text-sm text-gray-400">—</span>
                                          )}
                                        </TableCell>
                                        <TableCell>
                                          {record.checkOutTime ? (
                                            <div className="flex items-center gap-1.5">
                                              <Clock className="h-3 w-3 text-amber-600 dark:text-amber-400" />
                                              <span className="text-sm font-mono">{record.checkOutTime}</span>
                                            </div>
                                          ) : (
                                            <span className="text-sm text-gray-400">—</span>
                                          )}
                                        </TableCell>
                                        <TableCell>
                                          <Badge
                                            variant="outline"
                                            className={
                                              record.status === "Present"
                                                ? "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-900/20 dark:text-emerald-400"
                                                : record.status === "Late"
                                                ? "bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-900/20 dark:text-amber-400"
                                                : record.status === "Absent"
                                                ? "bg-red-50 text-red-700 border-red-200 dark:bg-red-900/20 dark:text-red-400"
                                                : "bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-900/20 dark:text-blue-400"
                                            }
                                          >
                                            {record.status}
                                          </Badge>
                                        </TableCell>
                                        <TableCell className="text-right">
                                          {record.workHours !== null ? (
                                            <span className="text-sm font-medium">{record.workHours.toFixed(1)}h</span>
                                          ) : (
                                            <span className="text-sm text-gray-400">—</span>
                                          )}
                                        </TableCell>
                                      </TableRow>
                                    ))}
                                  </TableBody>
                                </Table>
                              </div>
                            )}
                          </div>
                        </TabsContent>

                        {/* Personal Info Tab */}
                        <TabsContent value="personal" className="mt-0 space-y-5">
                            <div className="space-y-1">
                                <h4 className="text-sm font-medium text-gray-500">Email</h4>
                                <div className="flex items-start gap-2">
                                    <Mail className="w-4 h-4 mt-0.5 text-gray-400" />
                                    <p className="text-sm">{selectedStaff.email}</p>
                                </div>
                            </div>

                            <div className="space-y-1">
                                <h4 className="text-sm font-medium text-gray-500">Phone</h4>
                                <div className="flex items-start gap-2">
                                    <Phone className="w-4 h-4 mt-0.5 text-gray-400" />
                                    <p className="text-sm">{selectedStaff.phone}</p>
                                </div>
                            </div>

                            <div className="space-y-1">
                                <h4 className="text-sm font-medium text-gray-500">Home Address</h4>
                                <div className="flex items-start gap-2">
                                    <MapPin className="w-4 h-4 mt-0.5 text-gray-400" />
                                    <p className="text-sm">{selectedStaff.address}</p>
                                </div>
                            </div>
                            
                            <Separator />
                            
                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <h4 className="text-sm font-medium text-gray-500">Join Date</h4>
                                    <p className="text-sm">{selectedStaff.joinDate}</p>
                                </div>
                                <div>
                                    <h4 className="text-sm font-medium text-gray-500">Employee ID</h4>
                                    <p className="text-sm">{selectedStaff.id}</p>
                                </div>
                            </div>

                            {selectedStaff.role === StaffDesignation.TEACHER && teacherDetails && teacherDetails.classTeacherSections.length > 0 && (
                              <>
                                <Separator />
                                <div className="space-y-2">
                                  <h4 className="text-sm font-medium text-gray-500">Class Teacher For</h4>
                                  <div className="space-y-2">
                                    {teacherDetails.classTeacherSections.map((section) => (
                                      <div key={section.id} className="flex items-center gap-2 p-2 bg-muted/50 rounded">
                                        <School className="w-4 h-4 text-gray-400" />
                                        <span className="text-sm">
                                          {section.gradeName} {section.section} ({section.studentCount} students)
                                        </span>
                                      </div>
                                    ))}
                                  </div>
                                </div>
                              </>
                            )}
                        </TabsContent>
                    </div>
                </Tabs>
              </div>
            </div>
          )}
        </SheetContent>
      </Sheet>

      {/* --- Delete Confirmation Dialog --- */}
      <Dialog open={isDeleteOpen} onOpenChange={setIsDeleteOpen}>
        <DialogContent className="sm:max-w-[425px]">
          <DialogHeader>
            <DialogTitle>Delete Staff Member</DialogTitle>
            <DialogDescription>
              Are you sure you want to delete {staffToDelete?.name}? This action cannot be undone.
              {staffToDelete && (staffToDelete.role === StaffDesignation.DRIVER || staffToDelete.role === StaffDesignation.TRANSPORT_COORDINATOR) && (
                <span className="block mt-2 text-amber-600 dark:text-amber-400 text-sm">
                  Note: If this staff member is assigned to transport routes, deletion will fail.
                </span>
              )}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => {
              setIsDeleteOpen(false);
              setStaffToDelete(null);
            }} disabled={isSubmitting}>
              Cancel
            </Button>
            <Button 
              variant="destructive" 
              onClick={handleDeleteStaff} 
              disabled={isSubmitting}
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" /> Deleting...
                </>
              ) : (
                "Delete"
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}