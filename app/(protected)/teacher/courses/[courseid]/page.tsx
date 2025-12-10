"use client";

import React, { useState, useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { DndProvider, useDrag, useDrop } from "react-dnd";
import { HTML5Backend } from "react-dnd-html5-backend";
import { getContentIcon, getContentColor } from "@/lib/contentIcons";
import {
  ArrowLeft,
  GraduationCap,
  BookOpen,
  ChevronDown,
  ChevronRight,
  Plus,
  Settings,
  Eye,
  MoreVertical,
  File,
  FileText,
  PlayCircle,
  ClipboardCheck,
  Users,
  Calendar,
  CheckCircle2,
  XCircle,
  Clock,
  FileX,
  GripVertical,
  Trash2,
  ArrowUpDown,
  MessageSquare,
  Briefcase,
  Presentation,
} from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
  DropdownMenuCheckboxItem,
} from "@/components/ui/dropdown-menu";
import { AuroraText } from "@/components/ui/aurora-text";
import { cn } from "@/lib/utils";
import { getCourseDetails } from "@/features/courses/queries/get-course-details";
import TeacherCoursePageSkeleton from "@/components/teacher/TeacherCoursePageSkeleton";
import { getAttendanceSessions } from "@/features/courses/queries/get-attendance-sessions";
import { getCourseStudents } from "@/features/courses/queries/get-course-students";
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
} from '@tanstack/react-table';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { createAttendanceSession } from "@/features/courses/actions/create-attendance-session";
import { updateAttendanceRecords } from "@/features/courses/actions/update-attendance-records";
import { DatePicker } from "@/components/ui/date-picker";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { Download } from "lucide-react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { createModule } from "@/features/courses/actions/create-module";
import { deleteModule } from "@/features/courses/actions/delete-module";
import { createContent } from "@/features/courses/actions/create-content";
import { updateContent } from "@/features/courses/actions/update-content";
import { getContentById } from "@/features/courses/queries/get-content-by-id";
import { TEACHER_CONTENT_TYPES } from "@/lib/constants";
import { Copy } from "lucide-react";
import { Link as LinkIcon } from "lucide-react";
import { toastSuccess, toastError } from "@/lib/toast-helpers";
import {
  Breadcrumb,
  BreadcrumbList,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";

// Navigation tabs
const NAV_TABS = [
  { id: "main", title: "Content & Announcements" },
  { id: "students", title: "Students" },
  { id: "attendance", title: "Attendance" },
  { id: "settings", title: "Settings" },
];

// Course Header Component
function CourseHeader({ courseData }: { courseData?: any }) {
  return (
    <div className="relative p-6 md:p-10 bg-background">
      <div className="max-w-screen-xl mx-auto">
        {/* Breadcrumb */}
        <Breadcrumb className="mb-4">
          <BreadcrumbList>
            <BreadcrumbItem>
              <BreadcrumbLink href="/teacher/courses">Courses</BreadcrumbLink>
            </BreadcrumbItem>
            <BreadcrumbSeparator />
            <BreadcrumbItem>
              <BreadcrumbPage>{courseData?.title || "Course"}</BreadcrumbPage>
            </BreadcrumbItem>
          </BreadcrumbList>
        </Breadcrumb>
        
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl md:text-3xl font-bold mb-1">
              <AuroraText>
                {courseData?.title || "Course Title"}
              </AuroraText>
            </h1>
            <div className="flex items-center text-sm text-muted-foreground">
              <GraduationCap className="h-4 w-4 mr-1" />
              <span>
                {courseData?.courseCode || "Course Code"} • {courseData?.academicYear 
                  ? courseData.academicYear 
                  : "Current Academic Year"}
              </span>
            </div>
          </div>
          <Button
            variant="secondary"
            size="sm"
            onClick={() => {
              window.location.hash = "#settings";
            }}
          >
            <Settings className="h-4 w-4 mr-2" />
            Course Settings
          </Button>
        </div>
      </div>
    </div>
  );
}

// Page Navigation Component
function PageNavigation({
  activeTabId,
  setActiveTabId,
}: {
  activeTabId: string;
  setActiveTabId: (id: string) => void;
}) {
  return (
    <div className="sticky top-0 z-10 w-full bg-background border-b border-border">
      <div className="max-w-screen-xl mx-auto px-4">
        <div className="flex items-center space-x-6 overflow-x-auto h-14">
          {NAV_TABS.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTabId(tab.id)}
              className={cn(
                "text-sm transition-colors py-1 border-b-2 whitespace-nowrap",
                activeTabId === tab.id
                  ? "text-foreground font-medium border-primary"
                  : "text-muted-foreground hover:text-foreground border-transparent"
              )}
            >
              {tab.title}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

// Draggable Content Item Component
const ITEM_TYPE = "CONTENT_ITEM";

function DraggableContentItem({
  content,
  courseId,
  onContentClick,
  onDuplicate,
}: {
  content: any;
  courseId: string;
  onContentClick: (content: any) => void;
  onDuplicate: (content: any) => void;
}) {
  const [{ isDragging }, drag, dragPreview] = useDrag({
    type: ITEM_TYPE,
    item: { id: content.id, moduleId: content.moduleId || null },
    collect: (monitor) => ({
      isDragging: monitor.isDragging(),
    }),
  });

  const IconComponent = getContentIcon(content.contentType);

  return (
    <div
      ref={dragPreview}
      className={cn(
        "flex items-center p-4 hover:bg-muted/50 cursor-pointer transition-colors group",
        isDragging && "opacity-50"
      )}
      onClick={() => onContentClick(content)}
    >
      <div 
        ref={drag} 
        className="cursor-grab active:cursor-grabbing mr-2 text-muted-foreground hover:text-foreground"
        onClick={(e) => e.stopPropagation()}
      >
        <GripVertical className="h-4 w-4" />
      </div>
      <IconComponent
        className={cn(
          "w-5 h-5 text-muted-foreground",
          getContentColor(content.contentType)
        )}
      />
      <div className="ml-4 flex-1">
        <div className="text-foreground text-sm font-medium group-hover:text-primary">
          {content.title}
        </div>
        <div className="text-xs text-muted-foreground mt-1">
          {content.contentType}
          {content.maxPoints && ` • ${content.maxPoints} pts`}
          {content.dueDate && (
            <span> • Due {new Date(content.dueDate).toLocaleDateString()}</span>
          )}
        </div>
      </div>
      <div className="flex items-center gap-2" onClick={(e) => e.stopPropagation()}>
        <Badge variant="outline">
          Published
        </Badge>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="sm" className="h-7 w-7 p-0">
              <MoreVertical className="h-4 w-4" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem onClick={() => onContentClick(content)}>
              <Eye className="mr-2 h-4 w-4" />
              View/Edit
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem onClick={() => onDuplicate(content)}>
              <Copy className="mr-2 h-4 w-4" />
              Duplicate
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </div>
  );
}

// Droppable Module Container Component
function DroppableModuleContainer({
  moduleId,
  children,
  onDrop,
}: {
  moduleId: string | null;
  children: React.ReactNode;
  onDrop: (contentId: string, targetModuleId: string | null) => void;
}) {
  const [{ isOver }, drop] = useDrop({
    accept: ITEM_TYPE,
    drop: (item: { id: string; moduleId: string | null }) => {
      if (item.moduleId !== moduleId) {
        onDrop(item.id, moduleId);
      }
    },
    collect: (monitor) => ({
      isOver: monitor.isOver(),
    }),
  });

  return (
    <div
      ref={drop}
      className={cn(
        "min-h-[50px] transition-colors",
        isOver && "bg-primary/10 border-2 border-primary border-dashed"
      )}
    >
      {children}
    </div>
  );
}

// Content Module Component
function ContentModule({
  module,
  courseId,
  onContentClick,
  onContentMove,
  onDuplicate,
  onDelete,
}: {
  module: any;
  courseId: string;
  onContentClick: (content: any) => void;
  onContentMove: (contentId: string, targetModuleId: string | null) => Promise<void>;
  onDuplicate: (content: any) => void;
  onDelete: (moduleId: string) => Promise<void>;
}) {
  const router = useRouter();
  const [isExpanded, setIsExpanded] = useState(true);
  const [showAddContentDialog, setShowAddContentDialog] = useState(false);
  const [isCreatingContent, setIsCreatingContent] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  const handleAddContent = async (contentType: string) => {
    setIsCreatingContent(true);
    try {
      // For assignments, redirect to the assignment create page
      if (contentType === "assignment") {
        setShowAddContentDialog(false);
        router.push(`/teacher/courses/${courseId}/assignments/create?moduleId=${module.id}`);
        return;
      }


      const result = await createContent(courseId, {
        moduleId: module.id,
        contentType,
      });

      if (result.error) {
        toastError(result.error);
        return;
      }

      if (result.content) {
        toastSuccess(`${contentType} created successfully`);
        setShowAddContentDialog(false);
        // Navigate to edit page with lessonId in URL
        router.push(`/teacher/courses/${courseId}/content/${result.content.id}/edit?lessonId=${module.id}`);
      }
    } catch (error) {
      console.error("Error creating content:", error);
      toastError("Failed to create content. Please try again.");
    } finally {
      setIsCreatingContent(false);
    }
  };

  const handleDelete = async () => {
    setIsDeleting(true);
    try {
      await onDelete(module.id);
    } catch (error) {
      console.error("Error deleting module:", error);
      toastError("Failed to delete module. Please try again.");
    } finally {
      setIsDeleting(false);
    }
  };


  return (
    <div className="bg-background border-b border-border last:border-b-0">
      <div className="flex items-center p-4 justify-between border-b border-border">
        <div className="flex items-center gap-2">
          <button
            onClick={() => setIsExpanded(!isExpanded)}
            className="text-muted-foreground hover:text-foreground"
          >
            {isExpanded ? (
              <ChevronDown className="w-4 h-4" />
            ) : (
              <ChevronRight className="w-4 h-4" />
            )}
          </button>
          <h3 className="text-foreground font-bold text-sm uppercase">
            {module.title}
          </h3>
        </div>
        <AlertDialog>
          <AlertDialogTrigger asChild>
            <Button
              variant="ghost"
              size="sm"
              className="text-muted-foreground hover:text-destructive"
              disabled={isDeleting}
            >
              <Trash2 className="h-4 w-4" />
            </Button>
          </AlertDialogTrigger>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Delete Lesson</AlertDialogTitle>
              <AlertDialogDescription>
                Are you sure you want to delete "{module.title}"? 
                All items in this lesson will be moved out of the lesson but will remain in the course. 
                You cannot undo this action.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel disabled={isDeleting}>Cancel</AlertDialogCancel>
              <AlertDialogAction
                onClick={handleDelete}
                disabled={isDeleting}
                className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              >
                {isDeleting ? "Deleting..." : "Delete"}
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>

      {isExpanded && (
        <DroppableModuleContainer moduleId={module.id} onDrop={onContentMove}>
        <div className="divide-y divide-border/50">
          {module.contentItems && module.contentItems.length > 0 ? (
              module.contentItems.map((content: any) => (
                <DraggableContentItem
                  key={content.id}
                  content={content}
                  courseId={courseId}
                  onContentClick={onContentClick}
                  onDuplicate={onDuplicate}
                />
              ))
          ) : (
            <div className="p-4 text-center text-muted-foreground text-sm">
              No content in this module yet.
            </div>
          )}
          </div>
          {/* Add New Content Button */}
          <div className="p-4">
            <Dialog open={showAddContentDialog} onOpenChange={setShowAddContentDialog}>
              <DialogTrigger asChild>
                <Button
                  variant="outline"
                  className="w-full border-dashed border-2 hover:border-solid hover:bg-muted/50 transition-colors"
                  disabled={isCreatingContent}
                >
                  <Plus className="h-4 w-4 mr-2" />
                  Add New Content
                </Button>
              </DialogTrigger>
              <DialogContent className="sm:max-w-[500px]">
                <DialogHeader>
                  <DialogTitle className="text-xl">Add New Content</DialogTitle>
                  <DialogDescription>
                    Choose the type of content you want to add to this lesson.
                  </DialogDescription>
                </DialogHeader>
                <div className="grid grid-cols-1 gap-2 py-4">
                  {TEACHER_CONTENT_TYPES.filter(
                    (type) => 
                      type.value !== "quiz" && 
                      type.value !== "video" && 
                      type.value !== "resource" &&
                      type.value !== "discussion"
                  ).map((type) => {
                    // Map each content type to its relevant icon
                    const getIconForType = (value: string) => {
                      switch (value) {
                        case "homework":
                          return BookOpen; // Homework icon
                        case "assignment":
                          return ClipboardCheck; // Assignment/tasks icon
                        case "lecture":
                          return Presentation; // Lecture/presentation icon
                        case "exam":
                          return FileText; // Exam/test document icon
                        case "project":
                          return Briefcase; // Project/briefcase icon
                        case "discussion":
                          return MessageSquare; // Discussion/chat icon
                        case "reading":
                          return BookOpen; // Reading/book icon
                        default:
                          return File;
                      }
                    };
                    const IconComponent = getIconForType(type.value);
                    return (
                      <button
                        key={type.value}
                        onClick={() => handleAddContent(type.value)}
                        disabled={isCreatingContent}
                        className="group flex items-center gap-3 p-3.5 border border-border rounded-lg hover:bg-muted/50 hover:border-foreground/20 transition-all text-left disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                        <div className="flex-shrink-0 w-9 h-9 rounded-md bg-muted flex items-center justify-center group-hover:bg-muted/80 transition-colors">
                          <IconComponent className="h-4 w-4 text-foreground/70" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <span className="font-medium text-sm block">{type.label}</span>
                          <span className="text-xs text-muted-foreground mt-0.5 block">
                            {type.value === "homework" && "Assign homework tasks for students"}
                            {type.value === "assignment" && "Create assignments or tasks for students"}
                            {type.value === "lecture" && "Add lecture notes or materials"}
                            {type.value === "exam" && "Create an exam or test"}
                            {type.value === "project" && "Add a project assignment"}
                            {type.value === "discussion" && "Start a discussion topic"}
                            {type.value === "reading" && "Add reading materials"}
                          </span>
                        </div>
                      </button>
                    );
                  })}
                </div>
                {isCreatingContent && (
                  <div className="flex items-center justify-center py-2">
                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-current mr-2"></div>
                    <span className="text-sm text-muted-foreground">Creating...</span>
                  </div>
                )}
              </DialogContent>
            </Dialog>
          </div>
        </DroppableModuleContainer>
      )}
    </div>
  );
}

// Announcements Section
function AnnouncementsSection({
  announcements,
  courseId,
}: {
  announcements?: any[];
  courseId: string;
}) {
  const [showAll, setShowAll] = useState(false);
  const displayAnnouncements = showAll
    ? announcements || []
    : (announcements || []).slice(0, 2);

  return (
    <div className="border border-border rounded-lg bg-background shadow-sm overflow-hidden">
      <div className="bg-background px-4 sm:px-6 py-3 border-b border-border flex justify-between items-center">
        <h3 className="text-base font-semibold text-foreground">
          Announcements
        </h3>
        <div className="flex gap-2">
          {(announcements?.length || 0) > 2 && (
            <Button
              variant="outline"
              size="sm"
              className="text-xs"
              onClick={() => setShowAll(!showAll)}
            >
              {showAll ? "Show Less" : "Show All"}
            </Button>
          )}
          <Button
            size="sm"
            variant="outline"
            asChild
          >
            <Link href={`/teacher/courses/${courseId}/announcements/create`}>
            <Plus className="h-4 w-4 mr-2" />
            New Announcement
            </Link>
          </Button>
        </div>
      </div>

      <div className="p-4 sm:p-6">
        {displayAnnouncements.length === 0 ? (
          <p className="text-sm text-muted-foreground text-center py-4">
            No announcements yet.
          </p>
        ) : (
          displayAnnouncements.map((announcement) => (
            <div
              key={announcement.id}
              className="mb-4 p-4 rounded-lg bg-muted border border-border last:mb-0"
            >
              <div className="flex items-center justify-between mb-2">
                <h4 className="text-sm font-semibold text-foreground">
                  {announcement.title}
                  {announcement.isImportant && (
                    <Badge variant="destructive" className="ml-2 text-xs">
                      Important
                    </Badge>
                  )}
                </h4>
                <span className="text-xs text-muted-foreground">
                  {new Date(announcement.createdAt).toLocaleDateString()}
                </span>
              </div>
              <p className="text-sm text-foreground">{announcement.content}</p>
            </div>
          ))
        )}
      </div>
    </div>
  );
}

// Students Tab Component
type Student = {
  id: string;
  firstName: string | null;
  lastName: string | null;
  email: string | null;
  studentId: string | null;
  enrolledAt: Date;
};

const studentColumns: ColumnDef<Student>[] = [
  {
    id: 'select',
    header: ({ table }) => (
      <Checkbox
        checked={
          table.getIsAllPageRowsSelected() ||
          (table.getIsSomePageRowsSelected() && 'indeterminate')
        }
        onCheckedChange={(value) => table.toggleAllPageRowsSelected(!!value)}
        aria-label="Select all"
      />
    ),
    cell: ({ row }) => (
      <Checkbox
        checked={row.getIsSelected()}
        onCheckedChange={(value) => row.toggleSelected(!!value)}
        aria-label="Select row"
        onClick={(e) => e.stopPropagation()}
      />
    ),
    enableSorting: false,
    enableHiding: false,
  },
  {
    id: 'name',
    accessorFn: (row) => {
      const name = row.firstName && row.lastName
        ? `${row.firstName} ${row.lastName}`
        : row.firstName || row.lastName || "Unknown";
      return name;
    },
    header: ({ column }) => (
      <Button
        variant="ghost"
        onClick={() => column.toggleSorting(column.getIsSorted() === 'asc')}
      >
        Name
        <ArrowUpDown className="ml-2 h-4 w-4" />
      </Button>
    ),
    cell: ({ row }) => {
      const student = row.original;
      const name = student.firstName && student.lastName
        ? `${student.firstName} ${student.lastName}`
        : student.firstName || student.lastName || "Unknown";
      return <div>{name}</div>;
    },
    filterFn: (row, id, value) => {
      const student = row.original;
      const name = student.firstName && student.lastName
        ? `${student.firstName} ${student.lastName}`
        : student.firstName || student.lastName || "Unknown";
      const email = student.email || "";
      const searchValue = String(value || "").toLowerCase();
      return (
        name.toLowerCase().includes(searchValue) ||
        email.toLowerCase().includes(searchValue)
      );
    },
  },
  {
    accessorKey: 'email',
    header: ({ column }) => (
      <Button
        variant="ghost"
        onClick={() => column.toggleSorting(column.getIsSorted() === 'asc')}
      >
        Email
        <ArrowUpDown className="ml-2 h-4 w-4" />
      </Button>
    ),
    cell: ({ row }) => <div className="lowercase">{row.original.email || "—"}</div>,
  },
];

function StudentsTab({ courseId }: { courseId: string }) {
  const [students, setStudents] = useState<Student[]>([]);
  const [loading, setLoading] = useState(true);
  const [sorting, setSorting] = useState<SortingState>([]);
  const [columnFilters, setColumnFilters] = useState<ColumnFiltersState>([]);
  const [columnVisibility, setColumnVisibility] = useState<VisibilityState>({});
  const [rowSelection, setRowSelection] = useState({});
  const [pagination, setPagination] = useState({
    pageIndex: 0,
    pageSize: 10,
  });

  useEffect(() => {
    const loadStudents = async () => {
      setLoading(true);
      try {
        const studentsData = await getCourseStudents(courseId);
        setStudents(studentsData || []);
      } catch (error) {
        setStudents([]);
      } finally {
        setLoading(false);
      }
    };

    if (courseId) {
      loadStudents();
    }
  }, [courseId]);

  const table = useReactTable({
    data: students || [],
    columns: studentColumns,
    state: {
      sorting,
      columnFilters,
      columnVisibility,
      rowSelection,
      pagination,
    },
    getRowId: (row) => row.id,
    enableRowSelection: true,
    onSortingChange: setSorting,
    onColumnFiltersChange: setColumnFilters,
    onColumnVisibilityChange: setColumnVisibility,
    onRowSelectionChange: setRowSelection,
    onPaginationChange: setPagination,
    getCoreRowModel: getCoreRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
  });

  const exportToCSV = () => {
    const selectedRows = table.getFilteredSelectedRowModel().rows;
    const rowsToExport = selectedRows.length > 0 ? selectedRows : table.getFilteredRowModel().rows;
    
    // Prepare CSV data
    const headers = ['Name', 'Email'];
    const csvRows = [
      headers.join(','),
      ...rowsToExport.map((row) => {
        const student = row.original;
        const name = student.firstName && student.lastName
          ? `${student.firstName} ${student.lastName}`
          : student.firstName || student.lastName || "Unknown";
        const email = student.email || "";
        // Escape commas and quotes in CSV
        const escapedName = `"${name.replace(/"/g, '""')}"`;
        const escapedEmail = `"${email.replace(/"/g, '""')}"`;
        return `${escapedName},${escapedEmail}`;
      }),
    ];

    // Create CSV content
    const csvContent = csvRows.join('\n');
    
    // Create blob and download
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', `students_${new Date().toISOString().split('T')[0]}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    // Revoke the object URL after download completes
    setTimeout(() => {
      URL.revokeObjectURL(url);
      document.body.removeChild(link);
    }, 100);
  };

  if (loading) {
    return (
      <Card>
        <CardContent className="p-6">
          <div className="flex items-center justify-center py-12">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-current"></div>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Enrolled Students ({students.length})</CardTitle>
        <CardDescription>
          View students enrolled in this course
        </CardDescription>
      </CardHeader>
      <CardContent>
        {students.length === 0 ? (
          <div className="text-center py-12 text-muted-foreground">
            <Users className="h-12 w-12 mx-auto mb-4 opacity-50" />
            <p>No students enrolled in this course yet.</p>
          </div>
        ) : (
          <div className="w-full">
            <div className="flex items-center py-4">
              <Input
                placeholder="Filter by name or email..."
                value={(table.getColumn('name')?.getFilterValue() as string) ?? ''}
                onChange={(event) =>
                  table.getColumn('name')?.setFilterValue(event.target.value)
                }
                className="max-w-sm"
              />
              <Button
                variant="outline"
                onClick={exportToCSV}
                className="ml-auto mr-2"
              >
                <Download className="mr-2 h-4 w-4" />
                Export CSV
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
                      return (
                        <DropdownMenuCheckboxItem
                          key={column.id}
                          className="capitalize"
                          checked={column.getIsVisible()}
                          onCheckedChange={(value) =>
                            column.toggleVisibility(!!value)
                          }
                        >
                          {column.id}
                        </DropdownMenuCheckboxItem>
                      );
                    })}
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
            <div className="overflow-hidden rounded-md border">
              <Table>
                <TableHeader>
                  {table.getHeaderGroups().map((headerGroup) => (
                    <TableRow key={headerGroup.id}>
                      {headerGroup.headers.map((header) => (
                        <TableHead key={header.id}>
                          {header.isPlaceholder
                            ? null
                            : flexRender(
                                header.column.columnDef.header,
                                header.getContext()
                              )}
                        </TableHead>
                      ))}
                    </TableRow>
                  ))}
                </TableHeader>
                <TableBody>
                  {table.getRowModel().rows?.length ? (
                    table.getRowModel().rows.map((row) => (
                      <TableRow
                        key={row.id}
                        data-state={row.getIsSelected() && 'selected'}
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
                        colSpan={studentColumns.length}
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
                {table.getFilteredSelectedRowModel().rows.length} of{' '}
                {table.getFilteredRowModel().rows.length} row(s) selected.
              </div>
              <div className="flex items-center space-x-2">
                <div className="flex items-center space-x-2">
                  <p className="text-sm text-muted-foreground">Rows per page</p>
                  <Select
                    value={`${table.getState().pagination.pageSize}`}
                    onValueChange={(value) => {
                      table.setPageSize(Number(value));
                    }}
                  >
                    <SelectTrigger className="h-8 w-[70px]">
                      <SelectValue placeholder={table.getState().pagination.pageSize} />
                    </SelectTrigger>
                    <SelectContent side="top">
                      {[10, 25, 50, 100, 200, 500].map((pageSize) => (
                        <SelectItem key={pageSize} value={`${pageSize}`}>
                          {pageSize}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="text-sm text-muted-foreground">
                  Page {table.getState().pagination.pageIndex + 1} of{' '}
                  {table.getPageCount()}
                </div>
                <div className="space-x-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => table.setPageIndex(0)}
                    disabled={!table.getCanPreviousPage()}
                  >
                    {'<<'}
                  </Button>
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
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => table.setPageIndex(table.getPageCount() - 1)}
                    disabled={!table.getCanNextPage()}
                  >
                    {'>>'}
                  </Button>
                </div>
              </div>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

// Attendance Tab Component
function AttendanceTab({ courseId }: { courseId: string }) {
  const [sessions, setSessions] = useState<any[]>([]);
  const [students, setStudents] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [selectedSession, setSelectedSession] = useState<string | null>(null);
  const [attendanceRecords, setAttendanceRecords] = useState<Record<string, { status: string; notes?: string }>>({});
  const [creating, setCreating] = useState(false);
  const [saving, setSaving] = useState(false);

  // Form state for new session
  const [newSession, setNewSession] = useState({
    sessionDate: new Date(),
    sessionType: "Class",
    notes: "",
  });

  const loadAttendanceData = async () => {
    setLoading(true);
    try {
      const [sessionsData, studentsData] = await Promise.all([
        getAttendanceSessions(courseId),
        getCourseStudents(courseId),
      ]);
      setSessions(sessionsData || []);
      setStudents(studentsData || []);
    } catch (error) {
      console.error("Error loading attendance data:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAttendanceData();
  }, [courseId]);

  const handleCreateSession = async () => {
    setCreating(true);
    try {
      const result = await createAttendanceSession(courseId, {
        sessionDate: newSession.sessionDate,
        sessionType: newSession.sessionType || "Class",
        notes: newSession.notes || undefined,
      });
      if (result.success) {
        toastSuccess("Attendance session created successfully");
        setShowCreateForm(false);
        setNewSession({
          sessionDate: new Date(),
          sessionType: "Class",
          notes: "",
        });
        await loadAttendanceData();
      } else {
        toastError(result.error || "Failed to create attendance session");
      }
    } catch (error) {
      console.error("Error creating session:", error);
      toastError("Failed to create attendance session. Please try again.");
    } finally {
      setCreating(false);
    }
  };

  const handleSelectSession = (sessionId: string) => {
    setSelectedSession(sessionId);
    const session = sessions.find((s) => s.id === sessionId);
    if (session) {
      const records: Record<string, { status: string; notes?: string }> = {};
      session.records.forEach((record: any) => {
        records[record.userId] = {
          status: record.status,
          notes: record.notes || "",
        };
      });
      // Initialize all students with absent if no record exists
      students.forEach((student) => {
        if (!records[student.id]) {
          records[student.id] = { status: "absent" };
        }
      });
      setAttendanceRecords(records);
    }
  };

  const handleUpdateRecord = (userId: string, status: string, notes?: string) => {
    setAttendanceRecords((prev) => ({
      ...prev,
      [userId]: { status, notes: notes || "" },
    }));
  };

  const handleMarkAllPresent = () => {
    const updatedRecords: Record<string, { status: string; notes?: string }> = {};
    students.forEach((student) => {
      updatedRecords[student.id] = {
        status: "present",
        notes: attendanceRecords[student.id]?.notes || "",
      };
    });
    setAttendanceRecords(updatedRecords);
  };

  const handleMarkAllAbsent = () => {
    const updatedRecords: Record<string, { status: string; notes?: string }> = {};
    students.forEach((student) => {
      updatedRecords[student.id] = {
        status: "absent",
        notes: attendanceRecords[student.id]?.notes || "",
      };
    });
    setAttendanceRecords(updatedRecords);
  };

  const handleSaveRecords = async () => {
    if (!selectedSession) return;
    setSaving(true);
    try {
      const records = Object.entries(attendanceRecords).map(([userId, data]) => ({
        userId,
        status: data.status as "present" | "absent" | "late" | "excused",
        notes: data.notes,
      }));
      const result = await updateAttendanceRecords(selectedSession, records);
      if (result.success) {
        toastSuccess("Attendance records saved successfully");
        await loadAttendanceData();
        setSelectedSession(null);
        setAttendanceRecords({});
      } else {
        toastError(result.error || "Failed to save attendance records");
      }
    } catch (error) {
      console.error("Error saving records:", error);
      toastError("Failed to save attendance records. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case "present":
        return <CheckCircle2 className="h-4 w-4 text-green-600" />;
      case "late":
        return <Clock className="h-4 w-4 text-yellow-600" />;
      case "excused":
        return <FileX className="h-4 w-4 text-blue-600" />;
      default:
        return <XCircle className="h-4 w-4 text-red-600" />;
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "present":
        return "bg-green-100 text-green-800 dark:bg-green-900/20 dark:text-green-400";
      case "late":
        return "bg-yellow-100 text-yellow-800 dark:bg-yellow-900/20 dark:text-yellow-400";
      case "excused":
        return "bg-blue-100 text-blue-800 dark:bg-blue-900/20 dark:text-blue-400";
      default:
        return "bg-red-100 text-red-800 dark:bg-red-900/20 dark:text-red-400";
    }
  };

  if (loading) {
    return (
      <Card>
        <CardContent className="p-8 text-center">
          <p className="text-muted-foreground">Loading attendance data...</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      {/* Create New Session */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle className="flex items-center gap-2">
              <Calendar className="h-5 w-5" />
              Attendance Sessions
            </CardTitle>
            <Button
              onClick={() => setShowCreateForm(!showCreateForm)}
              size="sm"
              variant={showCreateForm ? "outline" : "default"}
            >
              <Plus className="h-4 w-4 mr-2" />
              {showCreateForm ? "Cancel" : "New Session"}
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          {showCreateForm && (
            <div className="space-y-4 p-4 border rounded-lg bg-muted/50">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="sessionDate">Session Date</Label>
                  <div className="mt-1">
                    <DatePicker
                      value={newSession.sessionDate}
                      onChange={(date) =>
                        setNewSession({ ...newSession, sessionDate: date || new Date() })
                      }
                      placeholder="Select date"
                    />
                  </div>
                </div>
                <div>
                  <Label htmlFor="sessionType">Session Type</Label>
                  <Input
                    id="sessionType"
                    value={newSession.sessionType}
                    onChange={(e) =>
                      setNewSession({ ...newSession, sessionType: e.target.value })
                    }
                    placeholder="e.g., Lecture, Lab, Seminar"
                    className="mt-1"
                  />
                </div>
              </div>
              <div>
                <Label htmlFor="notes">Notes (Optional)</Label>
                <Textarea
                  id="notes"
                  value={newSession.notes}
                  onChange={(e) =>
                    setNewSession({ ...newSession, notes: e.target.value })
                  }
                  placeholder="Additional notes about this session"
                  className="mt-1"
                  rows={2}
                />
              </div>
              <Button onClick={handleCreateSession} disabled={creating}>
                {creating ? "Creating..." : "Create Session"}
              </Button>
            </div>
          )}

          {/* Sessions List */}
          <div className="mt-4 space-y-2">
            {sessions.length === 0 ? (
              <p className="text-sm text-muted-foreground text-center py-4">
                No attendance sessions yet. Create one to get started.
              </p>
            ) : (
              sessions.map((session) => (
                <div
                  key={session.id}
                  className={cn(
                    "p-4 border rounded-lg cursor-pointer transition-colors",
                    selectedSession === session.id
                      ? "bg-primary/10 border-primary"
                      : "hover:bg-muted/50"
                  )}
                  onClick={() => handleSelectSession(session.id)}
                >
                  <div className="flex items-center justify-between">
                    <div>
                      <div className="font-medium">
                        {new Date(session.sessionDate).toLocaleDateString("en-US", {
                          weekday: "long",
                          year: "numeric",
                          month: "long",
                          day: "numeric",
                        })}
                      </div>
                      {session.sessionType && (
                        <div className="text-sm text-muted-foreground">
                          {session.sessionType}
                        </div>
                      )}
                      <div className="text-xs text-muted-foreground mt-1">
                        {session.records.length} students recorded
                      </div>
                    </div>
                    {selectedSession === session.id && (
                      <Badge variant="outline">Selected</Badge>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        </CardContent>
      </Card>

      {/* Attendance Records */}
      {selectedSession && (
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle className="flex items-center gap-2">
                <Users className="h-5 w-5" />
                Mark Attendance
              </CardTitle>
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleMarkAllPresent}
                >
                  Mark All Present
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleMarkAllAbsent}
                >
                  Mark All Absent
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setSelectedSession(null);
                    setAttendanceRecords({});
                  }}
                >
                  Cancel
                </Button>
                <Button onClick={handleSaveRecords} disabled={saving} size="sm">
                  {saving ? "Saving..." : "Save Attendance"}
                </Button>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            {students.length === 0 ? (
              <p className="text-sm text-muted-foreground text-center py-4">
                No students enrolled in this course.
              </p>
            ) : (
              <div className="space-y-2">
                {students.map((student) => {
                  const record = attendanceRecords[student.id] || { status: "absent" };
                  return (
                    <div
                      key={student.id}
                      className="flex items-center gap-4 p-4 border rounded-lg"
                    >
                      <div className="flex-1">
                        <div className="font-medium">
                          {student.firstName} {student.lastName}
                        </div>
                        <div className="text-sm text-muted-foreground">
                          {student.email}
                          {student.studentId && ` • ${student.studentId}`}
                        </div>
                      </div>
                      <div className="flex items-center gap-4">
                        <div className="flex items-center gap-4">
                          <label className="flex items-center gap-2 cursor-pointer">
                            <input
                              type="radio"
                              name={`attendance-${student.id}`}
                              value="present"
                              checked={record.status === "present"}
                              onChange={(e) => handleUpdateRecord(student.id, e.target.value)}
                              className="w-4 h-4 text-green-600 focus:ring-green-500"
                            />
                            <span className="text-sm">Present</span>
                          </label>
                          <label className="flex items-center gap-2 cursor-pointer">
                            <input
                              type="radio"
                              name={`attendance-${student.id}`}
                              value="absent"
                              checked={record.status === "absent"}
                              onChange={(e) => handleUpdateRecord(student.id, e.target.value)}
                              className="w-4 h-4 text-red-600 focus:ring-red-500"
                            />
                            <span className="text-sm">Absent</span>
                          </label>
                          <label className="flex items-center gap-2 cursor-pointer">
                            <input
                              type="radio"
                              name={`attendance-${student.id}`}
                              value="late"
                              checked={record.status === "late"}
                              onChange={(e) => handleUpdateRecord(student.id, e.target.value)}
                              className="w-4 h-4 text-yellow-600 focus:ring-yellow-500"
                            />
                            <span className="text-sm">Late</span>
                          </label>
                          <label className="flex items-center gap-2 cursor-pointer">
                            <input
                              type="radio"
                              name={`attendance-${student.id}`}
                              value="excused"
                              checked={record.status === "excused"}
                              onChange={(e) => handleUpdateRecord(student.id, e.target.value)}
                              className="w-4 h-4 text-blue-600 focus:ring-blue-500"
                            />
                            <span className="text-sm">Excused</span>
                          </label>
                        </div>
                        <div className={cn("p-1 rounded", getStatusColor(record.status))}>
                          {getStatusIcon(record.status)}
                        </div>
                      </div>
                      <Input
                        placeholder="Notes (optional)"
                        value={record.notes || ""}
                        onChange={(e) =>
                          handleUpdateRecord(student.id, record.status, e.target.value)
                        }
                        className="w-48"
                      />
                    </div>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}

// Main Component
export default function TeacherCoursePage() {
  const params = useParams();
  const router = useRouter();
  const courseId = params.courseid as string;
  const [activeTab, setActiveTab] = useState("main");
  const [courseData, setCourseData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showModuleDialog, setShowModuleDialog] = useState(false);
  const [moduleTitle, setModuleTitle] = useState("");
  const [isCreatingModule, setIsCreatingModule] = useState(false);
  const [moduleError, setModuleError] = useState<string | null>(null);
  const [isReloadingCourse, setIsReloadingCourse] = useState(false);

  const loadCourseData = async () => {
    setLoading(true);
    setError(null);
    try {
      const course = await getCourseDetails(courseId);
      setCourseData(course);
    } catch (error) {
      console.error("Error loading course data:", error);
      const errorMessage = error instanceof Error ? error.message : "Failed to load course";
      setError(errorMessage);
      setCourseData(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (courseId) {
      loadCourseData();
    }
  }, [courseId]);

  useEffect(() => {
    const handleHashChange = () => {
      const hash = window.location.hash.replace("#", "");
      if (NAV_TABS.some((tab) => tab.id === hash)) {
        setActiveTab(hash);
      } else if (!hash && NAV_TABS.length > 0) {
        setActiveTab(NAV_TABS[0].id);
      }
    };

    window.addEventListener("hashchange", handleHashChange);
    handleHashChange();

    return () => {
      window.removeEventListener("hashchange", handleHashChange);
    };
  }, []);

  useEffect(() => {
    if (window.location.hash.replace("#", "") !== activeTab) {
      window.history.replaceState(null, "", `#${activeTab}`);
    }
  }, [activeTab]);

  const handleContentClick = (content: any) => {
    // Route all content types to content page
    router.push(`/teacher/courses/${courseId}/content/${content.id}`);
  };

  const handleContentMove = async (contentId: string, targetModuleId: string | null) => {
    try {
      await updateContent(contentId, { moduleId: targetModuleId });
      toastSuccess("Content moved successfully");
      // Reload course data to reflect the change
      await loadCourseData();
    } catch (error) {
      console.error("Error moving content:", error);
      toastError("Failed to move content. Please try again.");
    }
  };

  const handleDuplicate = async (content: any) => {
    try {
      // Navigate to appropriate create page with duplicate ID in URL
      // The create page will fetch the content and prefill the form
      if (content.contentType === "assignment") {
        router.push(`/teacher/courses/${courseId}/assignments/create?duplicate=${content.id}`);
      } else {
        // For other content types, fetch and duplicate via API, then navigate to edit
        const fullContent = await getContentById(content.id);
        if (!fullContent) {
          toastError("Failed to load content details");
          return;
        }

        // Create a duplicate of the content
        const result = await createContent(courseId, {
          contentType: fullContent.contentType,
          title: `${fullContent.title} (Copy)`,
          description: fullContent.description || undefined,
          moduleId: fullContent.module?.id || null,
          isPublished: false, // Always start as draft
          isGradeable: fullContent.isGradeable,
          maxPoints: fullContent.maxPoints || undefined,
          dueDate: fullContent.dueDate ? new Date(fullContent.dueDate).toISOString() : undefined,
        });

        if (result.error) {
          toastError(result.error);
          return;
        }

        if (result.content) {
          toastSuccess("Content duplicated successfully");
          // Navigate to edit page
          router.push(`/teacher/courses/${courseId}/content/${result.content.id}/edit`);
        }
      }
    } catch (error) {
      console.error("Error duplicating content:", error);
      toastError("Failed to duplicate content. Please try again.");
    }
  };

  const handleCreateModule = async () => {
    if (!moduleTitle.trim()) {
      setModuleError("Lesson name is required");
      return;
    }

    setIsCreatingModule(true);
    setModuleError(null);

    try {
      const result = await createModule(courseId, {
        title: moduleTitle.trim(),
      });

      if (result.error) {
        toastError(result.error);
        setModuleError(result.error);
        setIsCreatingModule(false);
        return;
      }

      toastSuccess("Lesson created successfully");
      // Reset form and close dialog
      setModuleTitle("");
      setShowModuleDialog(false);
      setModuleError(null);

      // Reload course data to show the new lesson
      setIsReloadingCourse(true);
      try {
        await loadCourseData();
      } finally {
        setIsReloadingCourse(false);
      }
    } catch (error) {
      console.error("Error creating lesson:", error);
      const errorMessage = "Failed to create lesson. Please try again.";
      toastError(errorMessage);
      setModuleError(errorMessage);
    } finally {
      setIsCreatingModule(false);
    }
  };

  const handleDeleteModule = async (moduleId: string) => {
    try {
      const result = await deleteModule(moduleId);

      if (result.error) {
        toastError(result.error);
        return;
      }

      toastSuccess("Lesson deleted successfully");

      // Reload course data to reflect the deletion
      setIsReloadingCourse(true);
      try {
        await loadCourseData();
      } finally {
        setIsReloadingCourse(false);
      }
    } catch (error) {
      console.error("Error deleting lesson:", error);
      toastError("Failed to delete lesson. Please try again.");
      return;
    }
  };

  if (loading) {
    return <TeacherCoursePageSkeleton />;
  }

  if (error || !courseData) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <p className="text-lg font-semibold mb-2">
            {error || "Course not found"}
          </p>
          {error && (
            <p className="text-sm text-muted-foreground mb-4">
              Course ID: {courseId}
            </p>
          )}
          <Button asChild className="mt-4">
            <Link href="/teacher/courses">Back to Courses</Link>
          </Button>
        </div>
      </div>
    );
  }

  return (
    <DndProvider backend={HTML5Backend}>

      <div className="min-h-screen bg-background mb-10 max-w-[1100px] mx-auto">
        <CourseHeader courseData={courseData} />

        <PageNavigation activeTabId={activeTab} setActiveTabId={setActiveTab} />

        <div className="max-w-screen-xl mx-auto px-4">
          <div className="pt-6 space-y-8">
            {activeTab === "main" && (
              <>
                <AnnouncementsSection
                  announcements={courseData.announcements}
                  courseId={courseId}
                />

                <div className="border border-border rounded-lg bg-background shadow-sm overflow-hidden">
                  <div className="bg-background px-4 sm:px-6 py-3 border-b border-border">
                    <div className="flex items-center justify-between">
                      <h3 className="text-base font-semibold text-foreground">
                        Course Content
                      </h3>
                      <Dialog open={showModuleDialog} onOpenChange={setShowModuleDialog}>
                        <DialogTrigger asChild>
                      <Button size="sm" variant="outline">
                        <Plus className="h-4 w-4 mr-2" />
                        Add Lesson
                      </Button>
                        </DialogTrigger>
                        <DialogContent>
                          <DialogHeader>
                            <DialogTitle>Create New Lesson</DialogTitle>
                            <DialogDescription>
                              Enter a name for the new lesson. You can add content to it later.
                            </DialogDescription>
                          </DialogHeader>
                          <div className="space-y-4 py-4">
                            {moduleError && (
                              <div className="p-3 border border-destructive/50 bg-destructive/10 rounded-lg">
                                <p className="text-sm text-destructive">{moduleError}</p>
                              </div>
                            )}
                            <div>
                              <Label htmlFor="module-title">Lesson Name</Label>
                              <Input
                                id="module-title"
                                placeholder="e.g., Lesson 1: Introduction"
                                value={moduleTitle}
                                onChange={(e) => {
                                  setModuleTitle(e.target.value);
                                  setModuleError(null);
                                }}
                                onKeyDown={(e) => {
                                  if (e.key === "Enter" && !isCreatingModule) {
                                    handleCreateModule();
                                  }
                                }}
                                className="mt-2"
                                disabled={isCreatingModule}
                                autoFocus
                              />
                            </div>
                          </div>
                          <DialogFooter>
                            <Button
                              variant="outline"
                              onClick={() => {
                                setShowModuleDialog(false);
                                setModuleTitle("");
                                setModuleError(null);
                              }}
                              disabled={isCreatingModule}
                            >
                              Cancel
                            </Button>
                            <Button
                              onClick={handleCreateModule}
                              disabled={isCreatingModule || !moduleTitle.trim()}
                            >
                              {isCreatingModule ? (
                                <>
                                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-current mr-2"></div>
                                  Creating...
                                </>
                              ) : (
                                "Create Module"
                              )}
                            </Button>
                          </DialogFooter>
                        </DialogContent>
                      </Dialog>
                    </div>
                  </div>
                  <div className="divide-y divide-border">
                    {courseData.modules && courseData.modules.length > 0 ? (
                      <>
                        {courseData.modules.map((module: any) => (
                          <ContentModule
                            key={module.id}
                            module={module}
                            courseId={courseId}
                            onContentClick={handleContentClick}
                            onContentMove={handleContentMove}
                            onDuplicate={handleDuplicate}
                            onDelete={handleDeleteModule}
                          />
                        ))}
                        {/* Standalone Content (Additional Resources) */}
                        {courseData.standaloneContent && courseData.standaloneContent.length > 0 && (
                          <div className="bg-background border-b border-border last:border-b-0">
                            <div className="flex items-center p-4 justify-between border-b border-border">
                              <div className="flex items-center gap-2">
                                <h3 className="text-foreground font-bold text-sm uppercase">
                                  Additional Resources
                                </h3>
                              </div>
                            </div>
                            <DroppableModuleContainer moduleId={null} onDrop={handleContentMove}>
                            <div className="divide-y divide-border/50">
                                {courseData.standaloneContent.map((content: any) => (
                                  <DraggableContentItem
                                    key={content.id}
                                    content={content}
                                    courseId={courseId}
                                    onContentClick={handleContentClick}
                                    onDuplicate={handleDuplicate}
                                    />
                                ))}
                                      </div>
                            </DroppableModuleContainer>
                          </div>
                        )}
                      </>
                    ) : courseData.standaloneContent && courseData.standaloneContent.length > 0 ? (
                      <>
                        {/* Only standalone content, no modules */}
                        <div className="bg-background border-b border-border last:border-b-0">
                          <div className="flex items-center p-4 justify-between border-b border-border">
                            <div className="flex items-center gap-2">
                              <h3 className="text-foreground font-bold text-sm uppercase">
                                Additional Resources
                              </h3>
                            </div>
                          </div>
                          <DroppableModuleContainer moduleId={null} onDrop={handleContentMove}>
                          <div className="divide-y divide-border/50">
                              {courseData.standaloneContent.map((content: any) => (
                                <DraggableContentItem
                                  key={content.id}
                                  content={content}
                                  courseId={courseId}
                                  onContentClick={handleContentClick}
                                  onDuplicate={handleDuplicate}
                                  />
                              ))}
                                    </div>
                          </DroppableModuleContainer>
                        </div>
                      </>
                    ) : (
                      <div className="p-8 text-center text-muted-foreground">
                        <BookOpen className="h-12 w-12 mx-auto mb-4 opacity-50" />
                        <h3 className="text-lg font-medium mb-2">
                          No Course Content Yet
                        </h3>
                        <p className="text-sm mb-4">
                          Start building your course by adding content.
                        </p>
                        <Button variant="outline">
                          <Plus className="h-4 w-4 mr-2" />
                          Add Your First Content
                        </Button>
                      </div>
                    )}
                  </div>
                </div>
              </>
            )}

            {activeTab === "students" && (
              <StudentsTab courseId={courseId} />
            )}

            {activeTab === "attendance" && (
              <AttendanceTab courseId={courseId} />
            )}

            {activeTab === "settings" && (
              <Card>
                <CardContent className="p-6">
                  <h3 className="text-lg font-semibold mb-4">Course Settings</h3>
                  <p className="text-muted-foreground">
                    Settings management coming soon...
                  </p>
                </CardContent>
              </Card>
            )}
          </div>
        </div>
      </div>

    </DndProvider>
  );
}

