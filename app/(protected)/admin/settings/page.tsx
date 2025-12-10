"use client";

import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Calendar, Plus, CheckCircle2, AlertCircle, BookOpen, Edit, Trash2, GraduationCap, ChevronDown, ChevronRight, Lock } from "lucide-react";
import { format } from "date-fns";
import { toastSuccess, toastError } from "@/lib/toast-helpers";
import { getAllAcademicYears } from "@/features/admin/academic-year/queries/get-all-academic-years";
import { createAcademicYear } from "@/features/admin/academic-year/mutations/create-academic-year";
import { setActiveAcademicYear } from "@/features/admin/academic-year/mutations/set-active-academic-year";
import { updateAcademicYear } from "@/features/admin/academic-year/mutations/update-academic-year";
import { checkStudentsForYearTransition } from "@/features/admin/academic-year/queries/check-students-for-year-transition";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetFooter,
} from "@/components/ui/sheet";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { getAllGradesWithSections } from "@/features/admin/grades/queries/get-all-grades-with-sections";
import { updateGrade } from "@/features/admin/grades/mutations/update-grade";
import { deleteGrade } from "@/features/admin/grades/mutations/delete-grade";
import { updateGradeSection } from "@/features/admin/grades/mutations/update-grade-section";
import { deleteGradeSection } from "@/features/admin/grades/mutations/delete-grade-section";
import { createGrade } from "@/features/admin/grades/mutations/create-grade";
import { getStudentsByGrade } from "@/features/admin/grades/queries/get-students-by-grade";
import { getStudentsByGradeSection } from "@/features/admin/grades/queries/get-students-by-grade-section";
import { Users, ChevronDown as ChevronDownIcon, ChevronRight as ChevronRightIcon, ArrowRight, ArrowUpRight } from "lucide-react";
import { promoteStudents } from "@/features/admin/promotions/mutations/promote-students";
import { transferStudent } from "@/features/admin/grades/mutations/transfer-student";
import { getAllGradesWithSectionsForYear } from "@/features/admin/promotions/queries/get-all-grades-with-sections-for-year";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { changePassword } from "@/features/auth/mutations/change-password";

interface AcademicYear {
  id: string;
  year: string;
  startDate: Date;
  endDate: Date;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export default function AdminSettingsPage() {
  const [academicYears, setAcademicYears] = useState<AcademicYear[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [formData, setFormData] = useState({
    year: "",
    startDate: "",
    endDate: "",
  });
  const [checkingStudents, setCheckingStudents] = useState<string | null>(null);
  const [grades, setGrades] = useState<any[]>([]);
  const [loadingGrades, setLoadingGrades] = useState(false);
  const [editingGrade, setEditingGrade] = useState<{ id: string; name: string } | null>(null);
  const [editingSection, setEditingSection] = useState<{ id: string; section: string } | null>(null);
  const [deletingGrade, setDeletingGrade] = useState<string | null>(null);
  const [deletingSection, setDeletingSection] = useState<string | null>(null);
  const [showCreateGradeDialog, setShowCreateGradeDialog] = useState(false);
  const [newGradeName, setNewGradeName] = useState("");
  const [expandedGrades, setExpandedGrades] = useState<Set<string>>(new Set());
  const [selectedGrade, setSelectedGrade] = useState<any | null>(null);
  const [gradeStudents, setGradeStudents] = useState<any[]>([]);
  const [loadingGradeStudents, setLoadingGradeStudents] = useState(false);
  const [expandedSections, setExpandedSections] = useState<Set<string>>(new Set());
  const [expandedSectionStudents, setExpandedSectionStudents] = useState<Set<string>>(new Set());
  const [transferringStudent, setTransferringStudent] = useState<{ enrollmentId: string; studentName: string } | null>(null);
  const [promotingStudent, setPromotingStudent] = useState<{ enrollmentId: string; studentId: string; studentName: string } | null>(null);
  const [targetGradeId, setTargetGradeId] = useState<string>("");
  const [targetSectionId, setTargetSectionId] = useState<string>("");
  const [targetAcademicYearId, setTargetAcademicYearId] = useState<string>("");
  const [availableGrades, setAvailableGrades] = useState<any[]>([]);
  const [availableSections, setAvailableSections] = useState<any[]>([]);
  const [loadingTransfer, setLoadingTransfer] = useState(false);
  const [loadingPromote, setLoadingPromote] = useState(false);
  const [passwordFormData, setPasswordFormData] = useState({
    currentPassword: "",
    newPassword: "",
    confirmPassword: "",
  });
  const [changingPassword, setChangingPassword] = useState(false);
  const [editingCurrentYear, setEditingCurrentYear] = useState(false);
  const [currentYearDates, setCurrentYearDates] = useState({
    startDate: "",
    endDate: "",
  });
  const [updatingYear, setUpdatingYear] = useState(false);
  const [studentCheckResult, setStudentCheckResult] = useState<{
    canActivate: boolean;
    totalStudents: number;
    handledStudents: number;
    unhandledStudents: Array<{
      id: string;
      name: string;
      email: string;
      currentGrade: string;
      currentSection: string;
    }>;
    studentsWithOutstandingFees?: Array<{
      id: string;
      name: string;
      email: string;
      currentGrade: string;
      currentSection: string;
      outstandingAmount: number;
    }>;
    currentYear: string;
    targetYear: string;
  } | null>(null);

  const loadAcademicYears = async () => {
    try {
      setLoading(true);
      const years = await getAllAcademicYears();
      setAcademicYears(years);
    } catch (error) {
      toastError("Failed to load academic years");
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAcademicYears();
    loadGrades();
  }, []);

  const loadGrades = async () => {
    try {
      setLoadingGrades(true);
      const gradesData = await getAllGradesWithSections();
      setGrades(gradesData);
    } catch (error) {
      toastError("Failed to load grades");
      console.error(error);
    } finally {
      setLoadingGrades(false);
    }
  };

  const loadGradeStudents = async (gradeId: string) => {
    try {
      setLoadingGradeStudents(true);
      const students = await getStudentsByGrade(gradeId);
      setGradeStudents(students);
    } catch (error) {
      toastError("Failed to load students");
      console.error(error);
    } finally {
      setLoadingGradeStudents(false);
    }
  };

  const toggleSectionExpansion = (sectionId: string) => {
    const newExpanded = new Set(expandedSections);
    if (newExpanded.has(sectionId)) {
      newExpanded.delete(sectionId);
      setExpandedSectionStudents(new Set([...expandedSectionStudents].filter(id => id !== sectionId)));
    } else {
      newExpanded.add(sectionId);
    }
    setExpandedSections(newExpanded);
  };

  const toggleSectionStudents = async (sectionId: string, gradeId: string, section: string) => {
    const newExpanded = new Set(expandedSectionStudents);
    if (newExpanded.has(sectionId)) {
      newExpanded.delete(sectionId);
    } else {
      newExpanded.add(sectionId);
      // Load students for this section if not already loaded
      // Students are already loaded in gradeStudents, we just need to filter
    }
    setExpandedSectionStudents(newExpanded);
  };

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
      
      // Reload data
      if (selectedGrade) {
        await loadGradeStudents(selectedGrade.id);
        await loadGrades();
        const updatedGrades = await getAllGradesWithSections();
        const updatedGrade = updatedGrades.find(g => g.id === selectedGrade.id);
        if (updatedGrade) {
          setSelectedGrade(updatedGrade);
        }
      }
    } catch (error: any) {
      toastError(error.message || "Failed to transfer student");
    } finally {
      setLoadingTransfer(false);
    }
  };

