"use client"

import * as React from "react"
import { useRouter } from "next/navigation"
import {
  ColumnDef,
  ColumnFiltersState,
  flexRender,
  getCoreRowModel,
  getFilteredRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  SortingState,
  useReactTable,
  VisibilityState,
} from "@tanstack/react-table"
import { ArrowUpDown, ChevronDown, MoreHorizontal, Ban, Download, FileDown, Info, Edit, Save, X, Trash2, FileText, CheckCircle2, Phone, Mail, Calendar, MapPin, CreditCard, Star, User, Copy, MessageCircle, Cake, Globe, Cross, Heart, Briefcase, Baby } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Separator } from "@/components/ui/separator"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { Badge } from "@/components/Badge"
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetFooter,
} from "@/components/ui/sheet"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Label } from "@/components/ui/label"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { toastSuccess, toastError } from "@/lib/toast-helpers"
import jsPDF from "jspdf"
import autoTable from "jspdf-autotable"
import { getAllStudents } from "@/features/admin/students/queries/get-all-students"
import { getStudentDetails } from "@/features/admin/students/queries/get-student-details"
import { updateStudent } from "@/features/admin/students/mutations/update-student"

type Role = "STUDENT" | "TEACHER" | "ADMIN"

export type Student = {
  id: string
  firstName: string
  lastName: string
  displayName: string
  email: string
  role: Role
  department: string
  address: string
  suspended: boolean
  grade?: string
  section?: string
  mobileNumber?: string
  dateOfBirth?: string | null
  gender?: string
  admissionClass?: string
  rollNumber?: string | null
  suspendedAt?: string | null
  suspendedReason?: string | null
  suspendedBy?: string | null
  unsuspendedAt?: string | null
  unsuspendedBy?: string | null
}

export type StudentFullDetails = {
  id: string
  firstName: string
  lastName: string
  middleName: string | null
  admissionClass: string
  dateOfBirth: string | null
  mobileNumber: string
  gender: string
  primaryEmail: string
  grade: string
  section: string
  rollNumber: string | null
  motherTongue: string | null
  placeOfBirth: string | null
  secondLanguage: string | null
  thirdLanguage: string | null
  bloodGroup: string | null
  identificationMarks: string | null
  caste: string | null
  religion: string | null
  category: string | null
  nationality: string | null
  aadhaarNumber: string
  requiresSchoolTransport: boolean
  parentStatus: string
  residentialAddress: string | null
  residentialPinCode: string | null
  residentialPhoneNumber: string | null
  permanentAddress: string | null
  permanentPinCode: string | null
  permanentPhoneNumber: string | null
  fatherTitle: string | null
  fatherName: string | null
  fatherDateOfBirth: string | null
  fatherAadhaarNumber: string | null
  fatherEmail: string | null
  fatherPhoneNumber: string | null
  fatherQualification: string | null
  fatherOccupation: string | null
  motherTitle: string | null
  motherName: string | null
  motherDateOfBirth: string | null
  motherAadhaarNumber: string | null
  motherEmail: string | null
  motherPhoneNumber: string | null
  motherQualification: string | null
  motherOccupation: string | null
  guardianName: string | null
  guardianRelation: string | null
  guardianPhoneNumber: string | null
  previousSchoolName: string | null
  previousSchoolAddress: string | null
  previousSchoolStandardPassed: string | null
  previousSchoolTcNumber: string | null
  previousSchoolBoard: string | null
  previousSchoolRollNumber: string | null
  previousSchoolReasonForLeaving: string | null
  suspendedAt: string | null
  suspendedReason: string | null
  suspendedBy: string | null
  unsuspendedAt: string | null
  unsuspendedBy: string | null
  createdAt: string | null
  updatedAt: string | null
  admissionFiles?: Array<{
    id: string
    name: string
    s3Key: string
    size: number
    mimeType: string | null
    createdAt: string | null
  }>
}

interface UpdateStudentData {
  firstName: string
  lastName: string
  role: Role
  department: string
  address: string
  suspended: boolean
}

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

