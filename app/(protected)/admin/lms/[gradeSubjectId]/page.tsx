"use client";

import React, { useState, useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import { motion } from "framer-motion";
import {
  ArrowLeft,
  Plus,
  Loader2,
  BookOpen,
  FileText,
  ClipboardList,
  Users,
  Calendar,
  Edit,
  Trash2,
  Check,
  X,
  ChevronDown,
  ChevronUp,
  Megaphone,
  Pin,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { toastSuccess, toastError } from "@/lib/toast-helpers";
import { getGradeSubjectsForLMS } from "@/features/admin/lms/queries/get-grade-subjects-for-lms";
import { getLessonsByGradeSubject } from "@/features/admin/lms/queries/get-lessons-by-grade-subject";
import { getLessonWithContent } from "@/features/admin/lms/queries/get-lesson-with-content";
import { getAssignmentsByGradeSubject } from "@/features/admin/lms/queries/get-assignments-by-grade-subject";
import { getAttendanceByGradeSubject } from "@/features/admin/lms/queries/get-attendance-by-grade-subject";
import { getStudentsByGradeSection } from "@/features/admin/grades/queries/get-students-by-grade-section";
import { createLesson } from "@/features/admin/lms/mutations/create-lesson";
import { updateLesson } from "@/features/admin/lms/mutations/update-lesson";
import { deleteLesson } from "@/features/admin/lms/mutations/delete-lesson";
import { createResource } from "@/features/admin/lms/mutations/create-resource";
import { updateResource } from "@/features/admin/lms/mutations/update-resource";
import { deleteResource } from "@/features/admin/lms/mutations/delete-resource";
import { createAssignment } from "@/features/admin/lms/mutations/create-assignment";
import { updateAssignment } from "@/features/admin/lms/mutations/update-assignment";
import { deleteAssignment } from "@/features/admin/lms/mutations/delete-assignment";
import { gradeAssignment } from "@/features/admin/lms/mutations/grade-assignment";
import { bulkMarkAttendance } from "@/features/admin/lms/mutations/bulk-mark-attendance";
import { getActiveAcademicYear } from "@/features/admin/academic-year/queries/get-active-academic-year";
import { getAnnouncementsByGradeSubject } from "@/features/admin/lms/queries/get-announcements-by-grade-subject";
import { createAnnouncement } from "@/features/admin/lms/mutations/create-announcement";
import { updateAnnouncement } from "@/features/admin/lms/mutations/update-announcement";
import { deleteAnnouncement } from "@/features/admin/lms/mutations/delete-announcement";

type GradeSubject = Awaited<ReturnType<typeof getGradeSubjectsForLMS>>[0];
type Lesson = Awaited<ReturnType<typeof getLessonWithContent>>;
type Resource = NonNullable<Lesson>["resources"][0];
type Assignment = NonNullable<Lesson>["assignments"][0];
type Attendance = Awaited<ReturnType<typeof getAttendanceByGradeSubject>>[0];
type Student = Awaited<ReturnType<typeof getStudentsByGradeSection>>[0];
type Announcement = Awaited<ReturnType<typeof getAnnouncementsByGradeSubject>>[0];

export default function LMSDetailPage() {
  const router = useRouter();
  const params = useParams();
  const gradeSubjectId = params.gradeSubjectId as string;

  const [gradeSubject, setGradeSubject] = useState<GradeSubject | null>(null);
  const [lessons, setLessons] = useState<NonNullable<Lesson>[]>([]);
  const [expandedLessons, setExpandedLessons] = useState<Set<string>>(new Set());
  const [attendance, setAttendance] = useState<Attendance[]>([]);
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [students, setStudents] = useState<Student[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [academicYear, setAcademicYear] = useState<{ id: string } | null>(null);

  // Dialog states
  const [lessonDialogOpen, setLessonDialogOpen] = useState(false);
  const [resourceDialogOpen, setResourceDialogOpen] = useState(false);
  const [assignmentDialogOpen, setAssignmentDialogOpen] = useState(false);
  const [attendanceDialogOpen, setAttendanceDialogOpen] = useState(false);
  const [gradeDialogOpen, setGradeDialogOpen] = useState(false);
  const [announcementDialogOpen, setAnnouncementDialogOpen] = useState(false);

  // Form states
  const [editingLesson, setEditingLesson] = useState<NonNullable<Lesson> | null>(null);
  const [editingResource, setEditingResource] = useState<Resource | null>(null);
  const [editingAssignment, setEditingAssignment] = useState<Assignment | null>(null);
  const [selectedAssignment, setSelectedAssignment] = useState<Assignment | null>(null);
  const [editingAnnouncement, setEditingAnnouncement] = useState<Announcement | null>(null);

  // Lesson form
  const [lessonTitle, setLessonTitle] = useState("");
  const [lessonDescription, setLessonDescription] = useState("");
  const [lessonContent, setLessonContent] = useState("");
  const [lessonDate, setLessonDate] = useState("");

  // Resource form
  const [resourceTitle, setResourceTitle] = useState("");
  const [resourceDescription, setResourceDescription] = useState("");
  const [resourceType, setResourceType] = useState("PDF");
  const [resourceUrl, setResourceUrl] = useState("");
  const [selectedLessonId, setSelectedLessonId] = useState<string>("");

  // Assignment form
  const [assignmentTitle, setAssignmentTitle] = useState("");
  const [assignmentDescription, setAssignmentDescription] = useState("");
  const [assignmentType, setAssignmentType] = useState<"HOMEWORK" | "TEST" | "EXAM">("HOMEWORK");
  const [maxMarks, setMaxMarks] = useState("");
  const [dueDate, setDueDate] = useState("");

  // Attendance form
  const [attendanceDate, setAttendanceDate] = useState("");
  const [studentAttendance, setStudentAttendance] = useState<Record<string, "Present" | "Absent" | "Late" | "Excused">>({});

  // Grading form
  const [assignmentGrades, setAssignmentGrades] = useState<Record<string, { marksObtained?: number; grade?: string; remarks?: string }>>({});

  // Announcement form
  const [announcementTitle, setAnnouncementTitle] = useState("");
  const [announcementContent, setAnnouncementContent] = useState("");
  const [announcementIsPinned, setAnnouncementIsPinned] = useState(false);

  useEffect(() => {
    fetchData();
  }, [gradeSubjectId]);

  const fetchData = async () => {
    try {
      setIsLoading(true);
      const [subjects, year] = await Promise.all([
        getGradeSubjectsForLMS(),
        getActiveAcademicYear(),
      ]);
      
      const subject = subjects.find((s) => s.id === gradeSubjectId);
      if (!subject) {
        toastError("Subject not found");
        router.push("/admin/lms");
        return;
      }

      setGradeSubject(subject);
      setAcademicYear(year);

      const [lessonsData, attendanceData, announcementsData, studentsData] = await Promise.all([
        getLessonsByGradeSubject(subject.id, year.id),
        getAttendanceByGradeSubject(subject.id, year.id),
        getAnnouncementsByGradeSubject(subject.id, year.id),
        getStudentsByGradeSection(subject.gradeSection.grade.id, subject.gradeSection.section),
      ]);

      // Fetch full lesson content for each lesson
      const lessonsWithContent = (await Promise.all(
        lessonsData.map(async (lesson) => {
          const fullLesson = await getLessonWithContent(lesson.id);
          return fullLesson;
        })
      )).filter((lesson): lesson is NonNullable<typeof lesson> => lesson !== null);

      setLessons(lessonsWithContent);
      setAttendance(attendanceData);
      setAnnouncements(announcementsData);
      setStudents(studentsData);

      // Initialize attendance state
      const today = new Date().toISOString().split("T")[0];
      const todayAttendance = attendanceData.filter((a) => a.attendanceDate.toISOString().split("T")[0] === today);
      const attendanceMap: Record<string, "Present" | "Absent" | "Late" | "Excused"> = {};
      studentsData.forEach((student) => {
        const existing = todayAttendance.find((a) => a.studentId === student.id);
        attendanceMap[student.id] = existing?.status as "Present" | "Absent" | "Late" | "Excused" || "Present";
      });
      setStudentAttendance(attendanceMap);
    } catch (error) {
      console.error("Error fetching data:", error);
      toastError("Failed to load data");
    } finally {
      setIsLoading(false);
    }
  };

  const handleCreateLesson = async () => {
    if (!lessonTitle || !lessonDate || !gradeSubject || !academicYear) return;

    try {
      await createLesson({
        gradeSubjectId: gradeSubject.id,
        title: lessonTitle,
        description: lessonDescription || undefined,
        content: lessonContent || undefined,
        lessonDate: new Date(lessonDate),
      });
      setLessonDialogOpen(false);
      resetLessonForm();
      toastSuccess("Lesson created successfully");
      fetchData(); // Refresh to get updated lesson with content
    } catch (error) {
      toastError("Failed to create lesson");
    }
  };

  const handleUpdateLesson = async () => {
    if (!editingLesson || !lessonTitle) return;

    try {
      await updateLesson({
        id: editingLesson.id,
        title: lessonTitle,
        description: lessonDescription || undefined,
        content: lessonContent || undefined,
        lessonDate: lessonDate ? new Date(lessonDate) : undefined,
      });
      setLessonDialogOpen(false);
      resetLessonForm();
      toastSuccess("Lesson updated successfully");
      fetchData(); // Refresh to get updated lesson with content
    } catch (error) {
      toastError("Failed to update lesson");
    }
  };

  const handleDeleteLesson = async (lessonId: string) => {
    if (!confirm("Are you sure you want to delete this lesson? This will also delete all resources and assignments in this lesson.")) return;

    try {
      await deleteLesson(lessonId);
      toastSuccess("Lesson deleted successfully");
      fetchData(); // Refresh to get updated lessons
    } catch (error) {
      toastError("Failed to delete lesson");
    }
  };

  const handleCreateResource = async () => {
    if (!resourceTitle || !selectedLessonId) {
      toastError("Please select a lesson");
      return;
    }

    try {
      await createResource({
        lessonId: selectedLessonId,
        title: resourceTitle,
        description: resourceDescription || undefined,
        resourceType,
        url: resourceUrl || undefined,
      });
      setResourceDialogOpen(false);
      resetResourceForm();
      toastSuccess("Resource created successfully");
      fetchData(); // Refresh to get updated lesson content
    } catch (error) {
      toastError("Failed to create resource");
    }
  };

  const handleUpdateResource = async () => {
    if (!editingResource || !resourceTitle) return;

    try {
      await updateResource({
        id: editingResource.id,
        title: resourceTitle,
        description: resourceDescription || undefined,
        resourceType,
        url: resourceUrl || undefined,
      });
      setResourceDialogOpen(false);
      resetResourceForm();
      toastSuccess("Resource updated successfully");
      fetchData(); // Refresh to get updated lesson content
    } catch (error) {
      toastError("Failed to update resource");
    }
  };

  const handleDeleteResource = async (resourceId: string) => {
    if (!confirm("Are you sure you want to delete this resource?")) return;

    try {
      await deleteResource(resourceId);
      toastSuccess("Resource deleted successfully");
      fetchData(); // Refresh to get updated lesson content
    } catch (error) {
      toastError("Failed to delete resource");
    }
  };

  const handleCreateAssignment = async () => {
    if (!assignmentTitle || !selectedLessonId) {
      toastError("Please select a lesson");
      return;
    }

    try {
      await createAssignment({
        lessonId: selectedLessonId,
        title: assignmentTitle,
        description: assignmentDescription || undefined,
        assignmentType,
        maxMarks: maxMarks ? parseFloat(maxMarks) : undefined,
        dueDate: dueDate ? new Date(dueDate) : undefined,
      });
      setAssignmentDialogOpen(false);
      resetAssignmentForm();
      toastSuccess("Assignment created successfully");
      fetchData(); // Refresh to get updated lesson content
    } catch (error) {
      toastError("Failed to create assignment");
    }
  };

  const handleUpdateAssignment = async () => {
    if (!editingAssignment || !assignmentTitle) return;

    try {
      await updateAssignment({
        id: editingAssignment.id,
        title: assignmentTitle,
        description: assignmentDescription || undefined,
        assignmentType,
        maxMarks: maxMarks ? parseFloat(maxMarks) : undefined,
        dueDate: dueDate ? new Date(dueDate) : undefined,
      });
      setAssignmentDialogOpen(false);
      resetAssignmentForm();
      toastSuccess("Assignment updated successfully");
      fetchData(); // Refresh to get updated lesson content
    } catch (error) {
      toastError("Failed to update assignment");
    }
  };

  const handleDeleteAssignment = async (assignmentId: string) => {
    if (!confirm("Are you sure you want to delete this assignment?")) return;

    try {
      await deleteAssignment(assignmentId);
      toastSuccess("Assignment deleted successfully");
      fetchData(); // Refresh to get updated lesson content
    } catch (error) {
      toastError("Failed to delete assignment");
    }
  };

  const handleMarkAttendance = async () => {
    if (!attendanceDate || !gradeSubject || !academicYear) return;

    try {
      const studentsList = students.map((student) => ({
        studentId: student.id,
        status: studentAttendance[student.id] || "Present",
      }));

      await bulkMarkAttendance({
        gradeSubjectId: gradeSubject.id,
        attendanceDate: new Date(attendanceDate),
        students: studentsList,
      });

      toastSuccess("Attendance marked successfully");
      setAttendanceDialogOpen(false);
      fetchData();
    } catch (error) {
      toastError("Failed to mark attendance");
    }
  };

  const handleGradeAssignment = async (studentId: string) => {
    if (!selectedAssignment) return;

    const grade = assignmentGrades[studentId];
    if (!grade) return;

    try {
      await gradeAssignment({
        assignmentId: selectedAssignment.id,
        studentId,
        marksObtained: grade.marksObtained,
        grade: grade.grade,
        remarks: grade.remarks,
      });
      toastSuccess("Grade saved successfully");
      fetchData();
    } catch (error) {
      toastError("Failed to save grade");
    }
  };

  const resetLessonForm = () => {
    setLessonTitle("");
    setLessonDescription("");
    setLessonContent("");
    setLessonDate("");
    setEditingLesson(null);
  };

  const resetResourceForm = () => {
    setResourceTitle("");
    setResourceDescription("");
    setResourceType("PDF");
    setResourceUrl("");
    setSelectedLessonId("");
    setEditingResource(null);
  };

  const resetAssignmentForm = () => {
    setAssignmentTitle("");
    setAssignmentDescription("");
    setAssignmentType("HOMEWORK");
    setMaxMarks("");
    setDueDate("");
    setSelectedLessonId("");
    setEditingAssignment(null);
  };

  const openEditLesson = (lesson: NonNullable<Lesson>) => {
    setEditingLesson(lesson);
    setLessonTitle(lesson.title);
    setLessonDescription(lesson.description || "");
    setLessonContent(lesson.content || "");
    setLessonDate(lesson.lessonDate.toISOString().split("T")[0]);
    setLessonDialogOpen(true);
  };

  const openEditResource = (resource: Resource) => {
    setEditingResource(resource);
    setResourceTitle(resource.title);
    setResourceDescription(resource.description || "");
    setResourceType(resource.resourceType);
    setResourceUrl(resource.url || "");
    setSelectedLessonId(resource.lessonId); // Now required
    setResourceDialogOpen(true);
  };

  const openEditAssignment = (assignment: Assignment) => {
    setEditingAssignment(assignment);
    setAssignmentTitle(assignment.title);
    setAssignmentDescription(assignment.description || "");
    setAssignmentType(assignment.assignmentType);
    setMaxMarks(assignment.maxMarks?.toString() || "");
    setDueDate(assignment.dueDate ? assignment.dueDate.toISOString().split("T")[0] : "");
    setSelectedLessonId(assignment.lessonId); // Now required
    setAssignmentDialogOpen(true);
  };

  const openGradeDialog = async (assignment: Assignment) => {
    setSelectedAssignment(assignment);
    // Fetch full assignment with grades
    const fullAssignment = await getAssignmentsByGradeSubject(
      gradeSubject!.id,
      academicYear!.id,
      assignment.lessonId
    );
    const assignmentWithGrades = fullAssignment.find((a) => a.id === assignment.id);
    
    const gradesMap: Record<string, { marksObtained?: number; grade?: string; remarks?: string }> = {};
    assignmentWithGrades?.grades.forEach((g) => {
      gradesMap[g.studentId] = {
        marksObtained: g.marksObtained ? Number(g.marksObtained) : undefined,
        grade: g.grade || undefined,
        remarks: g.remarks || undefined,
      };
    });
    students.forEach((student) => {
      if (!gradesMap[student.id]) {
        gradesMap[student.id] = {};
      }
    });
    setAssignmentGrades(gradesMap);
    setGradeDialogOpen(true);
  };

  const toggleLessonExpanded = (lessonId: string) => {
    const newExpanded = new Set(expandedLessons);
    if (newExpanded.has(lessonId)) {
      newExpanded.delete(lessonId);
    } else {
      newExpanded.add(lessonId);
    }
    setExpandedLessons(newExpanded);
  };

  const handleCreateAnnouncement = async () => {
    if (!announcementTitle || !announcementContent || !gradeSubject) {
      toastError("Please fill in all required fields");
      return;
    }

    try {
      await createAnnouncement({
        gradeSubjectId: gradeSubject.id,
        title: announcementTitle,
        content: announcementContent,
        isPinned: announcementIsPinned,
      });
      setAnnouncementDialogOpen(false);
      resetAnnouncementForm();
      toastSuccess("Announcement created successfully");
      fetchData();
    } catch (error) {
      toastError("Failed to create announcement");
    }
  };

  const handleUpdateAnnouncement = async () => {
    if (!editingAnnouncement || !announcementTitle || !announcementContent) return;

    try {
      await updateAnnouncement({
        id: editingAnnouncement.id,
        title: announcementTitle,
        content: announcementContent,
        isPinned: announcementIsPinned,
      });
      setAnnouncementDialogOpen(false);
      resetAnnouncementForm();
      toastSuccess("Announcement updated successfully");
      fetchData();
    } catch (error) {
      toastError("Failed to update announcement");
    }
  };

  const handleDeleteAnnouncement = async (announcementId: string) => {
    if (!confirm("Are you sure you want to delete this announcement?")) return;

    try {
      await deleteAnnouncement(announcementId);
      toastSuccess("Announcement deleted successfully");
      fetchData();
    } catch (error) {
      toastError("Failed to delete announcement");
    }
  };

  const resetAnnouncementForm = () => {
    setAnnouncementTitle("");
    setAnnouncementContent("");
    setAnnouncementIsPinned(false);
    setEditingAnnouncement(null);
  };

  const openEditAnnouncement = (announcement: Announcement) => {
    setEditingAnnouncement(announcement);
    setAnnouncementTitle(announcement.title);
    setAnnouncementContent(announcement.content);
    setAnnouncementIsPinned(announcement.isPinned);
    setAnnouncementDialogOpen(true);
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-muted/5 dark:bg-background flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (!gradeSubject) {
    return null;
  }

  return (
    <div className="min-h-screen bg-muted/5 dark:bg-background font-sans">
      <div className="p-6 md:p-8 max-w-[1600px] mx-auto space-y-6">
        {/* Header */}
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="icon" onClick={() => router.push("/admin/lms")}>
            <ArrowLeft className="w-4 h-4" />
          </Button>
          <div>
            <h1 className="text-2xl font-bold tracking-tight">
              {gradeSubject.subject.name}
            </h1>
            <p className="text-sm text-muted-foreground">
              {gradeSubject.gradeSection.grade.name} - Section {gradeSubject.gradeSection.section}
            </p>
          </div>
        </div>

        {/* Tabs */}
        <Tabs defaultValue="lessons" className="space-y-4">
          <TabsList>
            <TabsTrigger value="lessons">
              <BookOpen className="w-4 h-4 mr-2" />
              Lessons
            </TabsTrigger>
            <TabsTrigger value="announcements">
              <Megaphone className="w-4 h-4 mr-2" />
              Announcements
            </TabsTrigger>
            <TabsTrigger value="attendance">
              <Users className="w-4 h-4 mr-2" />
              Attendance
            </TabsTrigger>
          </TabsList>

          {/* Lessons Tab - Shows lessons as containers with nested resources and assignments */}
          <TabsContent value="lessons" className="space-y-4">
            <div className="flex justify-between items-center">
              <h2 className="text-xl font-semibold">Lessons</h2>
              <Button onClick={() => { resetLessonForm(); setLessonDialogOpen(true); }}>
                <Plus className="w-4 h-4 mr-2" />
                Add Lesson
              </Button>
            </div>
            <div className="space-y-4">
              {lessons.map((lesson) => {
                const isExpanded = expandedLessons.has(lesson.id);
                return (
                  <Card key={lesson.id} className="overflow-hidden">
                    <CardHeader 
                      className="cursor-pointer hover:bg-muted/50 transition-colors"
                      onClick={() => toggleLessonExpanded(lesson.id)}
                    >
                      <div className="flex justify-between items-start">
                        <div className="flex-1">
                          <div className="flex items-center gap-2">
                            {isExpanded ? (
                              <ChevronUp className="w-4 h-4 text-muted-foreground" />
                            ) : (
                              <ChevronDown className="w-4 h-4 text-muted-foreground" />
                            )}
                            <CardTitle>{lesson.title}</CardTitle>
                            <Badge variant="outline" className="ml-2">
                              {new Date(lesson.lessonDate).toLocaleDateString()}
                            </Badge>
                            <Badge variant="secondary" className="ml-2">
                              {lesson.resources.length} Resources
                            </Badge>
                            <Badge variant="secondary" className="ml-2">
                              {lesson.assignments.length} Assignments
                            </Badge>
                          </div>
                          {lesson.description && (
                            <CardDescription className="mt-2">
                              {lesson.description}
                            </CardDescription>
                          )}
                        </div>
                        <div className="flex gap-2">
                          <Button 
                            variant="ghost" 
                            size="icon" 
                            onClick={(e) => {
                              e.stopPropagation();
                              openEditLesson(lesson);
                            }}
                          >
                            <Edit className="w-4 h-4" />
                          </Button>
                          <Button 
                            variant="ghost" 
                            size="icon" 
                            onClick={(e) => {
                              e.stopPropagation();
                              handleDeleteLesson(lesson.id);
                            }}
                          >
                            <Trash2 className="w-4 h-4" />
                          </Button>
                        </div>
                      </div>
                    </CardHeader>
                    {isExpanded && (
                      <CardContent className="border-t pt-4 space-y-6">
                        {/* Lesson Content */}
                        {lesson.content && (
                          <div>
                            <h4 className="font-semibold mb-2">Lesson Content</h4>
                            <div className="prose prose-sm max-w-none bg-muted/30 p-4 rounded-md">
                              <p className="whitespace-pre-wrap">{lesson.content}</p>
                            </div>
                          </div>
                        )}

                        {/* Resources Section */}
                        <div>
                          <div className="flex justify-between items-center mb-3">
                            <h4 className="font-semibold flex items-center gap-2">
                              <FileText className="w-4 h-4" />
                              Resources ({lesson.resources.length})
                            </h4>
                            <Button 
                              size="sm" 
                              variant="outline"
                              onClick={() => {
                                setSelectedLessonId(lesson.id);
                                resetResourceForm();
                                setResourceDialogOpen(true);
                              }}
                            >
                              <Plus className="w-4 h-4 mr-2" />
                              Add Resource
                            </Button>
                          </div>
                          {lesson.resources.length > 0 ? (
                            <div className="grid gap-2">
                              {lesson.resources.map((resource) => (
                                <Card key={resource.id} className="bg-muted/30">
                                  <CardHeader className="pb-3">
                                    <div className="flex justify-between items-start">
                                      <div className="flex-1">
                                        <CardTitle className="text-base">{resource.title}</CardTitle>
                                        <CardDescription className="flex items-center gap-2 mt-1">
                                          <Badge variant="outline">{resource.resourceType}</Badge>
                                          {resource.url && (
                                            <a href={resource.url} target="_blank" rel="noopener noreferrer" className="text-blue-500 hover:underline text-xs">
                                              View Resource
                                            </a>
                                          )}
                                        </CardDescription>
                                      </div>
                                      <div className="flex gap-1">
                                        <Button variant="ghost" size="icon" onClick={() => openEditResource(resource)}>
                                          <Edit className="w-3 h-3" />
                                        </Button>
                                        <Button variant="ghost" size="icon" onClick={() => handleDeleteResource(resource.id)}>
                                          <Trash2 className="w-3 h-3" />
                                        </Button>
                                      </div>
                                    </div>
                                  </CardHeader>
                                  {resource.description && (
                                    <CardContent className="pt-0">
                                      <p className="text-sm text-muted-foreground">{resource.description}</p>
                                    </CardContent>
                                  )}
                                </Card>
                              ))}
                            </div>
                          ) : (
                            <p className="text-sm text-muted-foreground italic">No resources yet</p>
                          )}
                        </div>

                        {/* Assignments Section */}
                        <div>
                          <div className="flex justify-between items-center mb-3">
                            <h4 className="font-semibold flex items-center gap-2">
                              <ClipboardList className="w-4 h-4" />
                              Assignments ({lesson.assignments.length})
                            </h4>
                            <Button 
                              size="sm" 
                              variant="outline"
                              onClick={() => {
                                setSelectedLessonId(lesson.id);
                                resetAssignmentForm();
                                setAssignmentDialogOpen(true);
                              }}
                            >
                              <Plus className="w-4 h-4 mr-2" />
                              Add Assignment
                            </Button>
                          </div>
                          {lesson.assignments.length > 0 ? (
                            <div className="grid gap-2">
                              {lesson.assignments.map((assignment) => (
                                <Card key={assignment.id} className="bg-muted/30">
                                  <CardHeader className="pb-3">
                                    <div className="flex justify-between items-start">
                                      <div className="flex-1">
                                        <CardTitle className="text-base">{assignment.title}</CardTitle>
                                        <CardDescription className="flex items-center gap-2 mt-1 flex-wrap">
                                          <Badge>{assignment.assignmentType}</Badge>
                                          {assignment.maxMarks && (
                                            <span className="text-xs">Max: {assignment.maxMarks.toString()}</span>
                                          )}
                                          {assignment.dueDate && (
                                            <span className="text-xs">Due: {new Date(assignment.dueDate).toLocaleDateString()}</span>
                                          )}
                                        </CardDescription>
                                      </div>
                                      <div className="flex gap-1">
                                        <Button variant="ghost" size="icon" onClick={() => openGradeDialog(assignment)}>
                                          <Check className="w-3 h-3" />
                                        </Button>
                                        <Button variant="ghost" size="icon" onClick={() => openEditAssignment(assignment)}>
                                          <Edit className="w-3 h-3" />
                                        </Button>
                                        <Button variant="ghost" size="icon" onClick={() => handleDeleteAssignment(assignment.id)}>
                                          <Trash2 className="w-3 h-3" />
                                        </Button>
                                      </div>
                                    </div>
                                  </CardHeader>
                                  {assignment.description && (
                                    <CardContent className="pt-0">
                                      <p className="text-sm text-muted-foreground">{assignment.description}</p>
                                    </CardContent>
                                  )}
                                </Card>
                              ))}
                            </div>
                          ) : (
                            <p className="text-sm text-muted-foreground italic">No assignments yet</p>
                          )}
                        </div>
                      </CardContent>
                    )}
                  </Card>
                );
              })}
              {lessons.length === 0 && (
                <Card>
                  <CardContent className="py-12 text-center">
                    <p className="text-muted-foreground">No lessons yet. Create your first lesson to get started!</p>
                  </CardContent>
                </Card>
              )}
            </div>
          </TabsContent>

          {/* Announcements Tab */}
          <TabsContent value="announcements" className="space-y-4">
            <div className="flex justify-between items-center">
              <h2 className="text-xl font-semibold">Announcements</h2>
              <Button onClick={() => { resetAnnouncementForm(); setAnnouncementDialogOpen(true); }}>
                <Plus className="w-4 h-4 mr-2" />
                Add Announcement
              </Button>
            </div>
            <div className="space-y-4">
              {announcements.map((announcement) => (
                <Card key={announcement.id} className={announcement.isPinned ? "border-primary border-2" : ""}>
                  <CardHeader>
                    <div className="flex justify-between items-start">
                      <div className="flex-1">
                        <div className="flex items-center gap-2">
                          <CardTitle>{announcement.title}</CardTitle>
                          {announcement.isPinned && (
                            <Badge variant="default" className="flex items-center gap-1">
                              <Pin className="w-3 h-3" />
                              Pinned
                            </Badge>
                          )}
                        </div>
                        <CardDescription className="mt-1">
                          {new Date(announcement.createdAt).toLocaleDateString()} at {new Date(announcement.createdAt).toLocaleTimeString()}
                        </CardDescription>
                      </div>
                      <div className="flex gap-2">
                        <Button variant="ghost" size="icon" onClick={() => openEditAnnouncement(announcement)}>
                          <Edit className="w-4 h-4" />
                        </Button>
                        <Button variant="ghost" size="icon" onClick={() => handleDeleteAnnouncement(announcement.id)}>
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <div className="prose prose-sm max-w-none">
                      <p className="whitespace-pre-wrap">{announcement.content}</p>
                    </div>
                  </CardContent>
                </Card>
              ))}
              {announcements.length === 0 && (
                <Card>
                  <CardContent className="py-12 text-center">
                    <p className="text-muted-foreground">No announcements yet</p>
                  </CardContent>
                </Card>
              )}
            </div>
          </TabsContent>

          {/* Attendance Tab */}
          <TabsContent value="attendance" className="space-y-4">
            <div className="flex justify-between items-center">
              <h2 className="text-xl font-semibold">Attendance</h2>
              <Button onClick={() => { setAttendanceDate(new Date().toISOString().split("T")[0]); setAttendanceDialogOpen(true); }}>
                <Plus className="w-4 h-4 mr-2" />
                Mark Attendance
              </Button>
            </div>
            <Card>
              <CardHeader>
                <CardTitle>Recent Attendance</CardTitle>
              </CardHeader>
              <CardContent>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Date</TableHead>
                      <TableHead>Student</TableHead>
                      <TableHead>Status</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {attendance.slice(0, 20).map((a) => (
                      <TableRow key={a.id}>
                        <TableCell>{new Date(a.attendanceDate).toLocaleDateString()}</TableCell>
                        <TableCell>{a.student.firstName} {a.student.lastName}</TableCell>
                        <TableCell>
                          <Badge variant={a.status === "Present" ? "default" : "destructive"}>
                            {a.status}
                          </Badge>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>

        {/* Lesson Dialog */}
        <Dialog open={lessonDialogOpen} onOpenChange={setLessonDialogOpen}>
          <DialogContent className="max-w-2xl">
            <DialogHeader>
              <DialogTitle>{editingLesson ? "Edit Lesson" : "Create Lesson"}</DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <div>
                <Label>Title *</Label>
                <Input value={lessonTitle} onChange={(e) => setLessonTitle(e.target.value)} />
              </div>
              <div>
                <Label>Date *</Label>
                <Input type="date" value={lessonDate} onChange={(e) => setLessonDate(e.target.value)} />
              </div>
              <div>
                <Label>Description</Label>
                <Textarea value={lessonDescription} onChange={(e) => setLessonDescription(e.target.value)} />
              </div>
              <div>
                <Label>Content</Label>
                <Textarea value={lessonContent} onChange={(e) => setLessonContent(e.target.value)} rows={6} />
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setLessonDialogOpen(false)}>Cancel</Button>
              <Button onClick={editingLesson ? handleUpdateLesson : handleCreateLesson}>
                {editingLesson ? "Update" : "Create"}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Resource Dialog */}
        <Dialog open={resourceDialogOpen} onOpenChange={setResourceDialogOpen}>
          <DialogContent className="max-w-2xl">
            <DialogHeader>
              <DialogTitle>{editingResource ? "Edit Resource" : "Create Resource"}</DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <div>
                <Label>Title *</Label>
                <Input value={resourceTitle} onChange={(e) => setResourceTitle(e.target.value)} />
              </div>
              <div>
                <Label>Type</Label>
                <Select value={resourceType} onValueChange={setResourceType}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="PDF">PDF</SelectItem>
                    <SelectItem value="Video">Video</SelectItem>
                    <SelectItem value="Link">Link</SelectItem>
                    <SelectItem value="Document">Document</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label>Lesson *</Label>
                <Select value={selectedLessonId} onValueChange={setSelectedLessonId} required>
                  <SelectTrigger>
                    <SelectValue placeholder="Select a lesson" />
                  </SelectTrigger>
                  <SelectContent>
                    {lessons.map((lesson) => (
                      <SelectItem key={lesson.id} value={lesson.id}>
                        {lesson.title} - {new Date(lesson.lessonDate).toLocaleDateString()}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label>URL</Label>
                <Input value={resourceUrl} onChange={(e) => setResourceUrl(e.target.value)} placeholder="https://..." />
              </div>
              <div>
                <Label>Description</Label>
                <Textarea value={resourceDescription} onChange={(e) => setResourceDescription(e.target.value)} />
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setResourceDialogOpen(false)}>Cancel</Button>
              <Button onClick={editingResource ? handleUpdateResource : handleCreateResource}>
                {editingResource ? "Update" : "Create"}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Assignment Dialog */}
        <Dialog open={assignmentDialogOpen} onOpenChange={setAssignmentDialogOpen}>
          <DialogContent className="max-w-2xl">
            <DialogHeader>
              <DialogTitle>{editingAssignment ? "Edit Assignment" : "Create Assignment"}</DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <div>
                <Label>Title *</Label>
                <Input value={assignmentTitle} onChange={(e) => setAssignmentTitle(e.target.value)} />
              </div>
              <div>
                <Label>Type</Label>
                <Select value={assignmentType} onValueChange={(v) => setAssignmentType(v as "HOMEWORK" | "TEST" | "EXAM")}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="HOMEWORK">Homework</SelectItem>
                    <SelectItem value="TEST">Test</SelectItem>
                    <SelectItem value="EXAM">Exam</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label>Max Marks</Label>
                  <Input type="number" value={maxMarks} onChange={(e) => setMaxMarks(e.target.value)} />
                </div>
                <div>
                  <Label>Due Date</Label>
                  <Input type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} />
                </div>
              </div>
              <div>
                <Label>Lesson *</Label>
                <Select value={selectedLessonId} onValueChange={setSelectedLessonId} required>
                  <SelectTrigger>
                    <SelectValue placeholder="Select a lesson" />
                  </SelectTrigger>
                  <SelectContent>
                    {lessons.map((lesson) => (
                      <SelectItem key={lesson.id} value={lesson.id}>
                        {lesson.title} - {new Date(lesson.lessonDate).toLocaleDateString()}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label>Description</Label>
                <Textarea value={assignmentDescription} onChange={(e) => setAssignmentDescription(e.target.value)} />
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setAssignmentDialogOpen(false)}>Cancel</Button>
              <Button onClick={editingAssignment ? handleUpdateAssignment : handleCreateAssignment}>
                {editingAssignment ? "Update" : "Create"}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Attendance Dialog */}
        <Dialog open={attendanceDialogOpen} onOpenChange={setAttendanceDialogOpen}>
          <DialogContent className="max-w-3xl max-h-[80vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>Mark Attendance</DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <div>
                <Label>Date *</Label>
                <Input type="date" value={attendanceDate} onChange={(e) => setAttendanceDate(e.target.value)} />
              </div>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Student</TableHead>
                    <TableHead>Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {students.map((student) => (
                    <TableRow key={student.id}>
                      <TableCell>{student.firstName} {student.lastName}</TableCell>
                      <TableCell>
                        <Select
                          value={studentAttendance[student.id] || "Present"}
                          onValueChange={(v) => setStudentAttendance({ ...studentAttendance, [student.id]: v as "Present" | "Absent" | "Late" | "Excused" })}
                        >
                          <SelectTrigger>
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="Present">Present</SelectItem>
                            <SelectItem value="Absent">Absent</SelectItem>
                            <SelectItem value="Late">Late</SelectItem>
                            <SelectItem value="Excused">Excused</SelectItem>
                          </SelectContent>
                        </Select>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setAttendanceDialogOpen(false)}>Cancel</Button>
              <Button onClick={handleMarkAttendance}>Mark Attendance</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Grade Assignment Dialog */}
        <Dialog open={gradeDialogOpen} onOpenChange={setGradeDialogOpen}>
          <DialogContent className="max-w-4xl max-h-[80vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>Grade Assignment: {selectedAssignment?.title}</DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Student</TableHead>
                    <TableHead>Marks Obtained</TableHead>
                    <TableHead>Grade</TableHead>
                    <TableHead>Remarks</TableHead>
                    <TableHead>Action</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {students.map((student) => {
                    const grade = assignmentGrades[student.id] || {};
                    return (
                      <TableRow key={student.id}>
                        <TableCell>{student.firstName} {student.lastName}</TableCell>
                        <TableCell>
                          <Input
                            type="number"
                            value={grade.marksObtained || ""}
                            onChange={(e) => setAssignmentGrades({
                              ...assignmentGrades,
                              [student.id]: { ...grade, marksObtained: e.target.value ? parseFloat(e.target.value) : undefined }
                            })}
                            placeholder={selectedAssignment?.maxMarks?.toString()}
                          />
                        </TableCell>
                        <TableCell>
                          <Input
                            value={grade.grade || ""}
                            onChange={(e) => setAssignmentGrades({
                              ...assignmentGrades,
                              [student.id]: { ...grade, grade: e.target.value }
                            })}
                            placeholder="A, B, C..."
                          />
                        </TableCell>
                        <TableCell>
                          <Input
                            value={grade.remarks || ""}
                            onChange={(e) => setAssignmentGrades({
                              ...assignmentGrades,
                              [student.id]: { ...grade, remarks: e.target.value }
                            })}
                            placeholder="Remarks..."
                          />
                        </TableCell>
                        <TableCell>
                          <Button size="sm" onClick={() => handleGradeAssignment(student.id)}>
                            Save
                          </Button>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setGradeDialogOpen(false)}>Close</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Announcement Dialog */}
        <Dialog open={announcementDialogOpen} onOpenChange={setAnnouncementDialogOpen}>
          <DialogContent className="max-w-2xl">
            <DialogHeader>
              <DialogTitle>{editingAnnouncement ? "Edit Announcement" : "Create Announcement"}</DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <div>
                <Label>Title *</Label>
                <Input value={announcementTitle} onChange={(e) => setAnnouncementTitle(e.target.value)} />
              </div>
              <div>
                <Label>Content *</Label>
                <Textarea 
                  value={announcementContent} 
                  onChange={(e) => setAnnouncementContent(e.target.value)} 
                  rows={8}
                  placeholder="Enter announcement content..."
                />
              </div>
              <div className="flex items-center space-x-2">
                <Checkbox
                  id="isPinned"
                  checked={announcementIsPinned}
                  onCheckedChange={(checked) => setAnnouncementIsPinned(checked === true)}
                />
                <Label htmlFor="isPinned" className="cursor-pointer flex items-center gap-2 font-normal">
                  <Pin className="w-4 h-4" />
                  Pin this announcement (will appear at the top)
                </Label>
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setAnnouncementDialogOpen(false)}>Cancel</Button>
              <Button onClick={editingAnnouncement ? handleUpdateAnnouncement : handleCreateAnnouncement}>
                {editingAnnouncement ? "Update" : "Create"}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </div>
  );
}