  const handlePromoteStudent = async () => {
    if (!promotingStudent || !targetAcademicYearId || !targetGradeId || !targetSectionId) {
      toastError("Please select target academic year, grade, and section");
      return;
    }

    try {
      setLoadingPromote(true);
      const result = await promoteStudents([{
        studentId: promotingStudent.studentId,
        fromEnrollmentId: promotingStudent.enrollmentId,
        toGradeId: targetGradeId,
        toGradeSectionId: targetSectionId,
        toAcademicYearId: targetAcademicYearId,
      }]);
      
      toastSuccess(`${result[0].studentName} promoted successfully`);
      setPromotingStudent(null);
      setTargetAcademicYearId("");
      setTargetGradeId("");
      setTargetSectionId("");
      setAvailableGrades([]);
      setAvailableSections([]);
      
      // Reload data
      if (selectedGrade) {
        await loadGradeStudents(selectedGrade.id);
        await loadGrades();
        const updatedGrades = await getAllGradesWithSections();
        const updatedGrade = updatedGrades.find(g => g.id === selectedGrade.id);
        if (updatedGrade) {
          setSelectedGrade(updatedGrade);
        }
      }
    } catch (error: any) {
      toastError(error.message || "Failed to promote student");
    } finally {
      setLoadingPromote(false);
    }
  };

  const handleTargetGradeChange = async (gradeId: string) => {
    setTargetGradeId(gradeId);
    setTargetSectionId("");
    
    if (promotingStudent && targetAcademicYearId) {
      // Load sections for the selected grade in target academic year
      const grades = await getAllGradesWithSectionsForYear(targetAcademicYearId);
      const selectedGrade = grades.find(g => g.id === gradeId);
      setAvailableSections(selectedGrade?.sections || []);
    } else if (transferringStudent) {
      // For transfer, load sections for active academic year
      const activeYearId = academicYears.find(y => y.isActive)?.id;
      if (activeYearId) {
        const grades = await getAllGradesWithSectionsForYear(activeYearId);
        const selectedGrade = grades.find(g => g.id === gradeId);
        setAvailableSections(selectedGrade?.sections || []);
      }
    }
  };

  const handleTargetAcademicYearChange = async (yearId: string) => {
    setTargetAcademicYearId(yearId);
    setTargetGradeId("");
    setTargetSectionId("");
    setAvailableGrades([]);
    setAvailableSections([]);
    
    // Load grades for the selected academic year
    const grades = await getAllGradesWithSectionsForYear(yearId);
    setAvailableGrades(grades);
  };

  const handleUpdateGrade = async () => {
    if (!editingGrade || !editingGrade.name.trim()) {
      toastError("Grade name is required");
      return;
    }

    try {
      await updateGrade(editingGrade.id, editingGrade.name);
      toastSuccess("Grade updated successfully");
      setEditingGrade(null);
      loadGrades();
    } catch (error: any) {
      toastError(error.message || "Failed to update grade");
    }
  };

  const handleDeleteGrade = async () => {
    if (!deletingGrade) return;

    try {
      await deleteGrade(deletingGrade);
      toastSuccess("Grade deleted successfully");
      setDeletingGrade(null);
      loadGrades();
    } catch (error: any) {
      toastError(error.message || "Failed to delete grade");
    }
  };

  const handleUpdateSection = async () => {
    if (!editingSection || !editingSection.section.trim()) {
      toastError("Section name is required");
      return;
    }

    try {
      await updateGradeSection(editingSection.id, editingSection.section);
      toastSuccess("Section updated successfully");
      setEditingSection(null);
      await loadGrades();
      // Reload students if a grade is selected
      if (selectedGrade) {
        await loadGradeStudents(selectedGrade.id);
        // Update selected grade in state
        const updatedGrades = await getAllGradesWithSections();
        const updatedGrade = updatedGrades.find(g => g.id === selectedGrade.id);
        if (updatedGrade) {
          setSelectedGrade(updatedGrade);
        }
      }
    } catch (error: any) {
      toastError(error.message || "Failed to update section");
    }
  };

  const handleDeleteSection = async () => {
    if (!deletingSection) return;

    try {
      await deleteGradeSection(deletingSection);
      toastSuccess("Section deleted successfully");
      setDeletingSection(null);
      await loadGrades();
      // Reload students if a grade is selected
      if (selectedGrade) {
        await loadGradeStudents(selectedGrade.id);
        // Update selected grade in state
        const updatedGrades = await getAllGradesWithSections();
        const updatedGrade = updatedGrades.find(g => g.id === selectedGrade.id);
        if (updatedGrade) {
          setSelectedGrade(updatedGrade);
        }
      }
    } catch (error: any) {
      toastError(error.message || "Failed to delete section");
    }
  };

  const handleCreateGrade = async () => {
    if (!newGradeName.trim()) {
      toastError("Grade name is required");
      return;
    }

    try {
      await createGrade(newGradeName.trim());
      toastSuccess("Grade created successfully");
      setNewGradeName("");
      setShowCreateGradeDialog(false);
      loadGrades();
    } catch (error: any) {
      toastError(error.message || "Failed to create grade");
    }
  };