export default function StudentsPage() {
  const router = useRouter()
  const [students, setStudents] = React.useState<Student[]>([])
  const [isLoading, setIsLoading] = React.useState(true)
  const [sorting, setSorting] = React.useState<SortingState>([])
  const [columnFilters, setColumnFilters] = React.useState<ColumnFiltersState>([])
  const [columnVisibility, setColumnVisibility] = React.useState<VisibilityState>({})
  const [rowSelection, setRowSelection] = React.useState({})
  const [selectedStudentId, setSelectedStudentId] = React.useState<string | null>(null)
  const [sheetOpen, setSheetOpen] = React.useState(false)
  const [editFormData, setEditFormData] = React.useState<UpdateStudentData | null>(null)
  const [suspendDialogOpen, setSuspendDialogOpen] = React.useState(false)
  const [studentToSuspend, setStudentToSuspend] = React.useState<Student | null>(null)
  const [suspendReason, setSuspendReason] = React.useState("")
  
  // Student info view states
  const [viewStudentId, setViewStudentId] = React.useState<string | null>(null)
  const [viewStudentOpen, setViewStudentOpen] = React.useState(false)
  const [viewFullDetails, setViewFullDetails] = React.useState(false)
  const [fullStudentDetails, setFullStudentDetails] = React.useState<StudentFullDetails | null>(null)
  const [loadingFullDetails, setLoadingFullDetails] = React.useState(false)
  const [isEditing, setIsEditing] = React.useState(false)
  const [editStudentData, setEditStudentData] = React.useState<Partial<StudentFullDetails> | null>(null)
  const [saving, setSaving] = React.useState(false)
  const [editSheetOpen, setEditSheetOpen] = React.useState(false)

  // Filter states
  const [globalFilter, setGlobalFilter] = React.useState("")
  const [statusFilter, setStatusFilter] = React.useState("all")

  // Fetch students from database
  React.useEffect(() => {
    const fetchStudents = async () => {
      try {
        setIsLoading(true)
        const data = await getAllStudents()
        setStudents(data)
      } catch (error) {
        console.error("Error fetching students:", error)
        toastError("Failed to load students")
      } finally {
        setIsLoading(false)
      }
    }
    fetchStudents()
  }, [])

  // Fetch full student details when needed
  const fetchFullStudentDetails = React.useCallback(async (studentId: string) => {
    try {
      setLoadingFullDetails(true)
      const data = await getStudentDetails(studentId)
      setFullStudentDetails(data as StudentFullDetails)
      setViewFullDetails(true)
    } catch (error) {
      console.error("Error fetching student details:", error)
      const errorMessage = error instanceof Error ? error.message : "Failed to load student details"
      toastError(errorMessage)
    } finally {
      setLoadingFullDetails(false)
    }
  }, [])

  // Handle row click to navigate to student detail page
  const handleRowClick = React.useCallback((student: Student) => {
    router.push(`/admin/students/${student.id}`)
  }, [router])

  // Handle delete admission file
  const handleDeleteFile = React.useCallback(async (fileId: string) => {
    if (!viewStudentId) return
    
    try {
      const response = await fetch(`/api/students/${viewStudentId}/files?fileId=${fileId}`, {
        method: "DELETE",
      })
      
      if (!response.ok) {
        throw new Error("Failed to delete file")
      }
      
      toastSuccess("File deleted successfully")
      
      // Refresh student details
      if (viewFullDetails && fullStudentDetails) {
        await fetchFullStudentDetails(viewStudentId)
      }
    } catch (error) {
      console.error("Error deleting file:", error)
      toastError("Failed to delete file")
    }
  }, [viewStudentId, viewFullDetails, fullStudentDetails, fetchFullStudentDetails])

  // Handle save student edits
  const handleSaveStudent = React.useCallback(async () => {
    if (!viewStudentId || !editStudentData) return

    try {
      setSaving(true)
      // Only pass fields that can be updated
      const updateParams: any = {
        id: viewStudentId,
        ...editStudentData,
      }
      // Ensure null values are handled correctly
      if (updateParams.suspendedReason === null) {
        updateParams.suspendedReason = null
      }
      await updateStudent(updateParams)

      // Refresh student details
      const updatedData = await getStudentDetails(viewStudentId)
      setFullStudentDetails(updatedData as StudentFullDetails)
      setIsEditing(false)
      setEditStudentData(null)
      toastSuccess("Student updated successfully")
      
      // Refresh students list
      const studentsData = await getAllStudents()
      setStudents(studentsData)
    } catch (error) {
      console.error("Error updating student:", error)
      const errorMessage = error instanceof Error ? error.message : "Failed to update student"
      toastError(errorMessage)
    } finally {
      setSaving(false)
    }
  }, [viewStudentId, editStudentData])

  // Helper function to get initials
  const getInitials = React.useCallback((name: string) => {
    return name
      .split(" ")
      .map((n) => n[0])
      .join("")
      .toUpperCase()
      .slice(0, 2)
  }, [])

  // Handle start editing - open edit sheet with fresh data
  const handleStartEdit = React.useCallback(async () => {
    if (!viewStudentId) return
    
    try {
      setLoadingFullDetails(true)
      setEditStudentData(null) // Clear old data
      
      // Always fetch fresh data to ensure we have the latest
      const data = await getStudentDetails(viewStudentId)
      
      // Convert enum values to display values for form
      const formData: any = { ...data };
      
      // Convert blood group enum to display value
      if (formData.bloodGroup) {
        const originalValue = String(formData.bloodGroup).trim();
        const converted = enumToDisplayBloodGroup(originalValue);
        formData.bloodGroup = (converted || originalValue) as any;
        console.log("🩸 Blood Group - Original:", originalValue, "→ Converted:", converted);
      }
      
      // Convert category enum to display value
      if (formData.category) {
        formData.category = (enumToDisplayCategory(formData.category) || formData.category) as any;
      }
      
      // Convert father occupation enum to display value
      if (formData.fatherOccupation) {
        formData.fatherOccupation = (enumToDisplayOccupation(formData.fatherOccupation) || formData.fatherOccupation) as any;
      }
      
      // Convert mother occupation enum to display value
      if (formData.motherOccupation) {
        formData.motherOccupation = (enumToDisplayOccupation(formData.motherOccupation) || formData.motherOccupation) as any;
      }
      
      console.log("📝 Edit Sheet - Setting form data:", {
        id: formData.id,
        firstName: formData.firstName,
        bloodGroup: formData.bloodGroup,
        category: formData.category,
      });
      
      // Set edit data and open sheet
      setEditStudentData(formData)
      setEditSheetOpen(true)
    } catch (error) {
      console.error("Error fetching student details for editing:", error)
      toastError("Failed to load student details for editing")
    } finally {
      setLoadingFullDetails(false)
    }
  }, [viewStudentId])

  // Debug effect to log editStudentData changes
  React.useEffect(() => {
    if (editStudentData && isEditing) {
      console.log("📊 editStudentData updated:", {
        bloodGroup: editStudentData.bloodGroup,
        category: editStudentData.category,
        firstName: editStudentData.firstName,
        lastName: editStudentData.lastName,
      });
    }
  }, [editStudentData, isEditing]);

  // Handle cancel editing - close sheet
  const handleCancelEdit = React.useCallback(() => {
    setEditSheetOpen(false)
    setEditStudentData(null)
    setLoadingFullDetails(false)
  }, [])
  
  // Handle save from edit sheet
  const handleSaveFromSheet = React.useCallback(async () => {
    if (!editStudentData || !editStudentData.id) return

    try {
      setSaving(true)
      
      // Only send fields that can be updated
      const updateData: any = {
        id: editStudentData.id,
        firstName: editStudentData.firstName,
        lastName: editStudentData.lastName,
        middleName: editStudentData.middleName,
        primaryEmail: editStudentData.primaryEmail,
        mobileNumber: editStudentData.mobileNumber,
        gender: editStudentData.gender,
        dateOfBirth: editStudentData.dateOfBirth,
        bloodGroup: editStudentData.bloodGroup,
        category: editStudentData.category,
        aadhaarNumber: editStudentData.aadhaarNumber,
        nationality: editStudentData.nationality,
        residentialAddress: editStudentData.residentialAddress,
        fatherName: editStudentData.fatherName,
        fatherPhoneNumber: editStudentData.fatherPhoneNumber,
        fatherEmail: editStudentData.fatherEmail,
        fatherOccupation: editStudentData.fatherOccupation,
        motherName: editStudentData.motherName,
        motherPhoneNumber: editStudentData.motherPhoneNumber,
        motherEmail: editStudentData.motherEmail,
        motherOccupation: editStudentData.motherOccupation,
      };
      
      await updateStudent(updateData)

      toastSuccess("Student updated successfully")
      
      // Close sheet
      setEditSheetOpen(false)
      setEditStudentData(null)
      
      // Refresh students list
      const studentsData = await getAllStudents()
      setStudents(studentsData)
      
      // Refresh full details if they're being viewed
      if (viewStudentId && viewFullDetails) {
        const updatedData = await getStudentDetails(viewStudentId)
        setFullStudentDetails(updatedData as StudentFullDetails)
      }
    } catch (error) {
      console.error("Error updating student:", error)
      const errorMessage = error instanceof Error ? error.message : "Failed to update student"
      toastError(errorMessage)
    } finally {
      setSaving(false)
    }
  }, [editStudentData, viewStudentId, viewFullDetails])

  const handleEdit = React.useCallback((student: Student) => {
    setEditFormData({
      firstName: student.firstName,
      lastName: student.lastName,
      role: student.role,
      department: student.department,
      address: student.address,
      suspended: student.suspended,
    })
    setSelectedStudentId(student.id)
    setSheetOpen(true)
  }, [])

  const handleSuspend = React.useCallback((student: Student) => {
    setStudentToSuspend(student)
    setSuspendReason("")
    setSuspendDialogOpen(true)
  }, [])

  const confirmSuspend = async () => {
    if (!studentToSuspend) return

    if (!suspendReason.trim()) {
      toastError("Please provide a reason for suspension")
      return
    }

    try {
      // Call the update mutation to suspend the student
      // suspendedBy will be automatically set by the mutation from the current user
      await updateStudent({
        id: studentToSuspend.id,
        suspended: true,
        suspendedReason: suspendReason.trim(),
      })

      // Refresh the students list
      const studentsData = await getAllStudents()
      setStudents(studentsData)
      
      toastSuccess("Student suspended successfully")
      setSuspendDialogOpen(false)
      setStudentToSuspend(null)
      setSuspendReason("")
      setSheetOpen(false)
      setEditFormData(null)
      setSelectedStudentId(null)
    } catch (error) {
      console.error("Failed to suspend student:", error)
      const errorMessage = error instanceof Error ? error.message : "Failed to suspend student"
      toastError(errorMessage)
    }
  }

  const handleUnsuspend = async (student: Student) => {
    if (!confirm("Are you sure you want to unsuspend this student?")) {
      return
    }

    try {
      await updateStudent({
        id: student.id,
        suspended: false,
      })

      // Refresh the students list
      const studentsData = await getAllStudents()
      setStudents(studentsData)
      
      toastSuccess("Student unsuspended successfully")
    } catch (error) {
      console.error("Failed to unsuspend student:", error)
      const errorMessage = error instanceof Error ? error.message : "Failed to unsuspend student"
      toastError(errorMessage)
    }
  }

  const handleSave = async () => {
    if (!selectedStudentId || !editFormData) return

    try {
      await new Promise((resolve) => setTimeout(resolve, 300))
      setStudents((prev) =>
        prev.map((s) =>
          s.id === selectedStudentId
            ? {
                ...s,
                ...editFormData,
                displayName: `${editFormData.firstName} ${editFormData.lastName}`,
              }
            : s
        )
      )
      toastSuccess("Student updated successfully")
      setSheetOpen(false)
      setEditFormData(null)
      setSelectedStudentId(null)
    } catch (error) {
      console.error("Failed to update student:", error)
      toastError("Failed to update student")
    }
  }

  const exportToCSV = () => {
    try {
      // Get all students (not just filtered/paginated)
      const headers = [
        "Name",
        "Email",
        "Class",
        "Role",
        "Address",
        "Status",
      ]
      const rows = students.map((student) => [
        student.displayName,
        student.email,
        student.department,
        student.role,
        student.address,
        student.suspended ? "Suspended" : "Active",
      ])

      const csvContent = [
        headers.join(","),
        ...rows.map((row) => row.map((cell) => `"${cell}"`).join(",")),
      ].join("\n")

      const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" })
      const link = document.createElement("a")
      const url = URL.createObjectURL(blob)
      link.setAttribute("href", url)
      link.setAttribute("download", `students_${new Date().toISOString().split("T")[0]}.csv`)
      link.style.visibility = "hidden"
      document.body.appendChild(link)
      link.click()
      document.body.removeChild(link)
      toastSuccess("Students exported to CSV successfully")
    } catch (error) {
      console.error("Failed to export CSV:", error)
      toastError("Failed to export CSV")
    }
  }

  const exportToPDF = () => {
    try {
      const doc = new jsPDF()
      
      // Add title
      doc.setFontSize(18)
      doc.text("Student Management Report", 14, 22)
      doc.setFontSize(11)
      doc.text(`Generated on: ${new Date().toLocaleDateString()}`, 14, 30)

      // Prepare data
      const tableData = students.map((student) => [
        student.displayName,
        student.email,
        student.department,
        student.role,
        student.address,
        student.suspended ? "Suspended" : "Active",
      ])

      autoTable(doc, {
        head: [["Name", "Email", "Class", "Role", "Address", "Status"]],
        body: tableData,
        startY: 35,
        styles: { fontSize: 9 },
        headStyles: { fillColor: [66, 139, 202] },
        alternateRowStyles: { fillColor: [245, 245, 245] },
      })

      doc.save(`students_${new Date().toISOString().split("T")[0]}.pdf`)
      toastSuccess("Students exported to PDF successfully")
    } catch (error) {
      console.error("Failed to export PDF:", error)
      toastError("Failed to export PDF")
    }
  }

  const columns = React.useMemo<ColumnDef<Student>[]>(
    () => [
      {
        id: "select",
        header: ({ table }) => (
          <Checkbox
            checked={
              table.getIsAllPageRowsSelected() ||
              (table.getIsSomePageRowsSelected() && "indeterminate")
            }
            onCheckedChange={(value) => table.toggleAllPageRowsSelected(!!value)}
            aria-label="Select all"
          />
        ),
        cell: ({ row }) => (
          <Checkbox
            checked={row.getIsSelected()}
            onCheckedChange={(value) => row.toggleSelected(!!value)}
            onClick={(e) => e.stopPropagation()}
            aria-label="Select row"
          />
        ),
        enableSorting: false,
        enableHiding: false,
      },
      {
        id: "serialNumber",
        header: "S.No.",
        cell: ({ row, table }) => {
          const pageIndex = table.getState().pagination.pageIndex
          const pageSize = table.getState().pagination.pageSize
          return <div className="font-medium">{(pageIndex * pageSize) + row.index + 1}</div>
        },
        enableSorting: false,
        enableHiding: false,
      },
      {
        accessorKey: "displayName",
        header: ({ column }) => {
          return (
            <Button
              variant="ghost"
              onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
            >
              Name
              <ArrowUpDown className="ml-2 h-4 w-4" />
            </Button>
          )
        },
        cell: ({ row }) => (
          <div className="font-medium">{row.getValue("displayName")}</div>
        ),
        filterFn: (row, id, value) => {
          const name = row.getValue(id) as string
          return name.toLowerCase().includes(value.toLowerCase())
        },
      },
      {
        accessorKey: "email",
        header: ({ column }) => {
          return (
            <Button
              variant="ghost"
              onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
            >
              Email
              <ArrowUpDown className="ml-2 h-4 w-4" />
            </Button>
          )
        },
        cell: ({ row }) => <div className="lowercase">{row.getValue("email")}</div>,
        filterFn: (row, id, value) => {
          const email = row.getValue(id) as string
          return email.toLowerCase().includes(value.toLowerCase())
        },
      },
      {
        accessorKey: "department",
        header: "Class",
        cell: ({ row }) => <div>{row.getValue("department")}</div>,
        filterFn: (row, id, value) => {
          if (!value || value === "all") return true
          const department = row.getValue(id) as string
          return department.toLowerCase().includes(value.toLowerCase())
        },
      },
      {
        accessorKey: "role",
        header: "Role",
        cell: ({ row }) => (
          <Badge variant="default">{row.getValue("role")}</Badge>
        ),
      },
      {
        accessorKey: "suspended",
        header: "Status",
        cell: ({ row }) => {
          const suspended = row.getValue("suspended") as boolean
          return suspended ? (
            <Badge variant="error">Suspended</Badge>
          ) : (
            <Badge variant="success">Active</Badge>
          )
        },
        filterFn: (row, id, value) => {
          if (value === "all") return true
          const suspended = row.getValue(id) as boolean
          if (value === "active") return !suspended
          if (value === "suspended") return suspended
          return true
        },
      },
    ],
    [handleEdit, handleSuspend]
  )

  // Filter students based on search query
  const filteredStudents = React.useMemo(() => {
    if (!globalFilter) {
      return students
    }
    
    const search = globalFilter.toLowerCase()
    return students.filter((student) => {
      return (
        student.displayName?.toLowerCase().includes(search) ||
        student.email?.toLowerCase().includes(search) ||
        student.department?.toLowerCase().includes(search) ||
        student.role?.toLowerCase().includes(search) ||
        student.address?.toLowerCase().includes(search) ||
        false
      )
    })
  }, [students, globalFilter])

  // Update column filters when status filter changes
  React.useEffect(() => {
    const filters: ColumnFiltersState = []
    
    if (statusFilter && statusFilter !== "all") {
      filters.push({ id: "suspended", value: statusFilter })
    }
    
    setColumnFilters(filters)
  }, [statusFilter])

  const table = useReactTable({
    data: filteredStudents,
    columns,
    onSortingChange: setSorting,
    onColumnFiltersChange: setColumnFilters,
    getCoreRowModel: getCoreRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    onColumnVisibilityChange: setColumnVisibility,
    onRowSelectionChange: setRowSelection,
    state: {
      sorting,
      columnFilters,
      columnVisibility,
      rowSelection,
    },
  })

  // Get current student for sheet view
  const currentStudent = viewStudentId ? students.find((s) => s.id === viewStudentId) : null

  return (
    <div className="p-6 md:p-8 max-w-[1600px] mx-auto space-y-6">
      <h1 className="text-2xl font-semibold text-gray-900 dark:text-gray-50">
        Student Management
      </h1>

      <div className="flex items-center gap-3 flex-wrap">
        {/* Search and Filter */}
        <Input
          placeholder="Search students..."
          value={globalFilter}
          onChange={(event) => setGlobalFilter(event.target.value)}
          className="max-w-sm"
        />
        <Select value={statusFilter} onValueChange={setStatusFilter}>
          <SelectTrigger className="w-[180px]">
            <SelectValue placeholder="Filter by status" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Status</SelectItem>
            <SelectItem value="active">Active</SelectItem>
            <SelectItem value="suspended">Suspended</SelectItem>
          </SelectContent>
        </Select>
        
        {/* Action Buttons */}
        <div className="flex items-center gap-2 ml-auto">
          <Button
            variant="outline"
            onClick={exportToCSV}
          >
            <Download className="mr-2 h-4 w-4" />
            Export CSV
          </Button>
          <Button
            variant="outline"
            onClick={exportToPDF}
          >
            <FileDown className="mr-2 h-4 w-4" />
            Export PDF
          </Button>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline">
                Columns <ChevronDown className="ml-2 h-4 w-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              {table
                .getAllColumns()
                .filter((column) => column.getCanHide())
                .map((column) => {
                  // Map column id to display name
                  const displayName = column.id === "department" ? "Class" : column.id;
                  return (
                    <DropdownMenuCheckboxItem
                      key={column.id}
                      className="capitalize"
                      checked={column.getIsVisible()}
                      onCheckedChange={(value) =>
                        column.toggleVisibility(!!value)
                      }
                    >
                      {displayName}
                    </DropdownMenuCheckboxItem>
                  )
                })}
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>
      <div className="rounded-sm overflow-hidden shadow-none border border-gray-200 dark:border-gray-800">
        <Table>
          <TableHeader>
            {table.getHeaderGroups().map((headerGroup) => (
              <TableRow key={headerGroup.id}>
                {headerGroup.headers.map((header) => {
                  return (
                    <TableHead key={header.id}>
                      {header.isPlaceholder
                        ? null
                        : flexRender(
                            header.column.columnDef.header,
                            header.getContext()
                          )}
                    </TableHead>
                  )
                })}
              </TableRow>
            ))}
          </TableHeader>
          <TableBody>
            {isLoading ? (
              <TableRow>
                <TableCell
                  colSpan={columns.length}
                  className="h-24 text-center bg-background"
                >
                  Loading students...
                </TableCell>
              </TableRow>
            ) : table.getRowModel().rows?.length ? (
              table.getRowModel().rows.map((row) => (
                <TableRow
                  key={row.id}
                  data-state={row.getIsSelected() && "selected"}
                  onClick={() => handleRowClick(row.original)}
                  className="cursor-pointer hover:bg-muted/50"
                >
                  {row.getVisibleCells().map((cell) => (
                    <TableCell key={cell.id}>
                      {flexRender(
                        cell.column.columnDef.cell,
                        cell.getContext()
                      )}
                    </TableCell>
                  ))}
                </TableRow>
              ))
            ) : (
              <TableRow>
                <TableCell
                  colSpan={columns.length}
                  className="h-24 text-center"
                >
                  No results.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>
      <div className="flex items-center justify-end space-x-2 py-4">
        <div className="text-muted-foreground flex-1 text-sm">
          {table.getFilteredSelectedRowModel().rows.length} of{" "}
          {table.getFilteredRowModel().rows.length} row(s) selected.
        </div>
        <div className="space-x-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => table.previousPage()}
            disabled={!table.getCanPreviousPage()}
          >
            Previous
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => table.nextPage()}
            disabled={!table.getCanNextPage()}
          >
            Next
          </Button>
        </div>
      </div>

      <Sheet open={sheetOpen} onOpenChange={setSheetOpen}>
        <SheetContent side="right" className="w-full sm:max-w-lg overflow-y-auto p-6">
          <SheetHeader>
            <SheetTitle>Edit Student</SheetTitle>
          </SheetHeader>
          {editFormData && (
            <>
              {!editFormData.suspended && (
                <Button
                  variant="destructive"
                  onClick={() => {
                    const student = students.find((s) => s.id === selectedStudentId)
                    if (student) {
                      handleSuspend(student)
                    }
                  }}
                  className="w-full mb-4"
                >
                  <Ban className="mr-2 h-4 w-4" />
                  Suspend Student
                </Button>
              )}
              <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="firstName">First Name</Label>
                  <Input
                    id="firstName"
                    value={editFormData.firstName}
                    onChange={(e) =>
                      setEditFormData({
                        ...editFormData,
                        firstName: e.target.value,
                      })
                    }
                  />
                </div>
                <div>
                  <Label htmlFor="lastName">Last Name</Label>
                  <Input
                    id="lastName"
                    value={editFormData.lastName}
                    onChange={(e) =>
                      setEditFormData({
                        ...editFormData,
                        lastName: e.target.value,
                      })
                    }
                  />
                </div>
              </div>
              <div>
                <Label htmlFor="role">Role</Label>
                <Select
                  value={editFormData.role}
                  onValueChange={(value) =>
                    setEditFormData({
                      ...editFormData,
                      role: value as Role,
                    })
                  }
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="STUDENT">Student</SelectItem>
                    <SelectItem value="TEACHER">Teacher</SelectItem>
                    <SelectItem value="ADMIN">Admin</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label htmlFor="department">Class</Label>
                <Input
                  id="department"
                  value={editFormData.department}
                  onChange={(e) =>
                    setEditFormData({
                      ...editFormData,
                      department: e.target.value,
                    })
                  }
                />
              </div>
              <div>
                <Label htmlFor="address">Address</Label>
                <Input
                  id="address"
                  value={editFormData.address}
                  onChange={(e) =>
                    setEditFormData({
                      ...editFormData,
                      address: e.target.value,
                    })
                  }
                />
              </div>
            </div>
            </>
          )}
          <SheetFooter>
            <Button variant="outline" onClick={() => setSheetOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleSave}>Save</Button>
          </SheetFooter>
        </SheetContent>
      </Sheet>

      {/* Edit Student Sheet */}
      <Sheet open={editSheetOpen} onOpenChange={(open) => {
        setEditSheetOpen(open)
        if (!open) {
          setEditStudentData(null)
          setLoadingFullDetails(false)
        }
      }}>
        <SheetContent side="right" className="w-full sm:max-w-2xl overflow-y-auto">
          <SheetHeader>
            <SheetTitle>Edit Student</SheetTitle>
          </SheetHeader>
          
          {loadingFullDetails ? (
            <div className="flex items-center justify-center py-12">
              <div className="text-center">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-4"></div>
                <p className="text-sm text-muted-foreground">Loading student data...</p>
              </div>
            </div>
          ) : editStudentData ? (
            <div className="mt-6 space-y-6">
              {/* Student Name */}
              <div className="grid grid-cols-3 gap-4">
                <div className="space-y-2">
                  <Label>First Name *</Label>
                  <Input
                    value={editStudentData.firstName || ""}
                    onChange={(e) => setEditStudentData({ ...editStudentData, firstName: e.target.value })}
                  />
                </div>
                <div className="space-y-2">
                  <Label>Middle Name</Label>
                  <Input
                    value={editStudentData.middleName || ""}
                    onChange={(e) => setEditStudentData({ ...editStudentData, middleName: e.target.value || null })}
                  />
                </div>
                <div className="space-y-2">
                  <Label>Last Name *</Label>
                  <Input
                    value={editStudentData.lastName || ""}
                    onChange={(e) => setEditStudentData({ ...editStudentData, lastName: e.target.value })}
                  />
                </div>
              </div>

              {/* Basic Info */}
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Email *</Label>
                  <Input
                    type="email"
                    value={editStudentData.primaryEmail || ""}
                    onChange={(e) => setEditStudentData({ ...editStudentData, primaryEmail: e.target.value })}
                  />
                </div>
                <div className="space-y-2">
                  <Label>Mobile Number *</Label>
                  <Input
                    value={editStudentData.mobileNumber || ""}
                    onChange={(e) => setEditStudentData({ ...editStudentData, mobileNumber: e.target.value })}
                  />
                </div>
              </div>

              {/* Personal Details */}
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Gender *</Label>
                  <Select
                    value={editStudentData.gender || ""}
                    onValueChange={(value) => setEditStudentData({ ...editStudentData, gender: value })}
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
                  <Label>Date of Birth *</Label>
                  <Input
                    type="date"
                    value={editStudentData.dateOfBirth ? editStudentData.dateOfBirth.split('T')[0] : ""}
                    onChange={(e) => setEditStudentData({ ...editStudentData, dateOfBirth: e.target.value || null })}
                  />
                </div>
              </div>

              {/* Blood Group & Category */}
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Blood Group</Label>
                  <Select
                    value={editStudentData.bloodGroup ? String(editStudentData.bloodGroup) : ""}
                    onValueChange={(value) => {
                      console.log("🩸 Sheet Blood Group changed to:", value);
                      setEditStudentData({ ...editStudentData, bloodGroup: value || null })
                    }}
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
                  <Label>Category</Label>
                  <Select
                    value={editStudentData.category || ""}
                    onValueChange={(value) => setEditStudentData({ ...editStudentData, category: value || null })}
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

              {/* Additional Info */}
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Aadhaar Number</Label>
                  <Input
                    value={editStudentData.aadhaarNumber || ""}
                    onChange={(e) => setEditStudentData({ ...editStudentData, aadhaarNumber: e.target.value })}
                    maxLength={12}
                  />
                </div>
                <div className="space-y-2">
                  <Label>Nationality</Label>
                  <Input
                    value={editStudentData.nationality || ""}
                    onChange={(e) => setEditStudentData({ ...editStudentData, nationality: e.target.value || null })}
                  />
                </div>
              </div>

              {/* Address */}
              <div className="space-y-2">
                <Label>Residential Address</Label>
                <Textarea
                  value={editStudentData.residentialAddress || ""}
                  onChange={(e) => setEditStudentData({ ...editStudentData, residentialAddress: e.target.value || null })}
                  rows={3}
                />
              </div>

              {/* Father Details */}
              <Separator />
              <h3 className="font-semibold">Father's Information</h3>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Father's Name</Label>
                  <Input
                    value={editStudentData.fatherName || ""}
                    onChange={(e) => setEditStudentData({ ...editStudentData, fatherName: e.target.value || null })}
                  />
                </div>
                <div className="space-y-2">
                  <Label>Father's Phone</Label>
                  <Input
                    value={editStudentData.fatherPhoneNumber || ""}
                    onChange={(e) => setEditStudentData({ ...editStudentData, fatherPhoneNumber: e.target.value || null })}
                  />
                </div>
                <div className="space-y-2">
                  <Label>Father's Email</Label>
                  <Input
                    type="email"
                    value={editStudentData.fatherEmail || ""}
                    onChange={(e) => setEditStudentData({ ...editStudentData, fatherEmail: e.target.value || null })}
                  />
                </div>
                <div className="space-y-2">
                  <Label>Father's Occupation</Label>
                  <Select
                    value={editStudentData.fatherOccupation || ""}
                    onValueChange={(value) => setEditStudentData({ ...editStudentData, fatherOccupation: value || null })}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select occupation" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Business">Business</SelectItem>
                      <SelectItem value="Service">Service</SelectItem>
                      <SelectItem value="Teaching">Teaching</SelectItem>
                      <SelectItem value="Self-employed">Self-employed</SelectItem>
                      <SelectItem value="Retired">Retired</SelectItem>
                      <SelectItem value="Other">Other</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              {/* Mother Details */}
              <Separator />
              <h3 className="font-semibold">Mother's Information</h3>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Mother's Name</Label>
                  <Input
                    value={editStudentData.motherName || ""}
                    onChange={(e) => setEditStudentData({ ...editStudentData, motherName: e.target.value || null })}
                  />
                </div>
                <div className="space-y-2">
                  <Label>Mother's Phone</Label>
                  <Input
                    value={editStudentData.motherPhoneNumber || ""}
                    onChange={(e) => setEditStudentData({ ...editStudentData, motherPhoneNumber: e.target.value || null })}
                  />
                </div>
                <div className="space-y-2">
                  <Label>Mother's Email</Label>
                  <Input
                    type="email"
                    value={editStudentData.motherEmail || ""}
                    onChange={(e) => setEditStudentData({ ...editStudentData, motherEmail: e.target.value || null })}
                  />
                </div>
                <div className="space-y-2">
                  <Label>Mother's Occupation</Label>
                  <Select
                    value={editStudentData.motherOccupation || ""}
                    onValueChange={(value) => setEditStudentData({ ...editStudentData, motherOccupation: value || null })}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select occupation" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Business">Business</SelectItem>
                      <SelectItem value="Homemaker">Homemaker</SelectItem>
                      <SelectItem value="Service">Service</SelectItem>
                      <SelectItem value="Teaching">Teaching</SelectItem>
                      <SelectItem value="Self-employed">Self-employed</SelectItem>
                      <SelectItem value="Retired">Retired</SelectItem>
                      <SelectItem value="Other">Other</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              {/* Actions */}
              <div className="flex justify-end gap-2 pt-4">
                <Button
                  variant="outline"
                  onClick={handleCancelEdit}
                  disabled={saving}
                >
                  Cancel
                </Button>
                <Button
                  onClick={handleSaveFromSheet}
                  disabled={saving}
                >
                  {saving ? "Saving..." : "Save Changes"}
                </Button>
              </div>
            </div>
          ) : null}
        </SheetContent>
      </Sheet>

      <AlertDialog open={suspendDialogOpen} onOpenChange={(open) => {
        setSuspendDialogOpen(open)
        if (!open) {
          setSuspendReason("")
          setStudentToSuspend(null)
        }
      }}>
        <AlertDialogContent className="sm:max-w-md">
          <AlertDialogHeader>
            <AlertDialogTitle>Suspend Student</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to suspend {studentToSuspend?.displayName}?
              This will prevent them from accessing the system.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="suspend-reason">Reason for Suspension *</Label>
              <Textarea
                id="suspend-reason"
                placeholder="Enter the reason for suspending this student..."
                value={suspendReason}
                onChange={(e) => setSuspendReason(e.target.value)}
                rows={4}
                className="resize-none"
              />
              <p className="text-xs text-muted-foreground">
                This reason will be recorded and visible in the student's record.
              </p>
            </div>
          </div>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={confirmSuspend}
              disabled={!suspendReason.trim()}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              Suspend Student
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Student Info View Sheet */}
      <Sheet 
        open={viewStudentOpen} 
        onOpenChange={(open) => {
          setViewStudentOpen(open)
          if (!open) {
            // Reset all state when sheet closes
            setViewFullDetails(false)
            setFullStudentDetails(null)
            setIsEditing(false)
            setEditStudentData(null)
            setViewStudentId(null)
            setLoadingFullDetails(false)
          }
        }}
      >
        <SheetContent side="right" className="w-full sm:max-w-lg overflow-y-auto p-0">
          <SheetHeader className="sr-only">
            <SheetTitle>
              {currentStudent ? `${currentStudent.displayName} - Student Information` : "Student Information"}
            </SheetTitle>
          </SheetHeader>
          {currentStudent && (
              <div className="h-full flex flex-col overflow-y-auto">
                {loadingFullDetails && isEditing ? (
                  <div className="flex items-center justify-center py-12">
                    <div className="text-center">
                      <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-orange-500 mx-auto mb-4"></div>
                      <p className="text-sm text-gray-600 dark:text-gray-400">Loading form data...</p>
                    </div>
                  </div>
                ) : !viewFullDetails ? (
                  <>
                    {/* Profile Card View - Basic Info */}
                    <div className="relative">
                      {/* Orange Gradient Header - Smaller */}
                      <div className="h-32 bg-gradient-to-br from-orange-400 via-orange-500 to-orange-600 relative">
                        {/* Profile Picture - Overlapping - Smaller */}
                        <div className="absolute bottom-0 left-1/2 transform -translate-x-1/2 translate-y-1/2">
                          <Avatar className="h-20 w-20 shadow-lg">
                            <AvatarImage src="" alt={currentStudent.displayName} />
                            <AvatarFallback className="bg-orange-100 text-orange-700 text-lg font-semibold">
                              {getInitials(currentStudent.displayName)}
                            </AvatarFallback>
                          </Avatar>
                        </div>
                        </div>

                      {/* Content Section - Compact */}
                      <div className="pt-14 px-4 pb-4 space-y-4">
                        {/* Name and Verification */}
                        <div className="text-center">
                          <div className="flex items-center justify-center gap-2 mb-1">
                            <h2 className="text-xl font-bold text-gray-900 dark:text-gray-50">
                              {currentStudent.displayName}
                            </h2>
                            <CheckCircle2 className="h-5 w-5 text-green-500" />
                          </div>
                          
                          {/* Tags */}
                          <div className="flex items-center justify-center gap-2 flex-wrap mt-2">
                            {currentStudent.grade && (
                              <span className="px-2.5 py-0.5 bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300 rounded-full text-xs flex items-center gap-1">
                                <span className="w-1 h-1 bg-gray-500 rounded-full"></span>
                                Grade {currentStudent.grade}
                                {currentStudent.section && ` - ${currentStudent.section}`}
                              </span>
                            )}
                            {currentStudent.department && (
                              <span className="px-2.5 py-0.5 bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300 rounded-full text-xs">
                                {currentStudent.department}
                              </span>
                            )}
                          </div>
                        </div>

                        {/* Client/Work Information - Compact */}
                        <div className="space-y-2 border-t border-gray-200 dark:border-gray-700 pt-3">
                          <div className="flex items-center justify-between py-1">
                            <div className="flex items-center gap-2">
                              <CreditCard className="h-4 w-4 text-gray-500 dark:text-gray-400" />
                              <span className="text-xs text-gray-600 dark:text-gray-400">Roll Number</span>
                            </div>
                            <span className="font-semibold text-sm text-gray-900 dark:text-gray-50">
                              {currentStudent.rollNumber || "N/A"}
                            </span>
                          </div>
                          {currentStudent.grade && (
                            <div className="flex items-center justify-between py-1">
                              <div className="flex items-center gap-2">
                                <Star className="h-4 w-4 text-gray-500 dark:text-gray-400" />
                                <span className="text-xs text-gray-600 dark:text-gray-400">Class</span>
                              </div>
                              <span className="font-semibold text-sm text-gray-900 dark:text-gray-50">
                                {currentStudent.department}
                              </span>
                          </div>
                        )}
                          {currentStudent.dateOfBirth && (
                            <div className="flex items-center justify-between py-1">
                              <div className="flex items-center gap-2">
                                <Calendar className="h-4 w-4 text-gray-500 dark:text-gray-400" />
                                <span className="text-xs text-gray-600 dark:text-gray-400">Date of Birth</span>
                              </div>
                              <span className="font-semibold text-sm text-gray-900 dark:text-gray-50">
                                {new Date(currentStudent.dateOfBirth).toLocaleDateString()}
                              </span>
                          </div>
                        )}
                          {currentStudent.gender && (
                            <div className="flex items-center justify-between py-1">
                              <div className="flex items-center gap-2">
                                <User className="h-4 w-4 text-gray-500 dark:text-gray-400" />
                                <span className="text-xs text-gray-600 dark:text-gray-400">Gender</span>
                              </div>
                              <span className="font-semibold text-sm text-gray-900 dark:text-gray-50">
                                {currentStudent.gender}
                              </span>
                          </div>
                        )}
                          </div>

                        {/* Action Buttons - Compact */}
                        <div className="flex flex-col gap-2 pt-1">
                          <div className="flex gap-2">
                            <Button
                              onClick={handleStartEdit}
                              disabled={loadingFullDetails || !viewStudentId}
                              size="sm"
                              className="flex-1 bg-gray-900 dark:bg-gray-800 hover:bg-gray-800 dark:hover:bg-gray-700 text-white dark:text-white text-sm"
                            >
                              <Edit className="mr-2 h-3.5 w-3.5" />
                              {loadingFullDetails ? "Loading..." : "Edit"}
                            </Button>
                            <Button
                              onClick={() => viewStudentId && fetchFullStudentDetails(viewStudentId)}
                              disabled={loadingFullDetails || !viewStudentId}
                              size="sm"
                              variant="outline"
                              className="flex-1 text-sm"
                            >
                              <Info className="mr-2 h-3.5 w-3.5" />
                              {loadingFullDetails ? "Loading..." : "View All Details"}
                            </Button>
                          </div>
                          {currentStudent && (
                            <div className="flex gap-2">
                              {!currentStudent.suspended ? (
                                <Button
                                  variant="destructive"
                                  size="sm"
                                  onClick={() => {
                                    const student = students.find(s => s.id === viewStudentId)
                                    if (student) {
                                      handleSuspend(student)
                                    }
                                  }}
                                  className="flex-1 text-sm"
                                >
                                  <Ban className="mr-2 h-3.5 w-3.5" />
                                  Suspend Student
                                </Button>
                              ) : (
                                <Button
                                  variant="default"
                                  size="sm"
                                  onClick={() => {
                                    const student = students.find(s => s.id === viewStudentId)
                                    if (student) {
                                      handleUnsuspend(student)
                                    }
                                  }}
                                  className="flex-1 bg-green-600 hover:bg-green-700 text-sm"
                                >
                                  <CheckCircle2 className="mr-2 h-3.5 w-3.5" />
                                  Unsuspend Student
                                </Button>
                              )}
                        </div>
                          )}
                      </div>

                        {/* Basic Information Section - Compact */}
                        <div className="space-y-3 border-t border-gray-200 dark:border-gray-700 pt-3">
                          <h3 className="text-base font-semibold text-gray-900 dark:text-gray-50">
                            Basic information
                          </h3>
                          
                          <div className="space-y-2.5">
                            {currentStudent.mobileNumber && (
                              <div className="flex items-center gap-2.5">
                                <Phone className="h-4 w-4 text-gray-500 dark:text-gray-400 flex-shrink-0" />
                                <div className="flex-1 min-w-0">
                                  <span className="text-xs text-gray-600 dark:text-gray-400 block">Phone</span>
                                  <p className="font-medium text-sm text-gray-900 dark:text-gray-50 truncate">
                                    {currentStudent.mobileNumber}
                                  </p>
                    </div>
                              </div>
                            )}
                            <div className="flex items-center gap-2.5">
                              <Mail className="h-4 w-4 text-gray-500 dark:text-gray-400 flex-shrink-0" />
                              <div className="flex-1 min-w-0">
                                <span className="text-xs text-gray-600 dark:text-gray-400 block">Email</span>
                                <div className="flex items-center gap-1.5">
                                  <a
                                    href={`mailto:${currentStudent.email}`}
                                    className="font-medium text-sm text-blue-600 dark:text-blue-400 hover:underline truncate"
                                  >
                                    {currentStudent.email}
                                  </a>
                    <Button
                                    variant="ghost"
                                    size="sm"
                                    className="h-5 w-5 p-0 flex-shrink-0"
                                    onClick={() => {
                                      navigator.clipboard.writeText(currentStudent.email)
                                      toastSuccess("Email copied to clipboard")
                                    }}
                    >
                                    <Copy className="h-3 w-3" />
                    </Button>
                                </div>
                              </div>
                            </div>
                            {currentStudent.gender && (
                              <div className="flex items-center gap-2.5">
                                <User className="h-4 w-4 text-gray-500 dark:text-gray-400 flex-shrink-0" />
                                <div className="flex-1 min-w-0">
                                  <span className="text-xs text-gray-600 dark:text-gray-400 block">Gender</span>
                                  <p className="font-medium text-sm text-gray-900 dark:text-gray-50">
                                    {currentStudent.gender}
                                  </p>
                                </div>
                              </div>
                            )}
                            {currentStudent.dateOfBirth && (
                              <div className="flex items-center gap-2.5">
                                <Cake className="h-4 w-4 text-gray-500 dark:text-gray-400 flex-shrink-0" />
                                <div className="flex-1 min-w-0">
                                  <span className="text-xs text-gray-600 dark:text-gray-400 block">Birthday</span>
                                  <p className="font-medium text-sm text-gray-900 dark:text-gray-50">
                                    {new Date(currentStudent.dateOfBirth).toLocaleDateString('en-US', {
                                      day: 'numeric',
                                      month: 'long',
                                      year: 'numeric'
                                    })}
                                  </p>
                                </div>
                              </div>
                            )}
                            {currentStudent.address && (
                              <div className="flex items-start gap-2.5">
                                <MapPin className="h-4 w-4 text-gray-500 dark:text-gray-400 flex-shrink-0 mt-0.5" />
                                <div className="flex-1 min-w-0">
                                  <span className="text-xs text-gray-600 dark:text-gray-400 block">Address</span>
                                  <p className="font-medium text-sm text-gray-900 dark:text-gray-50 break-words">
                                    {currentStudent.address}
                                  </p>
                                </div>
                              </div>
                            )}
                          </div>
                        </div>

                        {/* Suspension History Section */}
                        {(currentStudent.suspendedAt || currentStudent.unsuspendedAt) && (
                          <div className="space-y-3 border-t border-gray-200 dark:border-gray-700 pt-3">
                            <h3 className="text-base font-semibold text-gray-900 dark:text-gray-50">
                              Suspension History
                            </h3>
                            <div className="space-y-2.5 bg-gray-50 dark:bg-gray-900 rounded-lg p-3">
                              {currentStudent.suspendedAt && (
                                <div className="space-y-1">
                                  <div className="flex items-center gap-2">
                                    <Ban className="h-4 w-4 text-red-500" />
                                    <span className="text-xs font-semibold text-gray-700 dark:text-gray-300">
                                      Suspended
                                    </span>
                                  </div>
                                  <p className="text-xs text-gray-600 dark:text-gray-400 pl-6">
                                    Date: {new Date(currentStudent.suspendedAt).toLocaleDateString('en-US', {
                                      year: 'numeric',
                                      month: 'long',
                                      day: 'numeric',
                                      hour: '2-digit',
                                      minute: '2-digit'
                                    })}
                                  </p>
                                  {currentStudent.suspendedReason && (
                                    <p className="text-xs text-gray-600 dark:text-gray-400 pl-6">
                                      Reason: {currentStudent.suspendedReason}
                                    </p>
                                  )}
                                </div>
                              )}
                              {currentStudent.unsuspendedAt && (
                                <div className="space-y-1 pt-2 border-t border-gray-200 dark:border-gray-700">
                                  <div className="flex items-center gap-2">
                                    <CheckCircle2 className="h-4 w-4 text-green-500" />
                                    <span className="text-xs font-semibold text-gray-700 dark:text-gray-300">
                                      Unsuspended
                                    </span>
                                  </div>
                                  <p className="text-xs text-gray-600 dark:text-gray-400 pl-6">
                                    Date: {new Date(currentStudent.unsuspendedAt).toLocaleDateString('en-US', {
                                      year: 'numeric',
                                      month: 'long',
                                      day: 'numeric',
                                      hour: '2-digit',
                                      minute: '2-digit'
                                    })}
                                  </p>
                                </div>
                              )}
                              {currentStudent.suspended && currentStudent.suspendedAt && (
                                <div className="mt-2 pt-2 border-t border-gray-200 dark:border-gray-700">
                                  <Badge variant="error" className="text-xs">
                                    Currently Suspended
                                  </Badge>
                                </div>
                              )}
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                  </>
                ) : fullStudentDetails ? (
                  <>
                    {/* Full Details - Profile Page Style */}
                    <div className="relative">
                      {/* Orange Gradient Header - Smaller */}
                      <div className="h-32 bg-gradient-to-br from-orange-400 via-orange-500 to-orange-600 relative">
                        {/* Profile Picture - Overlapping - Smaller */}
                        <div className="absolute bottom-0 left-1/2 transform -translate-x-1/2 translate-y-1/2">
                          <Avatar className="h-20 w-20 shadow-lg">
                            <AvatarImage src="" alt={fullStudentDetails.firstName + " " + fullStudentDetails.lastName} />
                            <AvatarFallback className="bg-orange-100 text-orange-700 text-lg font-semibold">
                              {getInitials(fullStudentDetails.firstName + " " + fullStudentDetails.lastName)}
                            </AvatarFallback>
                          </Avatar>
                        </div>
                      </div>

                      {/* Content Section - Compact */}
                      <div className="pt-14 px-4 pb-4 space-y-4">
                        {/* Name and Verification */}
                        <div className="text-center">
                          <div className="flex items-center justify-center gap-2 mb-1">
                            <h2 className="text-xl font-bold text-gray-900 dark:text-gray-50">
                              {fullStudentDetails.firstName} {fullStudentDetails.lastName}
                            </h2>
                            <CheckCircle2 className="h-5 w-5 text-green-500" />
                          </div>
                          
                          {/* Tags */}
                          <div className="flex items-center justify-center gap-2 flex-wrap mt-2">
                            {fullStudentDetails.grade && (
                              <span className="px-2.5 py-0.5 bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300 rounded-full text-xs flex items-center gap-1">
                                <span className="w-1 h-1 bg-gray-500 rounded-full"></span>
                                Grade {fullStudentDetails.grade}
                                {fullStudentDetails.section && ` - ${fullStudentDetails.section}`}
                              </span>
                            )}
                            {fullStudentDetails.admissionClass && (
                              <span className="px-2.5 py-0.5 bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300 rounded-full text-xs">
                                {fullStudentDetails.admissionClass}
                              </span>
                            )}
                          </div>
                        </div>

                        {/* Action Buttons - Compact */}
                        <div className="flex flex-col gap-2 pt-1">
                          <div className="flex gap-2">
                            <Button
                              onClick={handleStartEdit}
                              disabled={loadingFullDetails || !viewStudentId}
                              size="sm"
                              className="flex-1 bg-gray-900 dark:bg-gray-900 hover:bg-gray-800 dark:hover:bg-gray-700 text-white dark:text-white text-sm"
                            >
                              <Edit className="mr-2 h-3.5 w-3.5" />
                              {loadingFullDetails ? "Loading..." : "Edit"}
                            </Button>
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => {
                                setViewFullDetails(false)
                                setFullStudentDetails(null)
                                setEditStudentData(null)
                              }}
                              className="flex-1 text-sm"
                            >
                              Back to Basic View
                            </Button>
                          </div>
                          {(() => {
                            const student = students.find(s => s.id === viewStudentId)
                            if (!student) return null
                            return (
                              <div className="flex gap-2">
                                {!student.suspended ? (
                                  <Button
                                    variant="destructive"
                                    size="sm"
                                    onClick={() => handleSuspend(student)}
                                    className="flex-1 text-sm"
                                  >
                                    <Ban className="mr-2 h-3.5 w-3.5" />
                                    Suspend Student
                                  </Button>
                                ) : (
                                  <Button
                                    variant="default"
                                    size="sm"
                                    onClick={() => handleUnsuspend(student)}
                                    className="flex-1 bg-green-600 hover:bg-green-700 text-sm"
                                  >
                                    <CheckCircle2 className="mr-2 h-3.5 w-3.5" />
                                    Unsuspend Student
                                  </Button>
                                )}
                              </div>
                            )
                          })()}
                      </div>

                        {/* Admission Files - Compact */}
                      {fullStudentDetails.admissionFiles && fullStudentDetails.admissionFiles.length > 0 && (
                          <div className="space-y-3 border-t border-gray-200 dark:border-gray-700 pt-3">
                            <h4 className="font-semibold text-sm">Admission Files</h4>
                            <div className="space-y-1.5">
                            {fullStudentDetails.admissionFiles.map((file) => (
                              <div
                                key={file.id}
                                  className="flex items-center justify-between p-2 border rounded-lg"
                              >
                                  <div className="flex items-center gap-2 min-w-0 flex-1">
                                    <FileText className="h-4 w-4 text-muted-foreground flex-shrink-0" />
                                    <div className="min-w-0 flex-1">
                                      <p className="font-medium text-sm truncate">{file.name}</p>
                                      <p className="text-xs text-muted-foreground">
                                      {(file.size / 1024).toFixed(2)} KB
                                      {file.mimeType && ` • ${file.mimeType}`}
                                    </p>
                                  </div>
                                </div>
                                {!isEditing && (
                                  <Button
                                    variant="ghost"
                                    size="sm"
                                    onClick={() => handleDeleteFile(file.id)}
                                      className="h-7 w-7 p-0 flex-shrink-0"
                                  >
                                      <Trash2 className="h-3.5 w-3.5" />
                                  </Button>
                                )}
                              </div>
                            ))}
                          </div>
                        </div>
                      )}

                        {/* Basic Information Section - Compact */}
                        <div className="space-y-3 border-t border-gray-200 dark:border-gray-700 pt-3">
                          <h3 className="text-base font-semibold text-gray-900 dark:text-gray-50">
                            Basic information
                          </h3>
                          
                          <div className="space-y-2.5">
                            {/* Phone */}
                            {fullStudentDetails.mobileNumber && (
                              <div className="flex items-center gap-2.5">
                                <Phone className="h-4 w-4 text-gray-500 dark:text-gray-400 flex-shrink-0" />
                                <div className="flex-1 min-w-0">
                                  <span className="text-xs text-gray-600 dark:text-gray-400 block">Phone</span>
                                  <p className="font-medium text-sm text-gray-900 dark:text-gray-50 truncate">
                                    {fullStudentDetails.mobileNumber}
                                  </p>
                                </div>
                              </div>
                            )}

                            {/* Email */}
                            <div className="flex items-center gap-2.5">
                              <Mail className="h-4 w-4 text-gray-500 dark:text-gray-400 flex-shrink-0" />
                              <div className="flex-1 min-w-0">
                                <span className="text-xs text-gray-600 dark:text-gray-400 block">Email</span>
                                <div className="flex items-center gap-1.5">
                                  <a
                                    href={`mailto:${fullStudentDetails.primaryEmail}`}
                                    className="font-medium text-sm text-blue-600 dark:text-blue-400 hover:underline truncate"
                                  >
                                    {fullStudentDetails.primaryEmail}
                                  </a>
                                  <Button
                                    variant="ghost"
                                    size="sm"
                                    className="h-5 w-5 p-0 flex-shrink-0"
                                    onClick={() => {
                                      navigator.clipboard.writeText(fullStudentDetails.primaryEmail)
                                      toastSuccess("Email copied to clipboard")
                                    }}
                                  >
                                    <Copy className="h-3 w-3" />
                                  </Button>
                                </div>
                              </div>
                            </div>

                            {/* Gender */}
                            {fullStudentDetails.gender && (
                              <div className="flex items-center gap-2.5">
                                <User className="h-4 w-4 text-gray-500 dark:text-gray-400 flex-shrink-0" />
                                <div className="flex-1 min-w-0">
                                  <span className="text-xs text-gray-600 dark:text-gray-400 block">Gender</span>
                                  <p className="font-medium text-sm text-gray-900 dark:text-gray-50">
                                    {fullStudentDetails.gender}
                                  </p>
                                </div>
                              </div>
                            )}

                            {/* Birthday */}
                            {fullStudentDetails.dateOfBirth && (
                              <div className="flex items-center gap-2.5">
                                <Cake className="h-4 w-4 text-gray-500 dark:text-gray-400 flex-shrink-0" />
                                <div className="flex-1 min-w-0">
                                  <span className="text-xs text-gray-600 dark:text-gray-400 block">Birthday</span>
                                  <p className="font-medium text-sm text-gray-900 dark:text-gray-50">
                                    {new Date(fullStudentDetails.dateOfBirth).toLocaleDateString('en-US', {
                                      day: 'numeric',
                                      month: 'long',
                                      year: 'numeric'
                                    })}
                                  </p>
                                </div>
                              </div>
                            )}

                            {/* Address */}
                            {(fullStudentDetails.residentialAddress || fullStudentDetails.permanentAddress) && (
                              <div className="flex items-start gap-2.5">
                                <MapPin className="h-4 w-4 text-gray-500 dark:text-gray-400 flex-shrink-0 mt-0.5" />
                                <div className="flex-1 min-w-0">
                                  <span className="text-xs text-gray-600 dark:text-gray-400 block">Address</span>
                                  <p 
                                    className="font-medium text-sm text-gray-900 dark:text-gray-50 break-words line-clamp-2"
                                    title={fullStudentDetails.residentialAddress || fullStudentDetails.permanentAddress || "N/A"}
                                  >
                                    {fullStudentDetails.residentialAddress || fullStudentDetails.permanentAddress || "N/A"}
                                  </p>
                                </div>
                              </div>
                            )}
                        </div>
                      </div>

                        {/* Personal Information Section - Compact */}
                        <div className="space-y-3 border-t border-gray-200 dark:border-gray-700 pt-3">
                          <h3 className="text-base font-semibold text-gray-900 dark:text-gray-50">
                            Personal Information
                          </h3>
                          
                          <div className="space-y-2.5">
                            {/* Aadhaar Number */}
                            {fullStudentDetails.aadhaarNumber && (
                              <div className="flex items-center gap-2.5">
                                <CreditCard className="h-4 w-4 text-gray-500 dark:text-gray-400 flex-shrink-0" />
                                <div className="flex-1 min-w-0">
                                  <span className="text-xs text-gray-600 dark:text-gray-400 block">Aadhaar No</span>
                                  <p className="font-medium text-sm text-gray-900 dark:text-gray-50 truncate">
                                    {fullStudentDetails.aadhaarNumber}
                                  </p>
                                </div>
                              </div>
                            )}

                            {/* Nationality */}
                            {fullStudentDetails.nationality && (
                              <div className="flex items-center gap-2.5">
                                <Globe className="h-4 w-4 text-gray-500 dark:text-gray-400 flex-shrink-0" />
                                <div className="flex-1 min-w-0">
                                  <span className="text-xs text-gray-600 dark:text-gray-400 block">Nationality</span>
                                  <p className="font-medium text-sm text-gray-900 dark:text-gray-50">
                                    {fullStudentDetails.nationality}
                                  </p>
                                </div>
                              </div>
                            )}

                            {/* Religion */}
                            {fullStudentDetails.religion && (
                              <div className="flex items-center gap-2.5">
                                <Cross className="h-4 w-4 text-gray-500 dark:text-gray-400 flex-shrink-0" />
                                <div className="flex-1 min-w-0">
                                  <span className="text-xs text-gray-600 dark:text-gray-400 block">Religion</span>
                                  <p className="font-medium text-sm text-gray-900 dark:text-gray-50">
                                    {fullStudentDetails.religion}
                                  </p>
                                </div>
                              </div>
                            )}

                            {/* Blood Group */}
                          {fullStudentDetails.bloodGroup && (
                              <div className="flex items-center gap-2.5">
                                <Heart className="h-4 w-4 text-gray-500 dark:text-gray-400 flex-shrink-0" />
                                <div className="flex-1 min-w-0">
                                  <span className="text-xs text-gray-600 dark:text-gray-400 block">Blood Group</span>
                                  <p className="font-medium text-sm text-gray-900 dark:text-gray-50">
                                    {fullStudentDetails.bloodGroup || "N/A"}
                                  </p>
                                </div>
                              </div>
                            )}

                            {/* Caste */}
                            {fullStudentDetails.caste && (
                              <div className="flex items-center gap-2.5">
                                <User className="h-4 w-4 text-gray-500 dark:text-gray-400 flex-shrink-0" />
                                <div className="flex-1 min-w-0">
                                  <span className="text-xs text-gray-600 dark:text-gray-400 block">Caste</span>
                                  <p className="font-medium text-sm text-gray-900 dark:text-gray-50">
                                    {fullStudentDetails.caste}
                                  </p>
                                </div>
                              </div>
                            )}

                            {/* Category */}
                            {fullStudentDetails.category && (
                              <div className="flex items-center gap-2.5">
                                <User className="h-4 w-4 text-gray-500 dark:text-gray-400 flex-shrink-0" />
                                <div className="flex-1 min-w-0">
                                  <span className="text-xs text-gray-600 dark:text-gray-400 block">Category</span>
                                  <p className="font-medium text-sm text-gray-900 dark:text-gray-50">
                                    {fullStudentDetails.category}
                                  </p>
                                </div>
                              </div>
                            )}
                        </div>
                      </div>

                        {/* Parent Information - Compact */}
                        <div className="space-y-3 border-t border-gray-200 dark:border-gray-700 pt-3">
                          <h3 className="text-base font-semibold text-gray-900 dark:text-gray-50">
                            Parent Information
                          </h3>
                        <div className="grid grid-cols-2 gap-4">
                            {fullStudentDetails.fatherName && (
                              <>
                                <div>
                                  <Label className="text-muted-foreground">Father Name</Label>
                                  <p className="font-medium">
                                    {fullStudentDetails.fatherTitle
                                      ? `${fullStudentDetails.fatherTitle} `
                                      : ""}
                                    {fullStudentDetails.fatherName || "N/A"}
                                  </p>
                                </div>
                                {fullStudentDetails.fatherPhoneNumber && (
                                  <div>
                                    <Label className="text-muted-foreground">Father Phone</Label>
                                    <p className="font-medium">
                                      {fullStudentDetails.fatherPhoneNumber || "N/A"}
                                    </p>
                                  </div>
                                )}
                                {fullStudentDetails.fatherEmail && (
                                  <div>
                                    <Label className="text-muted-foreground">Father Email</Label>
                                    <p className="font-medium">
                                      {fullStudentDetails.fatherEmail || "N/A"}
                                    </p>
                                  </div>
                                )}
                                {fullStudentDetails.fatherOccupation && (
                                  <div>
                                    <Label className="text-muted-foreground">Father Occupation</Label>
                                    <p className="font-medium">
                                      {fullStudentDetails.fatherOccupation || "N/A"}
                                    </p>
                                  </div>
                                )}
                              </>
                            )}
                            {fullStudentDetails.motherName && (
                              <>
                                <div>
                                  <Label className="text-muted-foreground">Mother Name</Label>
                                  <p className="font-medium">
                                    {fullStudentDetails.motherTitle
                                      ? `${fullStudentDetails.motherTitle} `
                                      : ""}
                                    {fullStudentDetails.motherName || "N/A"}
                                  </p>
                                </div>
                                {fullStudentDetails.motherPhoneNumber && (
                                  <div>
                                    <Label className="text-muted-foreground">Mother Phone</Label>
                                    <p className="font-medium">
                                      {fullStudentDetails.motherPhoneNumber || "N/A"}
                                    </p>
                                  </div>
                                )}
                                {fullStudentDetails.motherEmail && (
                                  <div>
                                    <Label className="text-muted-foreground">Mother Email</Label>
                                    <p className="font-medium">
                                      {fullStudentDetails.motherEmail || "N/A"}
                                    </p>
                                  </div>
                                )}
                                {fullStudentDetails.motherOccupation && (
                                  <div>
                                    <Label className="text-muted-foreground">Mother Occupation</Label>
                                    <p className="font-medium">
                                      {fullStudentDetails.motherOccupation || "N/A"}
                                    </p>
                                  </div>
                                )}
                              </>
                            )}
                          </div>
                        </div>

                        {/* Emergency Contact Number - Compact */}
                        <div className="space-y-3 border-t border-gray-200 dark:border-gray-700 pt-3">
                          <h3 className="text-base font-semibold text-gray-900 dark:text-gray-50">
                            Emergency Contact Number
                          </h3>
                          
                          <div className="rounded-lg border border-gray-200 dark:border-gray-700 shadow-sm p-3 space-y-3">
                            {/* Primary Contact */}
                            {(fullStudentDetails.fatherName || fullStudentDetails.fatherPhoneNumber) && (
                              <div>
                                <div className="text-xs text-gray-500 dark:text-gray-400 mb-1.5">Primary</div>
                                <div className="flex items-center justify-between">
                                  <div className="flex items-center gap-1.5">
                                    <span className="font-semibold text-sm text-gray-900 dark:text-gray-50">
                                      {fullStudentDetails.fatherName || "N/A"}
                                    </span>
                                    <span className="w-1 h-1 bg-red-500 rounded-full"></span>
                                    <span className="text-xs text-gray-700 dark:text-gray-300">Father</span>
                                  </div>
                                  <span className="text-sm text-gray-900 dark:text-gray-50">
                                    {fullStudentDetails.fatherPhoneNumber || "N/A"}
                                  </span>
                                </div>
                              </div>
                            )}

                            {/* Divider */}
                            {(fullStudentDetails.fatherName || fullStudentDetails.fatherPhoneNumber) && 
                             (fullStudentDetails.motherName || fullStudentDetails.motherPhoneNumber) && (
                              <div className="border-t border-gray-200 dark:border-gray-700"></div>
                            )}

                            {/* Secondary Contact */}
                            {(fullStudentDetails.motherName || fullStudentDetails.motherPhoneNumber) && (
                              <div>
                                <div className="text-xs text-gray-500 dark:text-gray-400 mb-1.5">Secondary</div>
                                <div className="flex items-center justify-between">
                                  <div className="flex items-center gap-1.5">
                                    <span className="font-semibold text-sm text-gray-900 dark:text-gray-50">
                                      {fullStudentDetails.motherName || "N/A"}
                                    </span>
                                    <span className="w-1 h-1 bg-red-500 rounded-full"></span>
                                    <span className="text-xs text-gray-700 dark:text-gray-300">Mother</span>
                                  </div>
                                  <span className="text-sm text-gray-900 dark:text-gray-50">
                                    {fullStudentDetails.motherPhoneNumber || "N/A"}
                                  </span>
                                </div>
                              </div>
                            )}

                            {/* Guardian as Secondary if no mother */}
                            {!fullStudentDetails.motherName && !fullStudentDetails.motherPhoneNumber && 
                             fullStudentDetails.guardianName && fullStudentDetails.guardianPhoneNumber && (
                              <>
                                {(fullStudentDetails.fatherName || fullStudentDetails.fatherPhoneNumber) && (
                                  <div className="border-t border-gray-200 dark:border-gray-700"></div>
                                )}
                                <div>
                                  <div className="text-xs text-gray-500 dark:text-gray-400 mb-1.5">Guardian</div>
                                  <div className="flex items-center justify-between">
                                    <div className="flex items-center gap-1.5">
                                      <span className="font-semibold text-sm text-gray-900 dark:text-gray-50">
                                        {fullStudentDetails.guardianName}
                                      </span>
                                      <span className="w-1 h-1 bg-red-500 rounded-full"></span>
                                      <span className="text-xs text-gray-700 dark:text-gray-300">
                                        {fullStudentDetails.guardianRelation || "Guardian"}
                                      </span>
                                    </div>
                                    <span className="text-sm text-gray-900 dark:text-gray-50">
                                      {fullStudentDetails.guardianPhoneNumber}
                                    </span>
                                  </div>
                                </div>
                              </>
                            )}
                          </div>
                        </div>

                        {/* Guardian Information - Compact */}
                        {fullStudentDetails.guardianName && 
                         !(!fullStudentDetails.motherName && !fullStudentDetails.motherPhoneNumber) && (
                          <div className="space-y-3 border-t border-gray-200 dark:border-gray-700 pt-3">
                            <h4 className="font-semibold text-sm">Guardian Information</h4>
                          <div className="grid grid-cols-2 gap-4">
                            <div>
                              <Label className="text-muted-foreground">Guardian Name</Label>
                              <p className="font-medium">{fullStudentDetails.guardianName}</p>
                            </div>
                            {fullStudentDetails.guardianRelation && (
                              <div>
                                <Label className="text-muted-foreground">Relation</Label>
                                <p className="font-medium">{fullStudentDetails.guardianRelation}</p>
                              </div>
                            )}
                            {fullStudentDetails.guardianPhoneNumber && (
                              <div>
                                <Label className="text-muted-foreground">Phone Number</Label>
                                <p className="font-medium">
                                  {fullStudentDetails.guardianPhoneNumber}
                                </p>
                              </div>
                            )}
                          </div>
                        </div>
                        )}

                        {/* Previous School Information - Compact */}
                      {fullStudentDetails.previousSchoolName && (
                          <div className="space-y-3 border-t border-gray-200 dark:border-gray-700 pt-3">
                            <h4 className="font-semibold text-sm">Previous School Information</h4>
                          <div className="grid grid-cols-2 gap-4">
                            <div>
                              <Label className="text-muted-foreground">School Name</Label>
                              <p className="font-medium">{fullStudentDetails.previousSchoolName}</p>
                            </div>
                            {fullStudentDetails.previousSchoolBoard && (
                              <div>
                                <Label className="text-muted-foreground">Board</Label>
                                <p className="font-medium">{fullStudentDetails.previousSchoolBoard}</p>
                              </div>
                            )}
                            {fullStudentDetails.previousSchoolStandardPassed && (
                              <div>
                                <Label className="text-muted-foreground">Standard Passed</Label>
                                <p className="font-medium">
                                  {fullStudentDetails.previousSchoolStandardPassed}
                                </p>
                              </div>
                            )}
                            {fullStudentDetails.previousSchoolAddress && (
                              <div className="col-span-2">
                                <Label className="text-muted-foreground">Address</Label>
                                <p className="font-medium">
                                  {fullStudentDetails.previousSchoolAddress}
                                </p>
                              </div>
                            )}
                          </div>
                        </div>
                      )}
                      </div>
                    </div>
                  </>
                ) : null}
              </div>
          )}
        </SheetContent>
      </Sheet>
    </div>
  )
}
