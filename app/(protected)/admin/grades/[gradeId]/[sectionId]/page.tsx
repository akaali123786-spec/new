"use client";

import React, { useState, useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import { motion } from "framer-motion";
import {
  Users,
  UserPlus,
  BookOpen,
  UserCheck,
  Plus,
  Trash2,
  Loader2,
  School,
  UserCircle,
  BookMarked,
  ArrowLeft,
  Search,
  Check,
  Edit,
  Calendar,
  X,
  Save,
  ArrowRight,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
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
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetFooter,
} from "@/components/ui/sheet";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Label } from "@/components/ui/label";
import { toastSuccess, toastError } from "@/lib/toast-helpers";
import { getSectionDetails } from "@/features/admin/grades/queries/get-section-details";
import { getAllSubjects } from "@/features/admin/grades/queries/get-all-subjects";
import { getAllTeachers } from "@/features/admin/grades/queries/get-all-teachers";
import { getAllStudents } from "@/features/admin/students/queries/get-all-students";
import { assignClassTeacher } from "@/features/admin/grades/mutations/assign-class-teacher";
import { addSubjectToSection } from "@/features/admin/grades/mutations/add-subject-to-grade";
import { removeSubjectFromSection } from "@/features/admin/grades/mutations/remove-subject-from-grade";
import { assignTeacherToSubject } from "@/features/admin/grades/mutations/assign-teacher-to-subject";
import { enrollStudent } from "@/features/admin/grades/mutations/enroll-student";
import { createSubject } from "@/features/admin/grades/mutations/create-subject";
import { saveTimetable } from "@/features/admin/grades/mutations/save-timetable";
import { getTimetable } from "@/features/admin/grades/queries/get-timetable";
import { transferStudent } from "@/features/admin/grades/mutations/transfer-student";
import { getAllGradesWithSectionsForYear } from "@/features/admin/promotions/queries/get-all-grades-with-sections-for-year";
import { getActiveAcademicYear } from "@/features/admin/academic-year/queries/get-active-academic-year";

type SectionData = Awaited<ReturnType<typeof getSectionDetails>>;