  const handleCreateAcademicYear = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!formData.year || !formData.startDate || !formData.endDate) {
      toastError("Please fill in all fields");
      return;
    }

    try {
      await createAcademicYear({
        year: formData.year,
        startDate: new Date(formData.startDate),
        endDate: new Date(formData.endDate),
        isActive: false,
      });
      
      toastSuccess("Academic year created successfully");
      setShowForm(false);
      setFormData({ year: "", startDate: "", endDate: "" });
      loadAcademicYears();
    } catch (error: any) {
      toastError(error.message || "Failed to create academic year");
    }
  };

  const handleApproveAndActivate = async (id: string) => {
    try {
      setCheckingStudents(id);
      
      // First check students and fees
      const checkResult = await checkStudentsForYearTransition(id);
      
      if (!checkResult.canActivate) {
        // Show sheet with issues
        setStudentCheckResult(checkResult);
        setCheckingStudents(id); // Keep ID for activation button
        return; // Don't proceed, show sheet
      }

      // All checks passed, proceed with activation
      await setActiveAcademicYear(id);
      toastSuccess("Academic year activated successfully");
      setStudentCheckResult(null);
      setCheckingStudents(null);
      loadAcademicYears();
    } catch (error: any) {
      toastError(error.message || "Failed to activate academic year");
      setCheckingStudents(null);
      
      // If error contains validation info, try to show it
      if (error.message?.includes("students") || error.message?.includes("fees")) {
        try {
          const checkResult = await checkStudentsForYearTransition(id);
          setStudentCheckResult(checkResult);
          setCheckingStudents(id);
        } catch {
          // Ignore if check also fails
        }
      }
    }
  };

  const handleUpdateCurrentYear = async () => {
    const activeYear = academicYears.find(y => y.isActive);
    if (!activeYear) {
      toastError("No active academic year found");
      return;
    }

    if (!currentYearDates.startDate || !currentYearDates.endDate) {
      toastError("Please fill in both start and end dates");
      return;
    }

    const startDate = new Date(currentYearDates.startDate);
    const endDate = new Date(currentYearDates.endDate);

    if (startDate >= endDate) {
      toastError("Start date must be before end date");
      return;
    }

    try {
      setUpdatingYear(true);
      await updateAcademicYear({
        academicYearId: activeYear.id,
        startDate,
        endDate,
      });
      toastSuccess("Academic year dates updated successfully");
      setEditingCurrentYear(false);
      loadAcademicYears();
    } catch (error: any) {
      toastError(error.message || "Failed to update academic year");
    } finally {
      setUpdatingYear(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    
    // Validate all fields are filled
    if (!passwordFormData.currentPassword || !passwordFormData.newPassword || !passwordFormData.confirmPassword) {
      toastError("All password fields are required");
      return;
    }

    // Validate new password and confirm password match
    if (passwordFormData.newPassword !== passwordFormData.confirmPassword) {
      toastError("New password and confirm password do not match");
      return;
    }

    // Validate password length (optional, but good practice)
    if (passwordFormData.newPassword.length < 6) {
      toastError("New password must be at least 6 characters long");
      return;
    }

    try {
      setChangingPassword(true);
      const result = await changePassword(
        passwordFormData.currentPassword,
        passwordFormData.newPassword,
        passwordFormData.confirmPassword
      );

      if (result.ok) {
        toastSuccess("Password changed successfully");
        setPasswordFormData({
          currentPassword: "",
          newPassword: "",
          confirmPassword: "",
        });
      } else {
        toastError(result.message || "Failed to change password");
      }
    } catch (error: any) {
      toastError(error.message || "Failed to change password");
    } finally {
      setChangingPassword(false);
    }
  };

  return (
    <div className="p-6 md:p-8 space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Settings</h1>
        <p className="text-muted-foreground">
          Manage organization settings, academic years, grades, and sections
        </p>
      </div>

      <Tabs defaultValue="academic-years" className="w-full text-sm text-muted-foreground space-y-6">
        <div className="pt-4">
          <TabsList variant="line" className="w-full justify-center gap-6">
            <TabsTrigger value="academic-years" className="gap-2">
              <Calendar className="h-4 w-4" />
              Academic Years
            </TabsTrigger>
            <TabsTrigger value="grades-sections" className="gap-2">
              <GraduationCap className="h-4 w-4" />
              Grades & Sections
            </TabsTrigger>
            <TabsTrigger value="account" className="gap-2">
              <Lock className="h-4 w-4" />
              Account
            </TabsTrigger>
          </TabsList>
        </div>

        <TabsContent value="academic-years" className="space-y-6">
          {/* Current Academic Year Card */}
          {academicYears.find(y => y.isActive) && (
            <Card className="border-green-200 dark:border-green-800 bg-green-50/50 dark:bg-green-950/20">
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle className="flex items-center gap-2">
                      <CheckCircle2 className="h-5 w-5 text-green-600" />
                      Current Academic Year
                    </CardTitle>
                    <CardDescription>
                      {academicYears.find(y => y.isActive)?.year}
                    </CardDescription>
                  </div>
                  {!editingCurrentYear && (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        const activeYear = academicYears.find(y => y.isActive);
                        if (activeYear) {
                          setCurrentYearDates({
                            startDate: format(new Date(activeYear.startDate), "yyyy-MM-dd"),
                            endDate: format(new Date(activeYear.endDate), "yyyy-MM-dd"),
                          });
                          setEditingCurrentYear(true);
                        }
                      }}
                    >
                      <Edit className="h-4 w-4 mr-2" />
                      Edit Dates
                    </Button>
                  )}
                </div>
              </CardHeader>
              <CardContent>
                {editingCurrentYear ? (
                  <div className="space-y-4">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <Label htmlFor="currentStartDate">Start Date</Label>
                        <Input
                          id="currentStartDate"
                          type="date"
                          value={currentYearDates.startDate}
                          onChange={(e) =>
                            setCurrentYearDates({ ...currentYearDates, startDate: e.target.value })
                          }
                        />
                      </div>
                      <div>
                        <Label htmlFor="currentEndDate">End Date</Label>
                        <Input
                          id="currentEndDate"
                          type="date"
                          value={currentYearDates.endDate}
                          onChange={(e) =>
                            setCurrentYearDates({ ...currentYearDates, endDate: e.target.value })
                          }
                        />
                      </div>
                    </div>
                    <div className="flex gap-2">
                      <Button
                        onClick={handleUpdateCurrentYear}
                        disabled={updatingYear}
                      >
                        {updatingYear ? "Saving..." : "Save Changes"}
                      </Button>
                      <Button
                        variant="outline"
                        onClick={() => {
                          setEditingCurrentYear(false);
                          setCurrentYearDates({ startDate: "", endDate: "" });
                        }}
                        disabled={updatingYear}
                      >
                        Cancel
                      </Button>
                    </div>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <Label className="text-xs text-muted-foreground">Start Date</Label>
                      <div className="flex items-center gap-2 mt-1">
                        <Calendar className="h-4 w-4 text-muted-foreground" />
                        <span className="font-medium">
                          {format(new Date(academicYears.find(y => y.isActive)!.startDate), "MMM d, yyyy")}
                        </span>
                      </div>
                    </div>
                    <div>
                      <Label className="text-xs text-muted-foreground">End Date</Label>
                      <div className="flex items-center gap-2 mt-1">
                        <Calendar className="h-4 w-4 text-muted-foreground" />
                        <span className="font-medium">
                          {format(new Date(academicYears.find(y => y.isActive)!.endDate), "MMM d, yyyy")}
                        </span>
                      </div>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          )}

          {/* All Academic Years */}
          <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle>All Academic Years</CardTitle>
              <CardDescription>
                Manage academic years for the school
              </CardDescription>
            </div>
            <Button onClick={() => setShowForm(!showForm)}>
              <Plus className="h-4 w-4 mr-2" />
              Add Academic Year
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          {showForm && (
            <Card className="mb-6 border-dashed">
              <CardHeader>
                <CardTitle className="text-lg">Create New Academic Year</CardTitle>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleCreateAcademicYear} className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div>
                      <Label htmlFor="year">Academic Year</Label>
                      <Input
                        id="year"
                        placeholder="2024-2025"
                        value={formData.year}
                        onChange={(e) =>
                          setFormData({ ...formData, year: e.target.value })
                        }
                      />
                    </div>
                    <div>
                      <Label htmlFor="startDate">Start Date</Label>
                      <Input
                        id="startDate"
                        type="date"
                        value={formData.startDate}
                        onChange={(e) =>
                          setFormData({ ...formData, startDate: e.target.value })
                        }
                      />
                    </div>
                    <div>
                      <Label htmlFor="endDate">End Date</Label>
                      <Input
                        id="endDate"
                        type="date"
                        value={formData.endDate}
                        onChange={(e) =>
                          setFormData({ ...formData, endDate: e.target.value })
                        }
                      />
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <Button type="submit">Create</Button>
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => {
                        setShowForm(false);
                        setFormData({ year: "", startDate: "", endDate: "" });
                      }}
                    >
                      Cancel
                    </Button>
                  </div>
                </form>
              </CardContent>
            </Card>
          )}

          {loading ? (
            <div className="text-center py-8 text-muted-foreground">
              Loading academic years...
            </div>
          ) : academicYears.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              No academic years found. Create one to get started.
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Academic Year</TableHead>
                  <TableHead>Start Date</TableHead>
                  <TableHead>End Date</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {academicYears.map((year) => (
                  <TableRow 
                    key={year.id}
                    className={year.isActive ? "" : "opacity-75"}
                  >
                    <TableCell className="font-medium">
                      <div className="flex items-center gap-2">
                        {year.year}
                        {!year.isActive && (
                          <Badge variant="outline" className="text-xs">
                            Read Only
                          </Badge>
                        )}
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <Calendar className="h-4 w-4 text-muted-foreground" />
                        {format(new Date(year.startDate), "MMM d, yyyy")}
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <Calendar className="h-4 w-4 text-muted-foreground" />
                        {format(new Date(year.endDate), "MMM d, yyyy")}
                      </div>
                    </TableCell>
                    <TableCell>
                      {year.isActive ? (
                        <Badge className="bg-green-500">
                          <CheckCircle2 className="h-3 w-3 mr-1" />
                          Active
                        </Badge>
                      ) : (
                        <Badge variant="outline">
                          <AlertCircle className="h-3 w-3 mr-1" />
                          Inactive
                        </Badge>
                      )}
                    </TableCell>
                    <TableCell className="text-right">
                      {year.isActive ? (
                        <span className="text-sm text-muted-foreground italic">
                          Current active year
                        </span>
                      ) : (
                        <Button
                          variant="default"
                          size="sm"
                          onClick={() => handleApproveAndActivate(year.id)}
                          disabled={checkingStudents === year.id}
                        >
                          {checkingStudents === year.id ? (
                            "Checking..."
                          ) : (
                            <>
                              <CheckCircle2 className="h-4 w-4 mr-1" />
                              Approve & Activate
                            </>
                          )}
                        </Button>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      {/* Student Check Sheet */}
      <Sheet
        open={studentCheckResult !== null}
        onOpenChange={(open) => {
          if (!open) {
            setStudentCheckResult(null);
            setCheckingStudents(null);
          }
        }}
      >
        <SheetContent side="right" className="w-full sm:max-w-2xl overflow-y-auto p-6">
          <SheetHeader className="pb-6">
            <SheetTitle className="text-2xl">Student Enrollment Status</SheetTitle>
            <SheetDescription className="text-base">
              Checking students from {studentCheckResult?.currentYear} for transition to {studentCheckResult?.targetYear}
            </SheetDescription>
          </SheetHeader>

          {studentCheckResult && (
            <div className="space-y-6">
              <div className="grid grid-cols-3 gap-4">
                <div className="p-4 border rounded-lg">
                  <div className="text-sm text-muted-foreground mb-1">Total Students</div>
                  <div className="text-2xl font-bold">{studentCheckResult.totalStudents}</div>
                </div>
                <div className="p-4 border rounded-lg bg-red-50">
                  <div className="text-sm text-muted-foreground mb-1">Need Enrollment</div>
                  <div className="text-2xl font-bold text-red-600">
                    {studentCheckResult.unhandledStudents.length}
                  </div>
                </div>
                <div className="p-4 border rounded-lg bg-orange-50">
                  <div className="text-sm text-muted-foreground mb-1">Outstanding Fees</div>
                  <div className="text-2xl font-bold text-orange-600">
                    {studentCheckResult.studentsWithOutstandingFees?.length || 0}
                  </div>
                </div>
              </div>

              {studentCheckResult.canActivate ? (
                <div className="p-4 bg-green-50 border border-green-200 rounded-lg">
                  <div className="flex items-center gap-2 text-green-700">
                    <CheckCircle2 className="h-5 w-5 flex-shrink-0" />
                    <span className="font-semibold">
                      All students are handled and all fees are cleared! You can activate this academic year.
                    </span>
                  </div>
                </div>
              ) : (
                <div className="space-y-6">
                  {/* Enrollment Issues */}
                  {studentCheckResult.unhandledStudents.length > 0 && (
                    <div className="p-4 bg-red-50 border border-red-200 rounded-lg">
                      <div className="flex items-start gap-2 text-red-700 mb-2">
                        <AlertCircle className="h-5 w-5 flex-shrink-0 mt-0.5" />
                        <div>
                          <span className="font-semibold block mb-1">
                            {studentCheckResult.unhandledStudents.length} student(s) need to be enrolled or marked as transferred/graduated.
                          </span>
                          <p className="text-sm text-red-600">
                            Please enroll these students in {studentCheckResult.targetYear} or update their status to Transferred/Graduated/Inactive.
                          </p>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Outstanding Fees Issues */}
                  {studentCheckResult.studentsWithOutstandingFees && studentCheckResult.studentsWithOutstandingFees.length > 0 && (
                    <div className="p-4 bg-orange-50 border border-orange-200 rounded-lg">
                      <div className="flex items-start gap-2 text-orange-700 mb-2">
                        <AlertCircle className="h-5 w-5 flex-shrink-0 mt-0.5" />
                        <div>
                          <span className="font-semibold block mb-1">
                            {studentCheckResult.studentsWithOutstandingFees.length} student(s) have outstanding fees that need to be cleared.
                          </span>
                          <p className="text-sm text-orange-600">
                            All outstanding fees for {studentCheckResult.currentYear} must be cleared before activating {studentCheckResult.targetYear}.
                          </p>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Students Needing Enrollment */}
                  {studentCheckResult.unhandledStudents.length > 0 && (
                    <div className="space-y-3">
                      <h4 className="font-semibold text-lg">Students Needing Enrollment:</h4>
                      <div className="border rounded-lg overflow-hidden">
                        <div className="overflow-x-auto">
                          <Table>
                            <TableHeader>
                              <TableRow>
                                <TableHead className="px-4">Name</TableHead>
                                <TableHead className="px-4">Email</TableHead>
                                <TableHead className="px-4">Current Grade</TableHead>
                                <TableHead className="px-4">Current Section</TableHead>
                              </TableRow>
                            </TableHeader>
                            <TableBody>
                              {studentCheckResult.unhandledStudents.map((student) => (
                                <TableRow key={student.id}>
                                  <TableCell className="font-medium px-4">{student.name}</TableCell>
                                  <TableCell className="px-4">{student.email}</TableCell>
                                  <TableCell className="px-4">{student.currentGrade}</TableCell>
                                  <TableCell className="px-4">{student.currentSection || "-"}</TableCell>
                                </TableRow>
                              ))}
                            </TableBody>
                          </Table>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Students With Outstanding Fees */}
                  {studentCheckResult.studentsWithOutstandingFees && studentCheckResult.studentsWithOutstandingFees.length > 0 && (
                    <div className="space-y-3">
                      <h4 className="font-semibold text-lg">Students With Outstanding Fees:</h4>
                      <div className="border rounded-lg overflow-hidden">
                        <div className="overflow-x-auto">
                          <Table>
                            <TableHeader>
                              <TableRow>
                                <TableHead className="px-4">Name</TableHead>
                                <TableHead className="px-4">Email</TableHead>
                                <TableHead className="px-4">Current Grade</TableHead>
                                <TableHead className="px-4">Current Section</TableHead>
                                <TableHead className="text-right px-4">Outstanding Amount</TableHead>
                              </TableRow>
                            </TableHeader>
                            <TableBody>
                              {studentCheckResult.studentsWithOutstandingFees.map((student) => (
                                <TableRow key={student.id}>
                                  <TableCell className="font-medium px-4">{student.name}</TableCell>
                                  <TableCell className="px-4">{student.email}</TableCell>
                                  <TableCell className="px-4">{student.currentGrade}</TableCell>
                                  <TableCell className="px-4">{student.currentSection || "-"}</TableCell>
                                  <TableCell className="text-right font-semibold text-orange-600 px-4">
                                    ₹{student.outstandingAmount.toLocaleString("en-IN")}
                                  </TableCell>
                                </TableRow>
                              ))}
                            </TableBody>
                          </Table>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              )}

            </div>
          )}

          <SheetFooter className="pt-6 border-t mt-6 px-0">
            <div className="flex justify-end gap-2 w-full">
              <Button
                variant="outline"
                onClick={() => {
                  setStudentCheckResult(null);
                  setCheckingStudents(null);
                }}
              >
                Cancel
              </Button>
              {studentCheckResult?.canActivate && (
                <Button
                  onClick={async () => {
                    const targetYear = academicYears.find(
                      (y) => y.id === checkingStudents
                    );
                    if (targetYear) {
                      await setActiveAcademicYear(targetYear.id);
                      toastSuccess("Academic year activated successfully");
                      setStudentCheckResult(null);
                      setCheckingStudents(null);
                      loadAcademicYears();
                    }
                  }}
                >
                  <CheckCircle2 className="h-4 w-4 mr-1" />
                  Approve & Activate
                </Button>
              )}
            </div>
          </SheetFooter>
        </SheetContent>
      </Sheet>
        </TabsContent>

        <TabsContent value="grades-sections" className="space-y-6">
          {/* Grades Section */}
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle className="flex items-center gap-2">
                    <GraduationCap className="h-5 w-5" />
                    Grades
                  </CardTitle>
                  <CardDescription>
                    Manage grade names and structure
                  </CardDescription>
                </div>
                <Button onClick={() => setShowCreateGradeDialog(true)}>
                  <Plus className="h-4 w-4 mr-2" />
                  Add Grade
                </Button>
              </div>
            </CardHeader>
            <CardContent>
              {loadingGrades ? (
                <div className="text-center py-8 text-muted-foreground">
                  Loading grades...
                </div>
              ) : grades.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">
                  <GraduationCap className="h-12 w-12 mx-auto mb-4 opacity-50" />
                  <p>No grades found. Create one to get started.</p>
                </div>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="w-[50px]"></TableHead>
                      <TableHead>Grade Name</TableHead>
                      <TableHead>Sections</TableHead>
                      <TableHead className="text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {grades.map((grade) => {
                      const activeAcademicYearId = academicYears.find(y => y.isActive)?.id;
                      const activeYearSections = grade.sections.filter((s: any) => s.academicYear.id === activeAcademicYearId);
                      
                      return (
                        <TableRow 
                          key={grade.id}
                          className="hover:bg-muted/50 cursor-pointer"
                          onClick={() => {
                            setSelectedGrade(grade);
                            loadGradeStudents(grade.id);
                          }}
                        >
                          <TableCell>
                            <BookOpen className="h-4 w-4 text-muted-foreground" />
                          </TableCell>
                          <TableCell className="font-medium">
                            <div className="flex items-center gap-2">
                              {grade.name}
                            </div>
                          </TableCell>
                          <TableCell>
                            <Badge variant="outline">
                              {grade.sections.length} section{grade.sections.length !== 1 ? 's' : ''}
                              {activeYearSections.length > 0 && (
                                <span className="ml-1 text-green-600">
                                  ({activeYearSections.length} active)
                                </span>
                              )}
                            </Badge>
                          </TableCell>
                          <TableCell className="text-right" onClick={(e) => e.stopPropagation()}>
                            <div className="flex justify-end gap-2">
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setEditingGrade({ id: grade.id, name: grade.name });
                                }}
                              >
                                <Edit className="h-4 w-4" />
                              </Button>
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setDeletingGrade(grade.id);
                                }}
                                className="text-red-600 hover:text-red-700 hover:bg-red-50 dark:hover:bg-red-950/20"
                              >
                                <Trash2 className="h-4 w-4" />
                              </Button>
                            </div>
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="account" className="space-y-6">
          <Card>
            <CardHeader>
              <div>
                <CardTitle className="flex items-center gap-2">
                  <Lock className="h-5 w-5" />
                  Change Password
                </CardTitle>
                <CardDescription>
                  Update your account password. Make sure to use a strong password.
                </CardDescription>
              </div>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleChangePassword} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="currentPassword">Current Password</Label>
                  <Input
                    id="currentPassword"
                    type="password"
                    value={passwordFormData.currentPassword}
                    onChange={(e) =>
                      setPasswordFormData({
                        ...passwordFormData,
                        currentPassword: e.target.value,
                      })
                    }
                    placeholder="Enter your current password"
                    disabled={changingPassword}
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="newPassword">New Password</Label>
                  <Input
                    id="newPassword"
                    type="password"
                    value={passwordFormData.newPassword}
                    onChange={(e) =>
                      setPasswordFormData({
                        ...passwordFormData,
                        newPassword: e.target.value,
                      })
                    }
                    placeholder="Enter your new password"
                    disabled={changingPassword}
                    required
                    minLength={6}
                  />
                  <p className="text-xs text-muted-foreground">
                    Password must be at least 6 characters long
                  </p>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="confirmPassword">Confirm New Password</Label>
                  <Input
                    id="confirmPassword"
                    type="password"
                    value={passwordFormData.confirmPassword}
                    onChange={(e) =>
                      setPasswordFormData({
                        ...passwordFormData,
                        confirmPassword: e.target.value,
                      })
                    }
                    placeholder="Confirm your new password"
                    disabled={changingPassword}
                    required
                    minLength={6}
                  />
                </div>
                <div className="flex gap-2 pt-4">
                  <Button type="submit" disabled={changingPassword}>
                    {changingPassword ? (
                      <>
                        <AlertCircle className="h-4 w-4 mr-2 animate-spin" />
                        Changing Password...
                      </>
                    ) : (
                      <>
                        <Lock className="h-4 w-4 mr-2" />
                        Change Password
                      </>
                    )}
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => {
                      setPasswordFormData({
                        currentPassword: "",
                        newPassword: "",
                        confirmPassword: "",
                      });
                    }}
                    disabled={changingPassword}
                  >
                    Clear
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Student Check Sheet */}
      <Dialog open={editingGrade !== null} onOpenChange={(open) => !open && setEditingGrade(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit Grade</DialogTitle>
            <DialogDescription>Update the grade name</DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label>Grade Name</Label>
              <p className="text-xs text-muted-foreground">
                Format: Use ordinal numbers like "10th Grade", "11th Grade", "12th Grade" (not "Grade 11")
              </p>
              <Input
                value={editingGrade?.name || ""}
                onChange={(e) =>
                  setEditingGrade(
                    editingGrade
                      ? { ...editingGrade, name: e.target.value }
                      : null
                  )
                }
                placeholder="e.g., 10th Grade"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditingGrade(null)}>
              Cancel
            </Button>
            <Button onClick={handleUpdateGrade}>Save Changes</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Grade Dialog */}
      <Dialog open={deletingGrade !== null} onOpenChange={(open) => !open && setDeletingGrade(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete Grade</DialogTitle>
            <DialogDescription>
              Are you sure you want to delete this grade? This action cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeletingGrade(null)}>
              Cancel
            </Button>
            <Button variant="destructive" onClick={handleDeleteGrade}>
              Delete
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Edit Section Dialog */}
      <Dialog open={editingSection !== null} onOpenChange={(open) => !open && setEditingSection(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit Section</DialogTitle>
            <DialogDescription>Update the section name</DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label>Section Name</Label>
              <Input
                value={editingSection?.section || ""}
                onChange={(e) =>
                  setEditingSection(
                    editingSection
                      ? { ...editingSection, section: e.target.value }
                      : null
                  )
                }
                placeholder="e.g., A, B, C"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditingSection(null)}>
              Cancel
            </Button>
            <Button onClick={handleUpdateSection}>Save Changes</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Section Dialog */}
      <Dialog open={deletingSection !== null} onOpenChange={(open) => !open && setDeletingSection(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete Section</DialogTitle>
            <DialogDescription>
              Are you sure you want to delete this section? This action cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeletingSection(null)}>
              Cancel
            </Button>
            <Button variant="destructive" onClick={handleDeleteSection}>
              Delete
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Create Grade Dialog */}
      <Dialog open={showCreateGradeDialog} onOpenChange={(open) => {
        setShowCreateGradeDialog(open);
        if (!open) setNewGradeName("");
      }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Create New Grade</DialogTitle>
            <DialogDescription>Add a new grade to the system</DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label>Grade Name</Label>
              <p className="text-xs text-muted-foreground">
                Format: Use ordinal numbers like "10th Grade", "11th Grade", "12th Grade" (not "Grade 11")
              </p>
              <Input
                value={newGradeName}
                onChange={(e) => setNewGradeName(e.target.value)}
                placeholder="e.g., 10th Grade"
                onKeyDown={(e) => {
                  if (e.key === "Enter" && newGradeName.trim()) {
                    e.preventDefault();
                    handleCreateGrade();
                  }
                }}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => {
              setShowCreateGradeDialog(false);
              setNewGradeName("");
            }}>
              Cancel
            </Button>
            <Button onClick={handleCreateGrade} disabled={!newGradeName.trim()}>
              Create Grade
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Grade Details Sheet */}
      <Sheet open={selectedGrade !== null} onOpenChange={(open) => {
        if (!open) {
          setSelectedGrade(null);
          setGradeStudents([]);
          setExpandedSections(new Set());
          setExpandedSectionStudents(new Set());
        }
      }}>
        <SheetContent className="w-full sm:max-w-3xl overflow-y-auto p-6">
          {selectedGrade && (
            <>
              <SheetHeader className="pb-6 border-b">
                <SheetTitle className="flex items-center gap-2 text-2xl">
                  <BookOpen className="h-6 w-6" />
                  {selectedGrade.name}
                </SheetTitle>
                <SheetDescription className="text-base mt-2">
                  Manage sections and students for this grade
                </SheetDescription>
              </SheetHeader>

              <div className="mt-6 space-y-8">
                {/* Sections by Academic Year */}
                <div className="space-y-5">
                  <div className="flex items-center justify-between">
                    <h3 className="text-lg font-semibold">Sections</h3>
                    <Badge variant="outline" className="text-sm">
                      {selectedGrade.sections.length} total
                    </Badge>
                  </div>

                  {selectedGrade.sections.length === 0 ? (
                    <div className="text-center py-12 text-muted-foreground border rounded-lg bg-muted/20">
                      <GraduationCap className="h-12 w-12 mx-auto mb-3 opacity-50" />
                      <p className="text-sm">No sections found for this grade</p>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      {Object.entries(
                        selectedGrade.sections.reduce((acc: any, section: any) => {
                          const year = section.academicYear.year;
                          if (!acc[year]) acc[year] = [];
                          acc[year].push(section);
                          return acc;
                        }, {})
                      ).map(([year, sections]: [string, any]) => {
                        const activeAcademicYearId = academicYears.find(y => y.isActive)?.id;
                        const isActiveYear = sections[0]?.academicYear.id === activeAcademicYearId;
                        
                        return (
                          <div key={year} className="border rounded-lg bg-card">
                            <div className="p-4 border-b bg-muted/30">
                              <div className="flex items-center justify-between">
                                <div className="flex items-center gap-2">
                                  <Calendar className="h-4 w-4 text-muted-foreground" />
                                  <span className="font-semibold">{year}</span>
                                  {isActiveYear && (
                                    <Badge className="bg-green-500 text-xs ml-2">
                                      Active
                                    </Badge>
                                  )}
                                  {!isActiveYear && (
                                    <Badge variant="outline" className="text-xs ml-2">
                                      Read Only
                                    </Badge>
                                  )}
                                </div>
                                <Badge variant="outline" className="text-xs">
                                  {sections.length} section{sections.length !== 1 ? 's' : ''}
                                </Badge>
                              </div>
                            </div>
                            <div className="p-4 space-y-3">
                              {sections.map((section: any) => {
                                const sectionStudents = gradeStudents.filter(
                                  (s: any) => s.sectionId === section.id
                                );
                                const isSectionExpanded = expandedSectionStudents.has(section.id);
                                
                                return (
                                  <div
                                    key={section.id}
                                    className={`border rounded-lg transition-colors ${
                                      isActiveYear ? "bg-background hover:bg-muted/50" : "bg-muted/20 opacity-75"
                                    }`}
                                  >
                                    <div className="p-3 flex items-center justify-between">
                                      <div className="flex items-center gap-3 flex-1">
                                        <Button
                                          variant="ghost"
                                          size="sm"
                                          className="h-8 w-8 p-0"
                                          onClick={() => toggleSectionStudents(section.id, selectedGrade.id, section.section)}
                                        >
                                          {isSectionExpanded ? (
                                            <ChevronDownIcon className="h-4 w-4" />
                                          ) : (
                                            <ChevronRightIcon className="h-4 w-4" />
                                          )}
                                        </Button>
                                        <div className="flex items-center gap-2">
                                          <span className="font-medium text-base">{section.section}</span>
                                          <Badge variant="outline" className="text-xs">
                                            {sectionStudents.length} student{sectionStudents.length !== 1 ? 's' : ''}
                                          </Badge>
                                        </div>
                                      </div>
                                      {isActiveYear && (
                                        <div className="flex gap-1">
                                          <Button
                                            variant="ghost"
                                            size="sm"
                                            className="h-8 w-8 p-0"
                                            onClick={() => setEditingSection({
                                              id: section.id,
                                              section: section.section,
                                            })}
                                          >
                                            <Edit className="h-4 w-4" />
                                          </Button>
                                          <Button
                                            variant="ghost"
                                            size="sm"
                                            className="h-8 w-8 p-0 text-red-600 hover:text-red-700 hover:bg-red-50 dark:hover:bg-red-950/20"
                                            onClick={() => setDeletingSection(section.id)}
                                          >
                                            <Trash2 className="h-4 w-4" />
                                          </Button>
                                        </div>
                                      )}
                                    </div>
                                    
                                    {isSectionExpanded && (
                                      <div className="px-3 pb-3 border-t pt-3 bg-muted/20">
                                        {loadingGradeStudents ? (
                                          <div className="text-center py-6 text-sm text-muted-foreground">
                                            Loading students...
                                          </div>
                                        ) : sectionStudents.length === 0 ? (
                                          <div className="text-center py-6 text-sm text-muted-foreground">
                                            No students in this section
                                          </div>
                                        ) : (
                                          <div className="space-y-2">
                                            <div className="text-xs font-semibold text-muted-foreground mb-3 px-1">
                                              Students ({sectionStudents.length})
                                            </div>
                                            <div className="space-y-2 max-h-64 overflow-y-auto">
                                              {sectionStudents.map((student: any) => (
                                                <div
                                                  key={student.id}
                                                  className="flex items-center justify-between p-3 rounded-md bg-background border hover:bg-muted/50"
                                                >
                                                  <div className="flex items-center gap-3">
                                                    <div className="h-8 w-8 rounded-full bg-primary/10 flex items-center justify-center">
                                                      <Users className="h-4 w-4 text-primary" />
                                                    </div>
                                                    <div>
                                                      <div className="font-medium text-sm">{student.displayName}</div>
                                                      {student.rollNumber && (
                                                        <div className="text-xs text-muted-foreground">
                                                          Roll No: {student.rollNumber}
                                                        </div>
                                                      )}
                                                    </div>
                                                  </div>
                                                  {isActiveYear && (
                                                    <div className="flex gap-2">
                                                      <Button
                                                        variant="outline"
                                                        size="sm"
                                                        className="h-8 px-3 text-xs"
                                                        onClick={() => {
                                                          setTransferringStudent({
                                                            enrollmentId: student.enrollmentId,
                                                            studentName: student.displayName,
                                                          });
                                                          const activeYearId = academicYears.find(y => y.isActive)?.id;
                                                          if (activeYearId) {
                                                            getAllGradesWithSectionsForYear(activeYearId).then(grades => {
                                                              setAvailableGrades(grades);
                                                            });
                                                          }
                                                        }}
                                                      >
                                                        <ArrowRight className="h-3 w-3 mr-1" />
                                                        Transfer
                                                      </Button>
                                                      <Button
                                                        variant="outline"
                                                        size="sm"
                                                        className="h-8 px-3 text-xs"
                                                        onClick={() => {
                                                          setPromotingStudent({
                                                            enrollmentId: student.enrollmentId,
                                                            studentId: student.id,
                                                            studentName: student.displayName,
                                                          });
                                                          getAllAcademicYears().then(years => {
                                                            // Will be used in dialog
                                                          });
                                                        }}
                                                      >
                                                        <ArrowUpRight className="h-3 w-3 mr-1" />
                                                        Promote
                                                      </Button>
                                                    </div>
                                                  )}
                                                </div>
                                              ))}
                                            </div>
                                          </div>
                                        )}
                                      </div>
                                    )}
                                  </div>
                                );
                              })}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>

                {/* All Students in Grade */}
                <div className="space-y-4 pt-4 border-t">
                  <div className="flex items-center justify-between">
                    <h3 className="text-lg font-semibold flex items-center gap-2">
                      <Users className="h-5 w-5" />
                      All Students
                    </h3>
                    <Badge variant="outline" className="text-sm">
                      {gradeStudents.length} total
                    </Badge>
                  </div>
                  
                  {loadingGradeStudents ? (
                    <div className="text-center py-12 text-muted-foreground border rounded-lg bg-muted/20">
                      <Users className="h-12 w-12 mx-auto mb-3 opacity-50" />
                      <p className="text-sm">Loading students...</p>
                    </div>
                  ) : gradeStudents.length === 0 ? (
                    <div className="text-center py-12 text-muted-foreground border rounded-lg bg-muted/20">
                      <Users className="h-12 w-12 mx-auto mb-3 opacity-50" />
                      <p className="text-sm">No students enrolled in this grade for the active academic year</p>
                    </div>
                  ) : (
                    <div className="space-y-2 max-h-96 overflow-y-auto">
                      {gradeStudents.map((student: any) => {
                        const activeAcademicYearId = academicYears.find(y => y.isActive)?.id;
                        return (
                          <div
                            key={student.id}
                            className="flex items-center justify-between p-4 rounded-lg border bg-card hover:bg-muted/50 transition-colors"
                          >
                            <div className="flex items-center gap-3">
                              <div className="h-10 w-10 rounded-full bg-primary/10 flex items-center justify-center">
                                <Users className="h-5 w-5 text-primary" />
                              </div>
                              <div>
                                <div className="font-medium">{student.displayName}</div>
                                <div className="text-xs text-muted-foreground">{student.email}</div>
                              </div>
                            </div>
                            <div className="flex items-center gap-3">
                              <Badge variant="outline">
                                {student.section}
                              </Badge>
                              {student.rollNumber && (
                                <Badge variant="outline">
                                  Roll: {student.rollNumber}
                                </Badge>
                              )}
                              {activeAcademicYearId && (
                                <div className="flex gap-2 ml-2">
                                  <Button
                                    variant="outline"
                                    size="sm"
                                    className="h-8 px-3 text-xs"
                                    onClick={() => {
                                      setTransferringStudent({
                                        enrollmentId: student.enrollmentId,
                                        studentName: student.displayName,
                                      });
                                      if (activeAcademicYearId) {
                                        getAllGradesWithSectionsForYear(activeAcademicYearId).then(grades => {
                                          setAvailableGrades(grades);
                                        });
                                      }
                                    }}
                                  >
                                    <ArrowRight className="h-3 w-3 mr-1" />
                                    Transfer
                                  </Button>
                                  <Button
                                    variant="outline"
                                    size="sm"
                                    className="h-8 px-3 text-xs"
                                    onClick={() => {
                                      setPromotingStudent({
                                        enrollmentId: student.enrollmentId,
                                        studentId: student.id,
                                        studentName: student.displayName,
                                      });
                                      getAllAcademicYears().then(years => {
                                        // Will be used in dialog
                                      });
                                    }}
                                  >
                                    <ArrowUpRight className="h-3 w-3 mr-1" />
                                    Promote
                                  </Button>
                                </div>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>
            </>
          )}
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

      {/* Promote Student Dialog */}
      <Dialog open={promotingStudent !== null} onOpenChange={(open) => {
        if (!open) {
          setPromotingStudent(null);
          setTargetAcademicYearId("");
          setTargetGradeId("");
          setTargetSectionId("");
          setAvailableGrades([]);
          setAvailableSections([]);
        }
      }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Promote Student</DialogTitle>
            <DialogDescription>
              Promote {promotingStudent?.studentName} to a different grade/section in a new academic year
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label>Target Academic Year</Label>
              <Select value={targetAcademicYearId} onValueChange={handleTargetAcademicYearChange}>
                <SelectTrigger>
                  <SelectValue placeholder="Select academic year" />
                </SelectTrigger>
                <SelectContent>
                  {academicYears
                    .filter(y => y.id !== academicYears.find(ay => ay.isActive)?.id)
                    .map((year) => (
                      <SelectItem key={year.id} value={year.id}>
                        {year.year}
                      </SelectItem>
                    ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Target Grade</Label>
              <Select 
                value={targetGradeId} 
                onValueChange={handleTargetGradeChange}
                disabled={!targetAcademicYearId}
              >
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
              setPromotingStudent(null);
              setTargetAcademicYearId("");
              setTargetGradeId("");
              setTargetSectionId("");
              setAvailableGrades([]);
              setAvailableSections([]);
            }}>
              Cancel
            </Button>
            <Button onClick={handlePromoteStudent} disabled={!targetAcademicYearId || !targetGradeId || !targetSectionId || loadingPromote}>
              {loadingPromote ? "Promoting..." : "Promote"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