export default function SectionDetailPage() {
  const router = useRouter();
  const params = useParams();
  const gradeId = params.gradeId as string;
  const sectionId = params.sectionId as string;

  const [section, setSection] = useState<SectionData | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  // Dialog/Sheet states
  const [enrollSheetOpen, setEnrollSheetOpen] = useState(false);
  const [classTeacherSheetOpen, setClassTeacherSheetOpen] = useState(false);
  const [addSubjectSheetOpen, setAddSubjectSheetOpen] = useState(false);
  const [studentsSheetOpen, setStudentsSheetOpen] = useState(false);
  const [editSubjectTeacherSheetOpen, setEditSubjectTeacherSheetOpen] = useState(false);
  const [timetableSheetOpen, setTimetableSheetOpen] = useState(false);

  // Data for dialogs
  const [allStudents, setAllStudents] = useState<Awaited<ReturnType<typeof getAllStudents>>>([]);
  const [allSubjects, setAllSubjects] = useState<Awaited<ReturnType<typeof getAllSubjects>>>([]);
  const [allTeachers, setAllTeachers] = useState<Awaited<ReturnType<typeof getAllTeachers>>>([]);
  const [availableStudents, setAvailableStudents] = useState<typeof allStudents>([]);

  // Form states
  const [selectedStudentId, setSelectedStudentId] = useState<string>("");
  const [selectedTeacherId, setSelectedTeacherId] = useState<string>("none");
  const [selectedSubjectId, setSelectedSubjectId] = useState<string>("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  
  // Subject teacher edit state
  const [editingSubjectId, setEditingSubjectId] = useState<string | null>(null);
  const [editingSubjectTeacherId, setEditingSubjectTeacherId] = useState<string>("none");
  
  // Timetable state
  const [timetableData, setTimetableData] = useState<Record<string, { subjectId: string; teacherId: string | null }>>({});
  const [editingCell, setEditingCell] = useState<{ day: number; period: number } | null>(null);
  const [cellSubjectId, setCellSubjectId] = useState<string>("");
  const [cellSubjectSearchQuery, setCellSubjectSearchQuery] = useState<string>("");
  const [periods, setPeriods] = useState<Array<{ number: number; startTime: string; endTime: string; type?: 'period' | 'break' | 'lunch' }>>([
    { number: 1, startTime: "08:00", endTime: "08:45", type: "period" },
    { number: 2, startTime: "08:45", endTime: "09:30", type: "period" },
    { number: 3, startTime: "09:30", endTime: "10:15", type: "period" },
    { number: 4, startTime: "10:15", endTime: "11:00", type: "period" },
    { number: 5, startTime: "11:00", endTime: "11:15", type: "break" },
    { number: 6, startTime: "11:15", endTime: "12:00", type: "period" },
    { number: 7, startTime: "12:00", endTime: "12:45", type: "period" },
    { number: 8, startTime: "12:45", endTime: "13:30", type: "lunch" },
    { number: 9, startTime: "13:30", endTime: "14:15", type: "period" },
  ]);
  const [editingPeriod, setEditingPeriod] = useState<number | null>(null);
  const [periodStartTime, setPeriodStartTime] = useState<string>("");
  const [periodEndTime, setPeriodEndTime] = useState<string>("");
  const [includeSaturday, setIncludeSaturday] = useState(false);
  const [timetableLoading, setTimetableLoading] = useState(false);
  
  // Readonly timetable data for display
  const [readonlyTimetable, setReadonlyTimetable] = useState<{
    periods: Array<{ number: number; startTime: string; endTime: string; type?: 'period' | 'break' | 'lunch' }>;
    includeSaturday: boolean;
    entries: Array<{
      dayOfWeek: number;
      period: number;
      subjectName: string;
      subjectCode: string | null;
      teacherName: string | null;
      startTime?: string;
      endTime?: string;
    }>;
  } | null>(null);
  
  // Search states
  const [studentSearchQuery, setStudentSearchQuery] = useState<string>("");
  const [teacherSearchQuery, setTeacherSearchQuery] = useState<string>("");
  const [subjectSearchQuery, setSubjectSearchQuery] = useState<string>("");
  const [editSubjectTeacherSearchQuery, setEditSubjectTeacherSearchQuery] = useState<string>("");
  
  // Transfer states
  const [transferringStudent, setTransferringStudent] = useState<{ enrollmentId: string; studentName: string } | null>(null);
  const [targetGradeId, setTargetGradeId] = useState<string>("");
  const [targetSectionId, setTargetSectionId] = useState<string>("");
  const [availableGrades, setAvailableGrades] = useState<any[]>([]);
  const [availableSections, setAvailableSections] = useState<any[]>([]);
  const [loadingTransfer, setLoadingTransfer] = useState(false);
  
  // Create subject form states
  const [createNewSubject, setCreateNewSubject] = useState(false);
  const [newSubjectName, setNewSubjectName] = useState<string>("");
  const [newSubjectCode, setNewSubjectCode] = useState<string>("");

  useEffect(() => {
    fetchData();
    fetchTimetable();
  }, [sectionId]);

  const fetchData = async () => {
    try {
      setIsLoading(true);
      const [sectionData, studentsData, subjectsData, teachersData] = await Promise.all([
        getSectionDetails(sectionId),
        getAllStudents(),
        getAllSubjects(),
        getAllTeachers(),
      ]);
      
      setSection(sectionData);
      setAllStudents(studentsData);
      setAllSubjects(subjectsData);
      setAllTeachers(teachersData);
    } catch (error) {
      console.error("Error fetching data:", error);
      toastError("Failed to load section data");
    } finally {
      setIsLoading(false);
    }
  };

  // Fetch timetable data
  const fetchTimetable = async () => {
    try {
      setTimetableLoading(true);
      const timetable = await getTimetable(sectionId);
      
      // Reconstruct full periods list including break and lunch
      // Break/lunch periods are not stored in DB, so we detect gaps in timings
      const allPeriods: Array<{ number: number; startTime: string; endTime: string; type?: 'period' | 'break' | 'lunch' }> = [];
      
      if (timetable.periods.length > 0) {
        // Sort periods by start time to detect gaps
        const sortedPeriods = [...timetable.periods].sort((a, b) => {
          const timeA = a.startTime.split(':').map(Number);
          const timeB = b.startTime.split(':').map(Number);
          const minutesA = timeA[0] * 60 + timeA[1];
          const minutesB = timeB[0] * 60 + timeB[1];
          return minutesA - minutesB;
        });
        
        let periodCounter = 1;
        
        for (let i = 0; i < sortedPeriods.length; i++) {
          const currentPeriod = sortedPeriods[i];
          const nextPeriod = sortedPeriods[i + 1];
          
          // Add current period
          allPeriods.push({
            number: periodCounter++,
            startTime: currentPeriod.startTime,
            endTime: currentPeriod.endTime,
            type: 'period',
          });
          
          // Check for gap between current and next period
          if (nextPeriod) {
            const [currentEndH, currentEndM] = currentPeriod.endTime.split(':').map(Number);
            const [nextStartH, nextStartM] = nextPeriod.startTime.split(':').map(Number);
            const currentEndMinutes = currentEndH * 60 + currentEndM;
            const nextStartMinutes = nextStartH * 60 + nextStartM;
            const gapMinutes = nextStartMinutes - currentEndMinutes;
            
            // If gap is 10-20 minutes, it's likely a break
            if (gapMinutes >= 10 && gapMinutes <= 20) {
              allPeriods.push({
                number: periodCounter++,
                startTime: currentPeriod.endTime,
                endTime: nextPeriod.startTime,
                type: 'break',
              });
            }
            // If gap is 30-60 minutes, it's likely lunch
            else if (gapMinutes >= 30 && gapMinutes <= 60) {
              allPeriods.push({
                number: periodCounter++,
                startTime: currentPeriod.endTime,
                endTime: nextPeriod.startTime,
                type: 'lunch',
              });
            }
          }
        }
        
        // Create mapping from old period numbers to new period numbers
        const periodMapping = new Map<number, number>();
        let newPeriodNum = 1;
        for (const dbPeriod of timetable.periods.sort((a, b) => a.number - b.number)) {
          const foundPeriod = allPeriods.find(p => 
            p.type === 'period' && 
            p.startTime === dbPeriod.startTime && 
            p.endTime === dbPeriod.endTime
          );
          if (foundPeriod) {
            periodMapping.set(dbPeriod.number, foundPeriod.number);
          }
        }
        
        // Create entries with time-based matching instead of period number
        const entriesWithTime = timetable.entries.map(e => {
          // Find the matching period in allPeriods by time
          const matchingPeriod = allPeriods.find(p => 
            p.type === 'period' && 
            p.startTime === e.startTime && 
            p.endTime === e.endTime
          );
          return {
            dayOfWeek: e.dayOfWeek,
            period: matchingPeriod?.number || e.period,
            subjectName: e.subjectName,
            subjectCode: e.subjectCode,
            teacherName: e.teacherName,
            startTime: e.startTime,
            endTime: e.endTime,
          };
        });
        
        setReadonlyTimetable({
          periods: allPeriods,
          includeSaturday: timetable.includeSaturday,
          entries: entriesWithTime,
        });
      } else {
        // No periods found, use default with break/lunch
        const defaultPeriods = [
          { number: 1, startTime: "08:00", endTime: "08:45", type: "period" as const },
          { number: 2, startTime: "08:45", endTime: "09:30", type: "period" as const },
          { number: 3, startTime: "09:30", endTime: "10:15", type: "period" as const },
          { number: 4, startTime: "10:15", endTime: "11:00", type: "period" as const },
          { number: 5, startTime: "11:00", endTime: "11:15", type: "break" as const },
          { number: 6, startTime: "11:15", endTime: "12:00", type: "period" as const },
          { number: 7, startTime: "12:00", endTime: "12:45", type: "period" as const },
          { number: 8, startTime: "12:45", endTime: "13:30", type: "lunch" as const },
          { number: 9, startTime: "13:30", endTime: "14:15", type: "period" as const },
        ];
        
        setReadonlyTimetable({
          periods: defaultPeriods,
          includeSaturday: timetable.includeSaturday,
          entries: [],
        });
      }
    } catch (error) {
      console.error("Error fetching timetable:", error);
    } finally {
      setTimetableLoading(false);
    }
  };

  // Load timetable when sheet opens
  const handleOpenTimetableSheet = async () => {
    try {
      setTimetableLoading(true);
      const timetable = await getTimetable(sectionId);
      setTimetableData(timetable.timetableData);
      
      // Merge fetched periods with break/lunch periods if they exist in the current state
      // This preserves break/lunch periods that were added but not saved to DB
      const fetchedPeriodNumbers = new Set(timetable.periods.map(p => p.number));
      const currentPeriodsWithBreaks = periods.filter(p => 
        fetchedPeriodNumbers.has(p.number) || p.type === 'break' || p.type === 'lunch'
      );
      
      // Merge: use fetched periods for actual periods, keep break/lunch from current state
      const mergedPeriods = [...timetable.periods];
      periods.forEach(p => {
        if ((p.type === 'break' || p.type === 'lunch') && !fetchedPeriodNumbers.has(p.number)) {
          // Insert break/lunch in the right position
          const insertIndex = mergedPeriods.findIndex(period => period.number > p.number);
          if (insertIndex === -1) {
            mergedPeriods.push(p);
          } else {
            mergedPeriods.splice(insertIndex, 0, p);
          }
        }
      });
      
      // If no periods exist, use default with break/lunch
      if (mergedPeriods.length === 0) {
        setPeriods([
          { number: 1, startTime: "08:00", endTime: "08:45", type: "period" },
          { number: 2, startTime: "08:45", endTime: "09:30", type: "period" },
          { number: 3, startTime: "09:30", endTime: "10:15", type: "period" },
          { number: 4, startTime: "10:15", endTime: "11:00", type: "period" },
          { number: 5, startTime: "11:00", endTime: "11:15", type: "break" },
          { number: 6, startTime: "11:15", endTime: "12:00", type: "period" },
          { number: 7, startTime: "12:00", endTime: "12:45", type: "period" },
          { number: 8, startTime: "12:45", endTime: "13:30", type: "lunch" },
          { number: 9, startTime: "13:30", endTime: "14:15", type: "period" },
        ]);
      } else {
        setPeriods(mergedPeriods);
      }
      
      setIncludeSaturday(timetable.includeSaturday);
      setTimetableSheetOpen(true);
    } catch (error) {
      console.error("Error loading timetable:", error);
      toastError("Failed to load timetable");
    } finally {
      setTimetableLoading(false);
    }
  };

  // Handle enroll student
  const handleOpenEnrollSheet = () => {
    if (!section) return;
    // Filter out students already enrolled in this section
    const enrolledStudentIds = new Set(section.students.map((s) => s.id));
    setAvailableStudents(
      allStudents.filter((s) => !enrolledStudentIds.has(s.id))
    );
    setStudentSearchQuery("");
    setSelectedStudentId("");
    setEnrollSheetOpen(true);
  };
  
  // Filter students based on search query
  const filteredAvailableStudents = React.useMemo(() => {
    if (!studentSearchQuery.trim()) return availableStudents;
    const query = studentSearchQuery.toLowerCase();
    return availableStudents.filter((student) => {
      const fullName = `${student.firstName} ${student.lastName}`.toLowerCase();
      const email = (student.email || "").toLowerCase();
      const rollNumber = (student.rollNumber || "").toLowerCase();
      const grade = (student.grade || "").toLowerCase();
      const section = (student.section || "").toLowerCase();
      return (
        fullName.includes(query) ||
        email.includes(query) ||
        rollNumber.includes(query) ||
        grade.includes(query) ||
        section.includes(query)
      );
    });
  }, [availableStudents, studentSearchQuery]);

  const handleEnrollStudent = async () => {
    if (!section || !selectedStudentId) return;

    try {
      setIsSubmitting(true);
      await enrollStudent(selectedStudentId, sectionId);
      toastSuccess("Student enrolled successfully");
      setEnrollSheetOpen(false);
      setSelectedStudentId("");
      setStudentSearchQuery("");
      await fetchData();
    } catch (error: any) {
      console.error("Error enrolling student:", error);
      toastError(error.message || "Failed to enroll student");
    } finally {
      setIsSubmitting(false);
    }
  };

  // Handle assign class teacher
  const handleOpenClassTeacherSheet = () => {
    if (!section) return;
    setSelectedTeacherId(section.classTeacher?.id || "none");
    setTeacherSearchQuery("");
    setClassTeacherSheetOpen(true);
  };
  
  // Filter teachers based on search query
  const filteredTeachers = React.useMemo(() => {
    if (!teacherSearchQuery.trim()) return allTeachers;
    const query = teacherSearchQuery.toLowerCase();
    return allTeachers.filter((teacher) => {
      const name = (teacher.name || "").toLowerCase();
      const email = (teacher.email || "").toLowerCase();
      const phone = (teacher.phone || "").toLowerCase();
      return name.includes(query) || email.includes(query) || phone.includes(query);
    });
  }, [allTeachers, teacherSearchQuery]);
  
  // Filter subjects based on search query
  const filteredSubjects = React.useMemo(() => {
    if (!subjectSearchQuery.trim()) {
      return allSubjects.filter((s) => !section?.subjects.some((sub) => sub.id === s.id));
    }
    const query = subjectSearchQuery.toLowerCase();
    return allSubjects
      .filter((s) => !section?.subjects.some((sub) => sub.id === s.id))
      .filter((subject) => {
        const name = (subject.name || "").toLowerCase();
        const code = (subject.code || "").toLowerCase();
        return name.includes(query) || code.includes(query);
      });
  }, [allSubjects, subjectSearchQuery, section]);
  
  // Handle open edit subject teacher sheet
  const handleOpenEditSubjectTeacherSheet = (subjectId: string) => {
    const subject = section?.subjects.find(s => s.id === subjectId);
    setEditingSubjectId(subjectId);
    setEditingSubjectTeacherId(subject?.teacher?.teacherId || "none");
    setEditSubjectTeacherSearchQuery("");
    setEditSubjectTeacherSheetOpen(true);
  };
  
  // Handle assign teacher to subject from edit sheet
  const handleAssignTeacherToSubjectFromSheet = async () => {
    if (!editingSubjectId) return;
    
    try {
      setIsSubmitting(true);
      await assignTeacherToSubject(
        sectionId,
        editingSubjectId,
        editingSubjectTeacherId === "none" ? null : editingSubjectTeacherId
      );
      toastSuccess("Teacher assigned successfully");
      setEditSubjectTeacherSheetOpen(false);
      setEditingSubjectId(null);
      setEditingSubjectTeacherId("none");
      setEditSubjectTeacherSearchQuery("");
      await fetchData();
    } catch (error: any) {
      console.error("Error assigning teacher:", error);
      toastError(error.message || "Failed to assign teacher");
    } finally {
      setIsSubmitting(false);
    }
  };
  
  // Filter teachers for edit subject teacher sheet
  const filteredEditSubjectTeachers = React.useMemo(() => {
    if (!editSubjectTeacherSearchQuery.trim()) return allTeachers;
    const query = editSubjectTeacherSearchQuery.toLowerCase();
    return allTeachers.filter((teacher) => {
      const name = (teacher.name || "").toLowerCase();
      const email = (teacher.email || "").toLowerCase();
      const phone = (teacher.phone || "").toLowerCase();
      return name.includes(query) || email.includes(query) || phone.includes(query);
    });
  }, [allTeachers, editSubjectTeacherSearchQuery]);

  const handleAssignClassTeacher = async () => {
    if (!section) return;

    try {
      setIsSubmitting(true);
      await assignClassTeacher(sectionId, selectedTeacherId === "none" ? null : selectedTeacherId);
      toastSuccess("Class teacher assigned successfully");
      setClassTeacherSheetOpen(false);
      setSelectedTeacherId("none");
      setTeacherSearchQuery("");
      await fetchData();
    } catch (error: any) {
      console.error("Error assigning class teacher:", error);
      toastError(error.message || "Failed to assign class teacher");
    } finally {
      setIsSubmitting(false);
    }
  };

  // Handle add subject
  const handleOpenAddSubjectSheet = () => {
    if (!section) return;
    setCreateNewSubject(false);
    setNewSubjectName("");
    setNewSubjectCode("");
    setSelectedSubjectId("");
    setSubjectSearchQuery("");
    setAddSubjectSheetOpen(true);
  };

  const handleAddSubject = async () => {
    if (!section) return;

    try {
      setIsSubmitting(true);
      
      let subjectId = selectedSubjectId;
      
      // If creating new subject, create it first
      if (createNewSubject) {
        if (!newSubjectName.trim()) {
          toastError("Subject name is required");
          return;
        }
        const newSubject = await createSubject(newSubjectName, newSubjectCode || undefined);
        subjectId = newSubject.id;
      }
      
      if (!subjectId) {
        toastError("Please select or create a subject");
        return;
      }

      await addSubjectToSection(sectionId, subjectId);
      toastSuccess("Subject added successfully");
      setAddSubjectSheetOpen(false);
      setSelectedSubjectId("");
      setNewSubjectName("");
      setNewSubjectCode("");
      setCreateNewSubject(false);
      setSubjectSearchQuery("");
      await fetchData();
    } catch (error: any) {
      console.error("Error adding subject:", error);
      toastError(error.message || "Failed to add subject");
    } finally {
      setIsSubmitting(false);
    }
  };

  // Handle remove subject
  const handleRemoveSubject = async (subjectId: string, subjectName: string) => {
    if (!section) return;
    if (!confirm(`Are you sure you want to remove ${subjectName} from this section?`)) return;

    try {
      await removeSubjectFromSection(sectionId, subjectId);
      toastSuccess("Subject removed successfully");
      await fetchData();
    } catch (error: any) {
      console.error("Error removing subject:", error);
      toastError(error.message || "Failed to remove subject");
    }
  };

  // Handle assign teacher to subject
  const handleAssignTeacherToSubject = async (
    subjectId: string,
    teacherId: string | null
  ) => {
    if (!section) return;

    try {
      await assignTeacherToSubject(sectionId, subjectId, teacherId);
      toastSuccess("Teacher assigned successfully");
      await fetchData();
    } catch (error: any) {
      console.error("Error assigning teacher:", error);
      toastError(error.message || "Failed to assign teacher");
    }
  };

  // Handle view students
  const handleViewStudents = () => {
    setStudentsSheetOpen(true);
  };

  // Handle transfer student
  const handleTransferStudent = async () => {
    if (!transferringStudent || !targetSectionId) {
      toastError("Please select a target section");
      return;
    }

    try {
      setLoadingTransfer(true);
      const result = await transferStudent(transferringStudent.enrollmentId, targetSectionId);
      toastSuccess(`${result.displayName} transferred from ${result.fromGrade} - ${result.fromSection} to ${result.toGrade} - ${result.toSection}`);
      setTransferringStudent(null);
      setTargetGradeId("");
      setTargetSectionId("");
      setAvailableSections([]);
      await fetchData();
    } catch (error: any) {
      toastError(error.message || "Failed to transfer student");
    } finally {
      setLoadingTransfer(false);
    }
  };

  const handleTargetGradeChange = async (gradeId: string) => {
    setTargetGradeId(gradeId);
    setTargetSectionId("");
    
    try {
      const activeYear = await getActiveAcademicYear();
      const grades = await getAllGradesWithSectionsForYear(activeYear.id);
      const selectedGrade = grades.find(g => g.id === gradeId);
      setAvailableSections(selectedGrade?.sections || []);
    } catch (error) {
      console.error("Error loading sections:", error);
      toastError("Failed to load sections");
    }
  };

  const handleOpenTransferDialog = async (enrollmentId: string, studentName: string) => {
    try {
      setTransferringStudent({ enrollmentId, studentName });
      const activeYear = await getActiveAcademicYear();
      const grades = await getAllGradesWithSectionsForYear(activeYear.id);
      setAvailableGrades(grades);
    } catch (error) {
      console.error("Error loading grades:", error);
      toastError("Failed to load grades");
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-muted/5 dark:bg-background flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (!section) {
    return (
      <div className="min-h-screen bg-muted/5 dark:bg-background flex items-center justify-center">
        <p className="text-muted-foreground">Section not found.</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-muted/5 dark:bg-background font-sans">
      <div className="p-6 md:p-8 max-w-[1600px] mx-auto space-y-8">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex items-center gap-4"
        >
          <Button variant="ghost" size="icon" onClick={() => router.back()}>
            <ArrowLeft className="h-8 w-8" />
          </Button>
          <div>
            <h1 className="text-xl font-bold tracking-tight">
              {section.gradeName} - Section {section.section}
            </h1>
            <p className="text-sm text-muted-foreground mt-1">
              Manage class teacher, subjects, and students for this section
            </p>
          </div>
        </motion.div>

        {/* Class Teacher */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="rounded-sm border p-6 bg-card"
        >
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold">Class Teacher</h2>
            <Button
              variant="outline"
              size="sm"
              onClick={handleOpenClassTeacherSheet}
            >
              <UserCheck className="h-4 w-4 mr-2" />
              {section.classTeacher ? "Change Teacher" : "Assign Teacher"}
            </Button>
          </div>
          {section.classTeacher ? (
            <div className="flex items-center gap-3">
              <Avatar className="h-12 w-12">
                <AvatarFallback>
                  {section.classTeacher.name.substring(0, 2).toUpperCase()}
                </AvatarFallback>
              </Avatar>
              <div>
                <p className="font-medium">{section.classTeacher.name}</p>
                <p className="text-sm text-muted-foreground">{section.classTeacher.email}</p>
                <p className="text-sm text-muted-foreground">{section.classTeacher.phone}</p>
              </div>
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">No class teacher assigned</p>
          )}
        </motion.div>

        {/* Subjects */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="space-y-4"
        >
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold">Subjects ({section.subjects.length})</h2>
            <Button
              variant="outline"
              size="sm"
              onClick={handleOpenAddSubjectSheet}
            >
              <Plus className="h-4 w-4 mr-2" />
              Add Subject
            </Button>
          </div>
          {section.subjects.length === 0 ? (
            <div className="text-center py-12 text-muted-foreground rounded-sm border bg-card">
              <BookMarked className="h-12 w-12 mx-auto mb-4 opacity-50" />
              <p>No subjects added to this section</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {section.subjects.map((subject) => (
                <div
                  key={subject.id}
                  className="rounded-sm border p-4 bg-card"
                >
                  <div className="flex items-start justify-between mb-3">
                    <div className="flex-1 min-w-0">
                      <h4 className="font-semibold text-sm truncate">
                        {subject.name}
                      </h4>
                      {subject.code && (
                        <p className="text-xs text-muted-foreground mt-1">
                          Code: {subject.code}
                        </p>
                      )}
                    </div>
                    <div className="flex items-center gap-1">
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8"
                        onClick={() => handleOpenEditSubjectTeacherSheet(subject.id)}
                        title="Edit teacher"
                      >
                        <Edit className="h-4 w-4" />
                      </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8 text-destructive hover:text-destructive"
                      onClick={() =>
                        handleRemoveSubject(subject.id, subject.name)
                      }
                        title="Delete subject"
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                    </div>
                  </div>
                  <div className="space-y-2">
                    {subject.teacher ? (
                      <div className="flex items-center gap-2 p-2 rounded bg-emerald-50 dark:bg-emerald-900/20 border border-emerald-200 dark:border-emerald-800">
                        <UserCircle className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                        <span className="text-sm text-emerald-700 dark:text-emerald-300 truncate">
                          {subject.teacher.teacherName}
                        </span>
                      </div>
                    ) : (
                      <div className="flex items-center gap-2 p-2 rounded bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800">
                        <span className="text-sm text-amber-700 dark:text-amber-300">
                          No teacher assigned
                        </span>
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </motion.div>

        {/* Timetable/Schedule */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.25 }}
          className="rounded-sm border p-6 bg-card"
        >
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold">Class Timetable</h2>
            <Button
              variant="outline"
              size="sm"
              onClick={handleOpenTimetableSheet}
              disabled={timetableLoading}
            >
              <Calendar className="h-4 w-4 mr-2" />
              Edit Timetable
            </Button>
          </div>
          {timetableLoading ? (
            <div className="flex items-center justify-center py-8">
              <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
            </div>
          ) : readonlyTimetable && readonlyTimetable.periods.length > 0 ? (
            <div className="border rounded-lg overflow-hidden bg-background mt-4">
              <div className="overflow-x-auto">
                <table className="w-full border-collapse table-auto">
                  <thead>
                    <tr className="bg-muted/50">
                      <th className="border p-1.5 sm:p-2 text-left font-semibold w-[80px] sm:w-[100px]">
                        <div className="text-xs sm:text-sm">Day / Period</div>
                      </th>
                      {readonlyTimetable.periods.map((period) => {
                        const isBreak = period.type === 'break';
                        const isLunch = period.type === 'lunch';
                        return (
                          <th 
                            key={period.number} 
                            className={`border p-1 sm:p-1.5 text-center font-semibold min-w-0 ${
                              isBreak ? 'bg-blue-50 dark:bg-blue-950/20' : 
                              isLunch ? 'bg-orange-50 dark:bg-orange-950/20' : ''
                            }`}
                          >
                            <div className="text-xs sm:text-sm">
                              {isBreak ? 'Break' : isLunch ? 'Lunch' : `P${period.number}`}
                            </div>
                            <div className="text-[10px] font-normal text-muted-foreground mt-0.5">
                              {period.startTime} - {period.endTime}
                            </div>
                          </th>
                        );
                      })}
                    </tr>
                  </thead>
                  <tbody>
                    {[
                      { day: 1, label: "Monday", abbr: "MON" },
                      { day: 2, label: "Tuesday", abbr: "TUE" },
                      { day: 3, label: "Wednesday", abbr: "WED" },
                      { day: 4, label: "Thursday", abbr: "THU" },
                      { day: 5, label: "Friday", abbr: "FRI" },
                      ...(readonlyTimetable.includeSaturday ? [{ day: 6, label: "Saturday", abbr: "SAT" }] : []),
                    ].map((dayInfo) => (
                      <tr key={dayInfo.day} className="hover:bg-muted/30">
                        <td className="border p-1.5 sm:p-2 font-medium w-[80px] sm:w-[100px]">
                          <div className="font-semibold text-xs sm:text-sm">{dayInfo.label}</div>
                          <div className="text-[10px] text-muted-foreground">{dayInfo.abbr}</div>
                        </td>
                        {readonlyTimetable.periods.map((period) => {
                          const isBreak = period.type === 'break';
                          const isLunch = period.type === 'lunch';
                          const entry = !isBreak && !isLunch ? readonlyTimetable.entries.find(
                            e => e.dayOfWeek === dayInfo.day && e.period === period.number
                          ) : null;
                          
                          return (
                            <td
                              key={period.number}
                              className={`border p-1 sm:p-1.5 text-center align-middle min-h-[60px] sm:min-h-[70px] min-w-0 ${
                                isBreak ? 'bg-blue-50 dark:bg-blue-950/20' : 
                                isLunch ? 'bg-orange-50 dark:bg-orange-950/20' : ''
                              }`}
                            >
                              {isBreak ? (
                                <div className="text-[9px] sm:text-[10px] font-medium text-blue-600 dark:text-blue-400">
                                  Break
                                </div>
                              ) : isLunch ? (
                                <div className="text-[9px] sm:text-[10px] font-medium text-orange-600 dark:text-orange-400">
                                  Lunch
                                </div>
                              ) : entry ? (
                                <div className="space-y-0.5 flex flex-col items-center justify-center">
                                  <div className="font-medium text-[10px] sm:text-xs leading-tight px-0.5">{entry.subjectName}</div>
                                  <div className="text-[9px] sm:text-[10px] text-muted-foreground truncate leading-tight w-full px-0.5">
                                    {entry.teacherName || "No teacher"}
                                  </div>
                                </div>
                              ) : (
                                <div className="text-[9px] sm:text-[10px] text-muted-foreground text-center py-1.5">
                                  -
                                </div>
                              )}
                            </td>
                          );
                        })}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          ) : (
            <p className="text-sm text-muted-foreground mt-4">
              No timetable set. Click "Edit Timetable" to create one.
            </p>
          )}
        </motion.div>

        {/* Students */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="rounded-sm border p-6"
        >
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold">Students ({section.totalStudents})</h2>
            <div className="flex gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={handleViewStudents}
              >
                <Users className="h-4 w-4 mr-2" />
                View Students
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={handleOpenEnrollSheet}
              >
                <UserPlus className="h-4 w-4 mr-2" />
                Enroll Students
              </Button>
            </div>
          </div>
          {section.totalStudents === 0 ? (
            <p className="text-sm text-muted-foreground">No students enrolled in this section</p>
          ) : (
            <div className="space-y-2">
              {section.students.slice(0, 5).map((student) => (
                <div
                  key={student.id}
                  className="flex items-center gap-2 p-2 rounded border bg-background text-sm"
                >
                  <Avatar className="h-7 w-7">
                    <AvatarFallback className="text-xs">
                      {student.firstName[0]}{student.lastName[0]}
                    </AvatarFallback>
                  </Avatar>
                  <div className="flex-1 min-w-0">
                    <p className="font-medium truncate">
                      {student.firstName} {student.lastName}
                    </p>
                    {student.rollNumber && (
                      <p className="text-xs text-muted-foreground">
                        Roll: {student.rollNumber}
                      </p>
                    )}
                  </div>
                </div>
              ))}
              {section.students.length > 5 && (
                <div className="text-center py-2 text-xs text-muted-foreground">
                  +{section.students.length - 5} more students
                </div>
              )}
            </div>
          )}
        </motion.div>

        
      </div>

      {/* Enroll Student Sheet */}
      <Sheet open={enrollSheetOpen} onOpenChange={setEnrollSheetOpen}>
        <SheetContent side="right" className="w-full sm:max-w-2xl overflow-y-auto">
          <SheetHeader className="px-6 pt-6">
            <SheetTitle>Enroll Student</SheetTitle>
            <SheetDescription>
              Enroll a student in {section?.gradeName} - Section {section?.section}
            </SheetDescription>
          </SheetHeader>
          <div className="px-6 pb-6 mt-6 space-y-4">
            <div className="space-y-2">
              <Label>Search and Select Student</Label>
              {availableStudents.length === 0 ? (
                <div className="p-4 text-center text-sm text-muted-foreground border rounded-md">
                  No available students
                </div>
              ) : (
                <div className="space-y-2">
                  <div className="relative">
                    <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input
                      type="text"
                      placeholder="Search by name, email, roll number, grade, or section..."
                      value={studentSearchQuery}
                      onChange={(e) => setStudentSearchQuery(e.target.value)}
                      className="pl-9"
                    />
                  </div>
                  <div className="border rounded-md max-h-[400px] overflow-y-auto">
                    {filteredAvailableStudents.length === 0 ? (
                      <div className="p-4 text-center text-sm text-muted-foreground">
                        No students found matching your search
                      </div>
                    ) : (
                      <div className="divide-y">
                        {filteredAvailableStudents.map((student) => {
                          const isSelected = selectedStudentId === student.id;
                          return (
                            <div
                              key={student.id}
                              onClick={() => setSelectedStudentId(student.id)}
                              className={`p-3 cursor-pointer hover:bg-muted/50 transition-colors ${
                                isSelected ? "bg-primary/10 border-l-2 border-l-primary" : ""
                              }`}
                            >
                              <div className="flex items-center justify-between">
                                <div className="flex items-center gap-3 flex-1 min-w-0">
                                  <Avatar className="h-10 w-10 flex-shrink-0">
                                    <AvatarFallback className="text-xs">
                                      {student.firstName[0]}{student.lastName[0]}
                                    </AvatarFallback>
                                  </Avatar>
                                  <div className="flex-1 min-w-0">
                                    <p className="font-medium truncate">
                                      {student.firstName} {student.lastName}
                                    </p>
                                    <div className="flex items-center gap-2 text-xs text-muted-foreground mt-1">
                                      {student.email && (
                                        <span className="truncate">{student.email}</span>
                                      )}
                                      {student.rollNumber && (
                                        <span className="flex-shrink-0">• Roll: {student.rollNumber}</span>
                                      )}
                                      {student.grade && student.section && (
                                        <span className="flex-shrink-0">• {student.grade}-{student.section}</span>
              )}
            </div>
          </div>
                                </div>
                                {isSelected && (
                                  <Check className="h-5 w-5 text-primary flex-shrink-0" />
                                )}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                  {selectedStudentId && (() => {
                    const selectedStudent = availableStudents.find(s => s.id === selectedStudentId);
                    return selectedStudent ? (
                      <div className="p-2 bg-primary/5 border border-primary/20 rounded-md">
                        <p className="text-sm text-primary font-medium">
                          Selected: {selectedStudent.firstName} {selectedStudent.lastName}
                        </p>
                      </div>
                    ) : null;
                  })()}
                </div>
              )}
            </div>
            <div className="flex items-center justify-end gap-3 pt-4 border-t">
              <Button variant="outline" onClick={() => setEnrollSheetOpen(false)}>
              Cancel
            </Button>
            <Button
              onClick={handleEnrollStudent}
              disabled={!selectedStudentId || isSubmitting}
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  Enrolling...
                </>
              ) : (
                "Enroll Student"
              )}
            </Button>
            </div>
          </div>
        </SheetContent>
      </Sheet>

      {/* Assign Class Teacher Sheet */}
      <Sheet open={classTeacherSheetOpen} onOpenChange={setClassTeacherSheetOpen}>
        <SheetContent side="right" className="w-full sm:max-w-2xl overflow-y-auto">
          <SheetHeader className="px-6 pt-6">
            <SheetTitle>Assign Class Teacher</SheetTitle>
            <SheetDescription>
              Assign a class teacher for {section?.gradeName} - Section {section?.section}
            </SheetDescription>
          </SheetHeader>
          <div className="px-6 pb-6 mt-6 space-y-4">
            <div className="space-y-2">
              <Label>Search and Select Teacher</Label>
              <div className="space-y-2">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                    type="text"
                    placeholder="Search by name, email, or phone..."
                    value={teacherSearchQuery}
                    onChange={(e) => setTeacherSearchQuery(e.target.value)}
                    className="pl-9"
              />
            </div>
                <div className="border rounded-md max-h-[400px] overflow-y-auto">
                  <div
                    onClick={() => setSelectedTeacherId("none")}
                    className={`p-3 cursor-pointer hover:bg-muted/50 transition-colors ${
                      selectedTeacherId === "none" ? "bg-primary/10 border-l-2 border-l-primary" : ""
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-medium">No teacher</span>
                      {selectedTeacherId === "none" && (
                        <Check className="h-5 w-5 text-primary flex-shrink-0" />
                      )}
          </div>
                  </div>
                  {filteredTeachers.length === 0 ? (
                    <div className="p-4 text-center text-sm text-muted-foreground">
                      No teachers found matching your search
                    </div>
                  ) : (
                    <div className="divide-y">
                      {filteredTeachers.map((teacher) => {
                        const isSelected = selectedTeacherId === teacher.id;
                        return (
                          <div
                            key={teacher.id}
                            onClick={() => setSelectedTeacherId(teacher.id)}
                            className={`p-3 cursor-pointer hover:bg-muted/50 transition-colors ${
                              isSelected ? "bg-primary/10 border-l-2 border-l-primary" : ""
                            }`}
                          >
                            <div className="flex items-center justify-between">
                              <div className="flex items-center gap-3 flex-1 min-w-0">
                                <Avatar className="h-10 w-10 flex-shrink-0">
                                  <AvatarFallback className="text-xs">
                                    {teacher.name.substring(0, 2).toUpperCase()}
                                  </AvatarFallback>
                                </Avatar>
                                <div className="flex-1 min-w-0">
                                  <p className="font-medium truncate">{teacher.name}</p>
                                  <div className="flex items-center gap-2 text-xs text-muted-foreground mt-1">
                                    {teacher.email && (
                                      <span className="truncate">{teacher.email}</span>
                                    )}
                                    {teacher.phone && (
                                      <span className="flex-shrink-0">• {teacher.phone}</span>
                                    )}
                                  </div>
                                </div>
                              </div>
                              {isSelected && (
                                <Check className="h-5 w-5 text-primary flex-shrink-0" />
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
                {selectedTeacherId && selectedTeacherId !== "none" && (() => {
                  const selectedTeacher = allTeachers.find(t => t.id === selectedTeacherId);
                  return selectedTeacher ? (
                    <div className="p-2 bg-primary/5 border border-primary/20 rounded-md">
                      <p className="text-sm text-primary font-medium">
                        Selected: {selectedTeacher.name}
                      </p>
                    </div>
                  ) : null;
                })()}
              </div>
            </div>
            <div className="flex items-center justify-end gap-3 pt-4 border-t">
              <Button variant="outline" onClick={() => {
                setClassTeacherSheetOpen(false);
                setTeacherSearchQuery("");
              }}>
              Cancel
            </Button>
            <Button
              onClick={handleAssignClassTeacher}
              disabled={isSubmitting}
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  Assigning...
                </>
              ) : (
                "Assign Teacher"
              )}
            </Button>
            </div>
          </div>
        </SheetContent>
      </Sheet>

      {/* Add Subject Sheet */}
      <Sheet open={addSubjectSheetOpen} onOpenChange={setAddSubjectSheetOpen}>
        <SheetContent side="right" className="w-full sm:max-w-2xl overflow-y-auto">
          <SheetHeader className="px-6 pt-6">
            <SheetTitle className="text-2xl">Add Subject</SheetTitle>
            <SheetDescription>
              Add a subject to {section?.gradeName} - Section {section?.section}. You can select an existing subject or create a new one.
            </SheetDescription>
          </SheetHeader>
          <div className="px-6 pb-6 mt-6 space-y-6">
            {/* Toggle between select and create */}
            <div className="flex items-center gap-2 p-1 rounded-lg border bg-muted/50">
              <Button
                variant={!createNewSubject ? "default" : "ghost"}
                size="sm"
                className="flex-1"
                onClick={() => {
                  setCreateNewSubject(false);
                  setSelectedSubjectId("");
                  setSubjectSearchQuery("");
                }}
              >
                Select Existing
              </Button>
              <Button
                variant={createNewSubject ? "default" : "ghost"}
                size="sm"
                className="flex-1"
                onClick={() => {
                  setCreateNewSubject(true);
                  setSelectedSubjectId("");
                  setSubjectSearchQuery("");
                }}
              >
                Create New
              </Button>
            </div>

            {!createNewSubject ? (
              /* Select Existing Subject */
              <div className="space-y-4">
                <div className="space-y-2">
                  <Label>Search and Select Subject</Label>
                  {filteredSubjects.length === 0 && !subjectSearchQuery ? (
                    <div className="p-4 text-center text-sm text-muted-foreground border rounded-md">
                      All subjects are already added
                    </div>
                  ) : (
                    <div className="space-y-2">
                      <div className="relative">
                        <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                        <Input
                          type="text"
                          placeholder="Search by name or code..."
                          value={subjectSearchQuery}
                          onChange={(e) => setSubjectSearchQuery(e.target.value)}
                          className="pl-9"
                        />
                      </div>
                      <div className="border rounded-md max-h-[400px] overflow-y-auto">
                        {filteredSubjects.length === 0 ? (
                          <div className="p-4 text-center text-sm text-muted-foreground">
                            No subjects found matching your search
                          </div>
                        ) : (
                          <div className="divide-y">
                            {filteredSubjects.map((subject) => {
                              const isSelected = selectedSubjectId === subject.id;
                              return (
                                <div
                                  key={subject.id}
                                  onClick={() => setSelectedSubjectId(subject.id)}
                                  className={`p-3 cursor-pointer hover:bg-muted/50 transition-colors ${
                                    isSelected ? "bg-primary/10 border-l-2 border-l-primary" : ""
                                  }`}
                                >
                                  <div className="flex items-center justify-between">
                                    <div className="flex-1 min-w-0">
                                      <p className="font-medium truncate">{subject.name}</p>
                                      {subject.code && (
                                        <p className="text-sm text-muted-foreground mt-1">
                                          Code: {subject.code}
                                        </p>
                                      )}
                                    </div>
                                    {isSelected && (
                                      <Check className="h-5 w-5 text-primary flex-shrink-0 ml-2" />
                                    )}
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        )}
                      </div>
                      {selectedSubjectId && (() => {
                        const selectedSubject = allSubjects.find(s => s.id === selectedSubjectId);
                        return selectedSubject ? (
                          <div className="p-2 bg-primary/5 border border-primary/20 rounded-md">
                            <p className="text-sm text-primary font-medium">
                              Selected: {selectedSubject.name}{selectedSubject.code ? ` (${selectedSubject.code})` : ""}
                            </p>
                          </div>
                        ) : null;
                      })()}
                    </div>
                  )}
                </div>
              </div>
            ) : (
              /* Create New Subject */
              <div className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="subject-name">Subject Name *</Label>
                  <Input
                    id="subject-name"
                    type="text"
                    placeholder="e.g., Mathematics, English Literature"
                    value={newSubjectName}
                    onChange={(e) => setNewSubjectName(e.target.value)}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="subject-code">Subject Code (Optional)</Label>
                  <Input
                    id="subject-code"
                    type="text"
                    placeholder="e.g., MATH, ENG"
                    value={newSubjectCode}
                    onChange={(e) => setNewSubjectCode(e.target.value)}
                  />
                </div>
              </div>
            )}

            <div className="flex items-center justify-end gap-3 pt-4 border-t">
              <Button
                variant="outline"
                onClick={() => {
                  setAddSubjectSheetOpen(false);
                  setCreateNewSubject(false);
                  setNewSubjectName("");
                  setNewSubjectCode("");
                  setSelectedSubjectId("");
                  setSubjectSearchQuery("");
                }}
              >
                Cancel
              </Button>
              <Button
                onClick={handleAddSubject}
                disabled={
                  isSubmitting ||
                  (!createNewSubject && !selectedSubjectId) ||
                  (createNewSubject && !newSubjectName.trim())
                }
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    {createNewSubject ? "Creating..." : "Adding..."}
                  </>
                ) : (
                  <>
                    <Plus className="h-4 w-4 mr-2" />
                    {createNewSubject ? "Create & Add" : "Add Subject"}
                  </>
                )}
              </Button>
            </div>
          </div>
        </SheetContent>
      </Sheet>

      {/* Students Sheet */}
      <Sheet open={studentsSheetOpen} onOpenChange={setStudentsSheetOpen}>
        <SheetContent className="w-full sm:max-w-2xl">
          <SheetHeader className="px-6 pt-6">
            <SheetTitle>
              Students - {section.gradeName} Section {section.section}
            </SheetTitle>
            <SheetDescription>
              View and manage enrolled students in this section
            </SheetDescription>
          </SheetHeader>
          <div className="mt-6 px-6 pb-6">
            {section.students.length === 0 ? (
              <div className="text-center py-12 text-muted-foreground">
                <Users className="h-12 w-12 mx-auto mb-4 opacity-50" />
                <p>No students enrolled in this section</p>
              </div>
            ) : (
              <div className="rounded-sm border overflow-hidden">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Roll No.</TableHead>
                      <TableHead>Name</TableHead>
                      <TableHead>Email</TableHead>
                      <TableHead className="text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {section.students.map((student) => (
                      <TableRow key={student.id}>
                        <TableCell className="font-medium">
                          {student.rollNumber || "-"}
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-2">
                            <Avatar className="h-8 w-8">
                              <AvatarFallback className="text-xs">
                                {student.firstName[0]}{student.lastName[0]}
                              </AvatarFallback>
                            </Avatar>
                            <span>
                              {student.firstName} {student.lastName}
                            </span>
                          </div>
                        </TableCell>
                        <TableCell className="text-muted-foreground">
                          {student.primaryEmail}
                        </TableCell>
                        <TableCell className="text-right">
                          <Button
                            variant="outline"
                            size="sm"
                            className="h-8 px-3 text-xs"
                            onClick={() => handleOpenTransferDialog(
                              (student as any).enrollmentId,
                              `${student.firstName} ${student.lastName}`
                            )}
                          >
                            <ArrowRight className="h-3 w-3 mr-1" />
                            Transfer
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            )}
          </div>
        </SheetContent>
      </Sheet>

      {/* Edit Subject Teacher Sheet */}
      <Sheet open={editSubjectTeacherSheetOpen} onOpenChange={setEditSubjectTeacherSheetOpen}>
        <SheetContent side="right" className="w-full sm:max-w-2xl overflow-y-auto">
          <SheetHeader className="px-6 pt-6">
            <SheetTitle>Assign Teacher to Subject</SheetTitle>
            <SheetDescription>
              {editingSubjectId && (() => {
                const subject = section?.subjects.find(s => s.id === editingSubjectId);
                return subject ? `Assign a teacher for ${subject.name} in ${section?.gradeName} - Section ${section?.section}` : "";
              })()}
            </SheetDescription>
          </SheetHeader>
          <div className="px-6 pb-6 mt-6 space-y-4">
            {editingSubjectId && (() => {
              const subject = section?.subjects.find(s => s.id === editingSubjectId);
              return subject ? (
                <>
                  <div className="p-4 border rounded-md bg-muted/50">
                    <p className="font-semibold">{subject.name}</p>
                    {subject.code && (
                      <p className="text-sm text-muted-foreground mt-1">Code: {subject.code}</p>
                    )}
                  </div>
                  <div className="space-y-2">
                    <Label>Search and Select Teacher</Label>
                    <div className="space-y-2">
                      <div className="relative">
                        <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                        <Input
                          type="text"
                          placeholder="Search by name, email, or phone..."
                          value={editSubjectTeacherSearchQuery}
                          onChange={(e) => setEditSubjectTeacherSearchQuery(e.target.value)}
                          className="pl-9"
                        />
                      </div>
                      <div className="border rounded-md max-h-[400px] overflow-y-auto">
                        <div
                          onClick={() => setEditingSubjectTeacherId("none")}
                          className={`p-3 cursor-pointer hover:bg-muted/50 transition-colors ${
                            editingSubjectTeacherId === "none" ? "bg-primary/10 border-l-2 border-l-primary" : ""
                          }`}
                        >
                          <div className="flex items-center justify-between">
                            <span className="font-medium">No teacher</span>
                            {editingSubjectTeacherId === "none" && (
                              <Check className="h-5 w-5 text-primary flex-shrink-0" />
                            )}
                          </div>
                        </div>
                        {filteredEditSubjectTeachers.length === 0 ? (
                          <div className="p-4 text-center text-sm text-muted-foreground">
                            No teachers found matching your search
                          </div>
                        ) : (
                          <div className="divide-y">
                            {filteredEditSubjectTeachers.map((teacher) => {
                              const isSelected = editingSubjectTeacherId === teacher.id;
                              return (
                                <div
                                  key={teacher.id}
                                  onClick={() => setEditingSubjectTeacherId(teacher.id)}
                                  className={`p-3 cursor-pointer hover:bg-muted/50 transition-colors ${
                                    isSelected ? "bg-primary/10 border-l-2 border-l-primary" : ""
                                  }`}
                                >
                                  <div className="flex items-center justify-between">
                                    <div className="flex items-center gap-3 flex-1 min-w-0">
                                      <Avatar className="h-10 w-10 flex-shrink-0">
                                        <AvatarFallback className="text-xs">
                                          {teacher.name.substring(0, 2).toUpperCase()}
                                        </AvatarFallback>
                                      </Avatar>
                                      <div className="flex-1 min-w-0">
                                        <p className="font-medium truncate">{teacher.name}</p>
                                        <div className="flex items-center gap-2 text-xs text-muted-foreground mt-1">
                                          {teacher.email && (
                                            <span className="truncate">{teacher.email}</span>
                                          )}
                                          {teacher.phone && (
                                            <span className="flex-shrink-0">• {teacher.phone}</span>
                                          )}
                                        </div>
                                      </div>
                                    </div>
                                    {isSelected && (
                                      <Check className="h-5 w-5 text-primary flex-shrink-0" />
                                    )}
                                  </div>
    </div>
  );
                            })}
                          </div>
                        )}
                      </div>
                      {editingSubjectTeacherId && editingSubjectTeacherId !== "none" && (() => {
                        const selectedTeacher = allTeachers.find(t => t.id === editingSubjectTeacherId);
                        return selectedTeacher ? (
                          <div className="p-2 bg-primary/5 border border-primary/20 rounded-md">
                            <p className="text-sm text-primary font-medium">
                              Selected: {selectedTeacher.name}
                            </p>
                          </div>
                        ) : null;
                      })()}
                    </div>
                  </div>
                  <div className="flex items-center justify-end gap-3 pt-4 border-t">
                    <Button variant="outline" onClick={() => {
                      setEditSubjectTeacherSheetOpen(false);
                      setEditingSubjectId(null);
                      setEditingSubjectTeacherId("none");
                      setEditSubjectTeacherSearchQuery("");
                    }}>
                      Cancel
                    </Button>
                    <Button
                      onClick={handleAssignTeacherToSubjectFromSheet}
                      disabled={isSubmitting}
                    >
                      {isSubmitting ? (
                        <>
                          <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                          Assigning...
                        </>
                      ) : (
                        "Assign Teacher"
                      )}
                    </Button>
                  </div>
                </>
              ) : null;
            })()}
          </div>
        </SheetContent>
      </Sheet>

      {/* Timetable Editor Sheet */}
      <Sheet open={timetableSheetOpen} onOpenChange={setTimetableSheetOpen}>
        <SheetContent side="right" className="w-full sm:max-w-[95vw] lg:max-w-[90vw] overflow-y-auto">
          <SheetHeader className="px-6 pt-6">
            <SheetTitle className="text-2xl">Class Timetable Editor</SheetTitle>
            <SheetDescription>
              Edit the weekly schedule for {section?.gradeName} - Section {section?.section}
            </SheetDescription>
          </SheetHeader>
          <div className="px-6 pb-6 mt-6 space-y-4">
            {/* Period Management */}
            <div className="flex items-center justify-between p-4 border rounded-lg bg-muted/30">
              <div className="flex items-center gap-4 flex-wrap">
                <Label className="font-semibold">Periods:</Label>
                <div className="flex items-center gap-2 flex-wrap">
                  {periods.map((period) => {
                    const isBreak = period.type === 'break';
                    const isLunch = period.type === 'lunch';
                    return (
                      <div 
                        key={period.number} 
                        className={`flex items-center gap-2 px-3 py-1.5 bg-background border rounded-md ${
                          isBreak ? 'border-blue-300 bg-blue-50 dark:bg-blue-950/20' : 
                          isLunch ? 'border-orange-300 bg-orange-50 dark:bg-orange-950/20' : ''
                        }`}
                      >
                        <span className={`text-sm font-medium ${
                          isBreak ? 'text-blue-600 dark:text-blue-400' : 
                          isLunch ? 'text-orange-600 dark:text-orange-400' : ''
                        }`}>
                          {isBreak ? 'Break' : isLunch ? 'Lunch' : `P${period.number}`}
                        </span>
                        <span className="text-xs text-muted-foreground">
                          {period.startTime} - {period.endTime}
                        </span>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-5 w-5"
                          onClick={() => {
                            setEditingPeriod(period.number);
                            setPeriodStartTime(period.startTime);
                            setPeriodEndTime(period.endTime);
                          }}
                        >
                          <Edit className="h-3 w-3" />
                        </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-5 w-5 text-destructive hover:text-destructive"
                        onClick={() => {
                          if (periods.length <= 1) {
                            toastError("At least one period is required");
                            return;
                          }
                          // Remove period and clean up timetable data
                          const newPeriods = periods.filter(p => p.number !== period.number);
                          setPeriods(newPeriods.map((p, idx) => ({ ...p, number: idx + 1 })));
                          // Clean up timetable data for removed period
                          setTimetableData(prev => {
                            const newData = { ...prev };
                            Object.keys(newData).forEach(key => {
                              const [, p] = key.split('-');
                              if (parseInt(p) === period.number) {
                                delete newData[key];
                              } else if (parseInt(p) > period.number) {
                                // Renumber periods
                                const [day] = key.split('-');
                                const newKey = `${day}-${parseInt(p) - 1}`;
                                newData[newKey] = newData[key];
                                delete newData[key];
                              }
                            });
                            return newData;
                          });
                          toastSuccess("Period removed");
                        }}
                      >
                        <X className="h-3 w-3" />
                      </Button>
                    </div>
                    );
                  })}
                </div>
              </div>
              <div className="flex gap-2 flex-wrap">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    const lastPeriod = periods[periods.length - 1];
                    const newPeriodNumber = periods.length + 1;
                    // Calculate next period time (45 min after last period ends)
                    const [lastHour, lastMin] = lastPeriod.endTime.split(':').map(Number);
                    const newStartHour = lastHour;
                    const newStartMin = lastMin;
                    const newEndHour = newStartHour;
                    const newEndMin = newStartMin + 45;
                    const finalEndHour = newEndMin >= 60 ? newEndHour + 1 : newEndHour;
                    const finalEndMin = newEndMin >= 60 ? newEndMin - 60 : newEndMin;
                    setPeriods([...periods, {
                      number: newPeriodNumber,
                      startTime: `${String(newStartHour).padStart(2, '0')}:${String(newStartMin).padStart(2, '0')}`,
                      endTime: `${String(finalEndHour).padStart(2, '0')}:${String(finalEndMin).padStart(2, '0')}`,
                      type: 'period',
                    }]);
                    toastSuccess("Period added");
                  }}
                >
                  <Plus className="h-4 w-4 mr-2" />
                  Add Period
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    const lastPeriod = periods[periods.length - 1];
                    const newPeriodNumber = periods.length + 1;
                    // Break is typically 15 minutes
                    const [lastHour, lastMin] = lastPeriod.endTime.split(':').map(Number);
                    const newStartHour = lastHour;
                    const newStartMin = lastMin;
                    const newEndMin = newStartMin + 15;
                    const finalEndHour = newEndMin >= 60 ? newStartHour + 1 : newStartHour;
                    const finalEndMin = newEndMin >= 60 ? newEndMin - 60 : newEndMin;
                    setPeriods([...periods, {
                      number: newPeriodNumber,
                      startTime: `${String(newStartHour).padStart(2, '0')}:${String(newStartMin).padStart(2, '0')}`,
                      endTime: `${String(finalEndHour).padStart(2, '0')}:${String(finalEndMin).padStart(2, '0')}`,
                      type: 'break',
                    }]);
                    toastSuccess("Break added");
                  }}
                >
                  <Plus className="h-4 w-4 mr-2" />
                  Add Break
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    const lastPeriod = periods[periods.length - 1];
                    const newPeriodNumber = periods.length + 1;
                    // Lunch is typically 45 minutes
                    const [lastHour, lastMin] = lastPeriod.endTime.split(':').map(Number);
                    const newStartHour = lastHour;
                    const newStartMin = lastMin;
                    const newEndMin = newStartMin + 45;
                    const finalEndHour = newEndMin >= 60 ? newStartHour + 1 : newStartHour;
                    const finalEndMin = newEndMin >= 60 ? newEndMin - 60 : newEndMin;
                    setPeriods([...periods, {
                      number: newPeriodNumber,
                      startTime: `${String(newStartHour).padStart(2, '0')}:${String(newStartMin).padStart(2, '0')}`,
                      endTime: `${String(finalEndHour).padStart(2, '0')}:${String(finalEndMin).padStart(2, '0')}`,
                      type: 'lunch',
                    }]);
                    toastSuccess("Lunch added");
                  }}
                >
                  <Plus className="h-4 w-4 mr-2" />
                  Add Lunch
                </Button>
              </div>
            </div>

            {/* Saturday Toggle */}
            <div className="flex items-center justify-between p-4 border rounded-lg">
              <div>
                <Label className="font-semibold">Include Saturday</Label>
                <p className="text-sm text-muted-foreground">Add Saturday to the timetable</p>
              </div>
              <Button
                variant={includeSaturday ? "default" : "outline"}
                size="sm"
                onClick={() => {
                  if (includeSaturday) {
                    // Remove Saturday data
                    setTimetableData(prev => {
                      const newData = { ...prev };
                      Object.keys(newData).forEach(key => {
                        if (key.startsWith('6-')) {
                          delete newData[key];
                        }
                      });
                      return newData;
                    });
                  }
                  setIncludeSaturday(!includeSaturday);
                }}
              >
                {includeSaturday ? "Remove Saturday" : "Add Saturday"}
              </Button>
            </div>

            {/* Timetable Grid */}
            <div className="border rounded-lg overflow-hidden bg-background">
              <div className="overflow-x-auto">
                <table className="w-full border-collapse table-auto">
                  <thead>
                    <tr className="bg-muted/50">
                      <th className="border p-1.5 sm:p-2 text-left font-semibold w-[80px] sm:w-[100px]">
                        <div className="text-xs sm:text-sm">Day / Period</div>
                      </th>
                      {periods.map((period) => {
                        const isBreak = period.type === 'break';
                        const isLunch = period.type === 'lunch';
                        return (
                          <th 
                            key={period.number} 
                            className={`border p-1 sm:p-1.5 text-center font-semibold min-w-0 ${
                              isBreak ? 'bg-blue-50 dark:bg-blue-950/20' : 
                              isLunch ? 'bg-orange-50 dark:bg-orange-950/20' : ''
                            }`}
                          >
                            <div className="text-xs sm:text-sm">
                              {isBreak ? 'Break' : isLunch ? 'Lunch' : `P${period.number}`}
                            </div>
                            <div className="text-[10px] font-normal text-muted-foreground mt-0.5">
                              {period.startTime} - {period.endTime}
                            </div>
                          </th>
                        );
                      })}
                    </tr>
                  </thead>
                  <tbody>
                    {[
                      { day: 1, label: "Monday", abbr: "MON" },
                      { day: 2, label: "Tuesday", abbr: "TUE" },
                      { day: 3, label: "Wednesday", abbr: "WED" },
                      { day: 4, label: "Thursday", abbr: "THU" },
                      { day: 5, label: "Friday", abbr: "FRI" },
                      ...(includeSaturday ? [{ day: 6, label: "Saturday", abbr: "SAT" }] : []),
                    ].map((dayInfo) => (
                      <tr key={dayInfo.day} className="hover:bg-muted/30">
                        <td className="border p-1.5 sm:p-2 font-medium w-[80px] sm:w-[100px]">
                          <div className="font-semibold text-xs sm:text-sm">{dayInfo.label}</div>
                          <div className="text-[10px] text-muted-foreground">{dayInfo.abbr}</div>
                        </td>
                        {periods.map((period) => {
                          const isBreak = period.type === 'break';
                          const isLunch = period.type === 'lunch';
                          const cellKey = `${dayInfo.day}-${period.number}`;
                          const cellData = !isBreak && !isLunch ? timetableData[cellKey] : null;
                          const subject = cellData?.subjectId ? section?.subjects.find(s => s.id === cellData.subjectId) : null;
                          // Get teacher from subject assignment
                          const subjectTeacher = subject ? section?.subjects.find(s => s.id === subject.id)?.teacher : null;
                          const teacher = subjectTeacher ? allTeachers.find(t => t.id === subjectTeacher.teacherId) : null;
                          
                          return (
                            <td
                              key={period.number}
                              className={`border p-1 sm:p-1.5 relative group transition-colors min-h-[60px] sm:min-h-[70px] min-w-0 text-center align-middle ${
                                isBreak || isLunch 
                                  ? 'bg-blue-50 dark:bg-blue-950/20 cursor-default' 
                                  : 'cursor-pointer hover:bg-muted/50'
                              } ${isLunch ? 'bg-orange-50 dark:bg-orange-950/20' : ''}`}
                              onClick={() => {
                                if (isBreak || isLunch) return;
                                setEditingCell({ day: dayInfo.day, period: period.number });
                                setCellSubjectId(cellData?.subjectId || "");
                                setCellSubjectSearchQuery("");
                              }}
                            >
                              {isBreak ? (
                                <div className="text-[9px] sm:text-[10px] font-medium text-blue-600 dark:text-blue-400">
                                  Break
                                </div>
                              ) : isLunch ? (
                                <div className="text-[9px] sm:text-[10px] font-medium text-orange-600 dark:text-orange-400">
                                  Lunch
                                </div>
                              ) : cellData ? (
                                <div className="space-y-0.5 flex flex-col items-center justify-center">
                                  <div className="font-medium text-[10px] sm:text-xs leading-tight px-0.5">{subject?.name || "Unknown"}</div>
                                  <div className="text-[9px] sm:text-[10px] text-muted-foreground truncate leading-tight w-full px-0.5">
                                    {teacher?.name || "No teacher"}
                                  </div>
                                </div>
                              ) : (
                                <div className="text-[9px] sm:text-xs text-muted-foreground text-center py-1.5">
                                  Click to add
                                </div>
                              )}
                              {!isBreak && !isLunch && (
                                <div className="absolute top-0.5 right-0.5 opacity-0 group-hover:opacity-100 transition-opacity">
                                  <Edit className="h-3 w-3 sm:h-3.5 sm:w-3.5 text-muted-foreground" />
                                </div>
                              )}
                            </td>
                          );
                        })}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Edit Cell Dialog */}
            {editingCell && (
              <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4" onClick={() => setEditingCell(null)}>
                <div className="bg-background rounded-lg border shadow-lg max-w-2xl w-full max-h-[90vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
                  <div className="p-6">
                    <div className="flex items-center justify-between mb-4">
                      <div>
                        <h3 className="text-lg font-semibold">Edit Timetable Cell</h3>
                        <p className="text-sm text-muted-foreground">
                          {[
                            { day: 1, label: "Monday" },
                            { day: 2, label: "Tuesday" },
                            { day: 3, label: "Wednesday" },
                            { day: 4, label: "Thursday" },
                            { day: 5, label: "Friday" },
                            { day: 6, label: "Saturday" },
                          ].find(d => d.day === editingCell.day)?.label} - Period {editingCell.period}
                        </p>
                      </div>
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => {
                          setEditingCell(null);
                          setCellSubjectId("");
                        }}
                      >
                        <X className="h-4 w-4" />
                      </Button>
                    </div>

                    <div className="space-y-6">
                      {/* Subject Selection */}
                      <div className="space-y-2">
                        <Label>Select Subject</Label>
                        <div className="space-y-2">
                          <div className="relative">
                            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                            <Input
                              type="text"
                              placeholder="Search subjects..."
                              value={cellSubjectSearchQuery}
                              onChange={(e) => setCellSubjectSearchQuery(e.target.value)}
                              className="pl-9"
                            />
                          </div>
                          <div className="border rounded-md max-h-[200px] overflow-y-auto">
                            {section?.subjects
                              .filter((s) => 
                                !cellSubjectSearchQuery.trim() || 
                                s.name.toLowerCase().includes(cellSubjectSearchQuery.toLowerCase()) ||
                                (s.code && s.code.toLowerCase().includes(cellSubjectSearchQuery.toLowerCase()))
                              )
                              .length === 0 ? (
                              <div className="p-4 text-center text-sm text-muted-foreground">
                                No subjects found
                              </div>
                            ) : (
                              <div className="divide-y">
                                {section?.subjects
                                  .filter((s) => 
                                    !cellSubjectSearchQuery.trim() || 
                                    s.name.toLowerCase().includes(cellSubjectSearchQuery.toLowerCase()) ||
                                    (s.code && s.code.toLowerCase().includes(cellSubjectSearchQuery.toLowerCase()))
                                  )
                                  .map((subject) => {
                                    const isSelected = cellSubjectId === subject.id;
                                    return (
                                      <div
                                        key={subject.id}
                                        onClick={() => setCellSubjectId(subject.id)}
                                        className={`p-3 cursor-pointer hover:bg-muted/50 transition-colors ${
                                          isSelected ? "bg-primary/10 border-l-2 border-l-primary" : ""
                                        }`}
                                      >
                                        <div className="flex items-center justify-between">
                                          <div>
                                            <p className="font-medium">{subject.name}</p>
                                            {subject.code && (
                                              <p className="text-xs text-muted-foreground">Code: {subject.code}</p>
                                            )}
                                          </div>
                                          {isSelected && (
                                            <Check className="h-5 w-5 text-primary flex-shrink-0" />
                                          )}
                                        </div>
                                      </div>
                                    );
                                  })}
                              </div>
                            )}
                          </div>
                        </div>
                      </div>

                      {/* Teacher Info (Auto-assigned from subject) */}
                      {cellSubjectId && (() => {
                        const selectedSubject = section?.subjects.find(s => s.id === cellSubjectId);
                        const assignedTeacher = selectedSubject?.teacher;
                        const teacher = assignedTeacher ? allTeachers.find(t => t.id === assignedTeacher.teacherId) : null;
                        return (
                          <div className="space-y-2">
                            <Label>Assigned Teacher</Label>
                            <div className="p-3 border rounded-md bg-muted/30">
                              {teacher ? (
                                <div className="flex items-center gap-3">
                                  <Avatar className="h-8 w-8">
                                    <AvatarFallback className="text-xs">
                                      {teacher.name.substring(0, 2).toUpperCase()}
                                    </AvatarFallback>
                                  </Avatar>
                                  <div>
                                    <p className="font-medium">{teacher.name}</p>
                                    {teacher.email && (
                                      <p className="text-xs text-muted-foreground">{teacher.email}</p>
                                    )}
                                  </div>
                                </div>
                              ) : (
                                <p className="text-sm text-muted-foreground">No teacher assigned to this subject</p>
                              )}
                            </div>
                          </div>
                        );
                      })()}

                      {/* Action Buttons */}
                      <div className="flex items-center justify-end gap-3 pt-4 border-t">
                        <Button
                          variant="outline"
                          onClick={() => {
                            const cellKey = `${editingCell.day}-${editingCell.period}`;
                            setTimetableData(prev => {
                              const newData = { ...prev };
                              delete newData[cellKey];
                              return newData;
                            });
                            setEditingCell(null);
                            setCellSubjectId("");
                            toastSuccess("Cell cleared");
                          }}
                        >
                          Clear
                        </Button>
                        <Button
                          variant="outline"
                          onClick={() => {
                            setEditingCell(null);
                            setCellSubjectId("");
                          }}
                        >
                          Cancel
                        </Button>
                        <Button
                          onClick={() => {
                            if (!cellSubjectId) {
                              toastError("Please select a subject");
                              return;
                            }
                            const cellKey = `${editingCell.day}-${editingCell.period}`;
                            const selectedSubject = section?.subjects.find(s => s.id === cellSubjectId);
                            const assignedTeacherId = selectedSubject?.teacher?.teacherId || null;
                            setTimetableData(prev => ({
                              ...prev,
                              [cellKey]: {
                                subjectId: cellSubjectId,
                                teacherId: assignedTeacherId,
                              },
                            }));
                            setEditingCell(null);
                            setCellSubjectId("");
                            toastSuccess("Timetable cell updated");
                          }}
                          disabled={!cellSubjectId}
                        >
                          Save
                        </Button>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Edit Period Time Dialog */}
            {editingPeriod !== null && (
              <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4" onClick={() => setEditingPeriod(null)}>
                <div className="bg-background rounded-lg border shadow-lg max-w-md w-full" onClick={(e) => e.stopPropagation()}>
                  <div className="p-6">
                    <div className="flex items-center justify-between mb-4">
                      <div>
                        <h3 className="text-lg font-semibold">Edit Period {editingPeriod} Timing</h3>
                        <p className="text-sm text-muted-foreground">Set start and end time for this period</p>
                      </div>
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => {
                          setEditingPeriod(null);
                          setPeriodStartTime("");
                          setPeriodEndTime("");
                        }}
                      >
                        <X className="h-4 w-4" />
                      </Button>
                    </div>

                    <div className="space-y-4">
                      <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                          <Label>Start Time</Label>
                          <Input
                            type="time"
                            value={periodStartTime}
                            onChange={(e) => setPeriodStartTime(e.target.value)}
                          />
                        </div>
                        <div className="space-y-2">
                          <Label>End Time</Label>
                          <Input
                            type="time"
                            value={periodEndTime}
                            onChange={(e) => setPeriodEndTime(e.target.value)}
                          />
                        </div>
                      </div>

                      <div className="flex items-center justify-end gap-3 pt-4 border-t">
                        <Button
                          variant="outline"
                          onClick={() => {
                            setEditingPeriod(null);
                            setPeriodStartTime("");
                            setPeriodEndTime("");
                          }}
                        >
                          Cancel
                        </Button>
                        <Button
                          onClick={() => {
                            if (!periodStartTime || !periodEndTime) {
                              toastError("Please set both start and end time");
                              return;
                            }
                            if (periodStartTime >= periodEndTime) {
                              toastError("End time must be after start time");
                              return;
                            }
                            setPeriods(prev => prev.map(p => 
                              p.number === editingPeriod 
                                ? { ...p, startTime: periodStartTime, endTime: periodEndTime }
                                : p
                            ));
                            setEditingPeriod(null);
                            setPeriodStartTime("");
                            setPeriodEndTime("");
                            toastSuccess("Period timing updated");
                          }}
                          disabled={!periodStartTime || !periodEndTime}
                        >
                          Save
                        </Button>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
          <SheetFooter className="px-6 pb-6 border-t pt-4">
            <div className="flex items-center justify-end w-full gap-3">
              <Button
                variant="outline"
                onClick={() => setTimetableSheetOpen(false)}
              >
                Cancel
              </Button>
              <Button
                onClick={async () => {
                  try {
                    setIsSubmitting(true);
                    // Filter out break/lunch periods when saving
                    const periodsToSave = periods.filter(p => p.type === 'period' || !p.type);
                    await saveTimetable({
                      gradeSectionId: sectionId,
                      timetableData,
                      periods: periodsToSave,
                      includeSaturday,
                    });
                    toastSuccess("Timetable saved successfully");
                    setTimetableSheetOpen(false);
                    // Refresh the readonly timetable
                    await fetchTimetable();
                  } catch (error: any) {
                    console.error("Error saving timetable:", error);
                    toastError(error.message || "Failed to save timetable");
                  } finally {
                    setIsSubmitting(false);
                  }
                }}
                disabled={isSubmitting}
                className="bg-indigo-600 text-white hover:bg-indigo-700"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    Saving...
                  </>
                ) : (
                  <>
                    <Save className="h-4 w-4 mr-2" />
                    Save Timetable
                  </>
                )}
              </Button>
            </div>
          </SheetFooter>
        </SheetContent>
      </Sheet>

      {/* Transfer Student Dialog */}
      <Dialog open={transferringStudent !== null} onOpenChange={(open) => {
        if (!open) {
          setTransferringStudent(null);
          setTargetGradeId("");
          setTargetSectionId("");
          setAvailableGrades([]);
          setAvailableSections([]);
        }
      }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Transfer Student</DialogTitle>
            <DialogDescription>
              Transfer {transferringStudent?.studentName} to a different section in the current academic year
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label>Target Grade</Label>
              <Select value={targetGradeId} onValueChange={handleTargetGradeChange}>
                <SelectTrigger>
                  <SelectValue placeholder="Select grade" />
                </SelectTrigger>
                <SelectContent>
                  {availableGrades.map((grade) => (
                    <SelectItem key={grade.id} value={grade.id}>
                      {grade.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Target Section</Label>
              <Select 
                value={targetSectionId} 
                onValueChange={setTargetSectionId}
                disabled={!targetGradeId}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select section" />
                </SelectTrigger>
                <SelectContent>
                  {availableSections.map((section) => (
                    <SelectItem key={section.id} value={section.id}>
                      {section.section}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => {
              setTransferringStudent(null);
              setTargetGradeId("");
              setTargetSectionId("");
              setAvailableGrades([]);
              setAvailableSections([]);
            }}>
              Cancel
            </Button>
            <Button onClick={handleTransferStudent} disabled={!targetSectionId || loadingTransfer}>
              {loadingTransfer ? "Transferring..." : "Transfer"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

