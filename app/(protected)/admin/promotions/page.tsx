"use client";

import React, { useState, useEffect } from "react";
import { motion } from "framer-motion";
import {
  GraduationCap,
  Users,
  ArrowRight,
  CheckCircle2,
  Loader2,
  Search,
  Calendar,
  History,
  AlertCircle,
  Plus,
  X,
} from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { toastSuccess, toastError } from "@/lib/toast-helpers";
import { createMultipleGradeSections } from "@/features/admin/grades/mutations/create-grade-section";
import { createGrade } from "@/features/admin/grades/mutations/create-grade";
import { getActiveAcademicYear } from "@/features/admin/academic-year/queries/get-active-academic-year";
import { getAllAcademicYears } from "@/features/admin/academic-year/queries/get-all-academic-years";
import { getGradesWithSectionsForCurrentYear } from "@/features/admin/promotions/queries/get-grades-with-sections-for-current-year";
import { getStudentsForPromotion } from "@/features/admin/promotions/queries/get-students-for-promotion";
import { getAllGradesWithSectionsForYear } from "@/features/admin/promotions/queries/get-all-grades-with-sections-for-year";
import { getPromotionHistory } from "@/features/admin/promotions/queries/get-promotion-history";
import { promoteStudents } from "@/features/admin/promotions/mutations/promote-students";

type Student = Awaited<ReturnType<typeof getStudentsForPromotion>>[0];
type AcademicYear = Awaited<ReturnType<typeof getAllAcademicYears>>[0];
type Grade = Awaited<ReturnType<typeof getGradesWithSectionsForCurrentYear>>[0];
type TargetGrade = Awaited<ReturnType<typeof getAllGradesWithSectionsForYear>>[0];
type PromotionHistory = Awaited<ReturnType<typeof getPromotionHistory>>;

export default function PromotionsPage() {
  const [currentYear, setCurrentYear] = useState<AcademicYear | null>(null);
  const [academicYears, setAcademicYears] = useState<AcademicYear[]>([]);
  const [targetYearId, setTargetYearId] = useState<string>("");
  const [grades, setGrades] = useState<Grade[]>([]);
  const [selectedGradeId, setSelectedGradeId] = useState<string>("");
  const [selectedSection, setSelectedSection] = useState<string>("");
  const [students, setStudents] = useState<Student[]>([]);
  const [selectedStudents, setSelectedStudents] = useState<Set<string>>(new Set());
  const [targetGrades, setTargetGrades] = useState<TargetGrade[]>([]);
  const [targetGradeId, setTargetGradeId] = useState<string>("");
  const [targetSectionId, setTargetSectionId] = useState<string>("");
  const [notes, setNotes] = useState<string>("");
  const [promotionHistory, setPromotionHistory] = useState<PromotionHistory>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isPromoting, setIsPromoting] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [showCreateSectionDialog, setShowCreateSectionDialog] = useState(false);
  const [showCreateGradeDialog, setShowCreateGradeDialog] = useState(false);
  const [sectionInputs, setSectionInputs] = useState<string[]>([""]);
  const [newGradeName, setNewGradeName] = useState("");
  const [isCreatingSections, setIsCreatingSections] = useState(false);
  const [isCreatingGrade, setIsCreatingGrade] = useState(false);

  useEffect(() => {
    loadData();
  }, []);

  useEffect(() => {
    if (targetYearId) {
      loadTargetGrades();
    }
  }, [targetYearId]);

  useEffect(() => {
    if (selectedGradeId) {
      loadStudents();
    } else {
      setStudents([]);
      setSelectedStudents(new Set());
    }
  }, [selectedGradeId, selectedSection]);

  const handleSectionChange = (value: string) => {
    if (value === "all") {
      setSelectedSection("");
    } else {
      setSelectedSection(value);
    }
  };

  const loadData = async () => {
    try {
      setIsLoading(true);
      const [currentYearData, yearsData, gradesData, historyData] = await Promise.all([
        getActiveAcademicYear(),
        getAllAcademicYears(),
        getGradesWithSectionsForCurrentYear(),
        getPromotionHistory(),
      ]);
      setCurrentYear(currentYearData);
      setAcademicYears(yearsData);
      setGrades(gradesData);
      setPromotionHistory(historyData);
      
      // Set default target year to next year if available
      const nextYear = yearsData.find(
        (y) => new Date(y.startDate) > new Date(currentYearData.startDate)
      );
      if (nextYear) {
        setTargetYearId(nextYear.id);
      }
    } catch (error: any) {
      toastError(error.message || "Failed to load data");
    } finally {
      setIsLoading(false);
    }
  };

  const loadTargetGrades = async () => {
    if (!targetYearId) return;
    try {
      const targetGradesData = await getAllGradesWithSectionsForYear(targetYearId);
      setTargetGrades(targetGradesData);
    } catch (error: any) {
      toastError(error.message || "Failed to load target grades");
    }
  };

  const loadStudents = async () => {
    if (!selectedGradeId) return;
    try {
      const studentsData = await getStudentsForPromotion(
        selectedGradeId,
        selectedSection || undefined
      );
      setStudents(studentsData);
      setSelectedStudents(new Set());
    } catch (error: any) {
      toastError(error.message || "Failed to load students");
    }
  };

  const handleSelectAll = () => {
    if (selectedStudents.size === students.length) {
      setSelectedStudents(new Set());
    } else {
      setSelectedStudents(new Set(students.map((s) => s.id)));
    }
  };

  const handleSelectStudent = (studentId: string) => {
    const newSelected = new Set(selectedStudents);
    if (newSelected.has(studentId)) {
      newSelected.delete(studentId);
    } else {
      newSelected.add(studentId);
    }
    setSelectedStudents(newSelected);
  };

  const handleAddSectionInput = () => {
    setSectionInputs([...sectionInputs, ""]);
  };

  const handleRemoveSectionInput = (index: number) => {
    setSectionInputs(sectionInputs.filter((_, i) => i !== index));
  };

  const handleSectionInputChange = (index: number, value: string) => {
    const newInputs = [...sectionInputs];
    newInputs[index] = value;
    setSectionInputs(newInputs);
  };

  const handleCreateGrade = async () => {
    if (!newGradeName.trim()) {
      toastError("Please enter a grade name");
      return;
    }

    if (!targetYearId) {
      toastError("Please select target academic year first");
      return;
    }

    try {
      setIsCreatingGrade(true);
      const newGrade = await createGrade(newGradeName.trim());
      toastSuccess(`Grade "${newGrade.name}" created successfully`);
      
      // Reload target grades
      await loadTargetGrades();
      setShowCreateGradeDialog(false);
      setNewGradeName("");
      
      // Auto-select the newly created grade
      setTargetGradeId(newGrade.id);
    } catch (error: any) {
      toastError(error.message || "Failed to create grade");
    } finally {
      setIsCreatingGrade(false);
    }
  };

  const handleCreateSections = async () => {
    if (!targetGradeId || !targetYearId) {
      toastError("Please select target grade and academic year");
      return;
    }

    const validSections = sectionInputs
      .map((s) => s.trim())
      .filter((s) => s.length > 0);

    if (validSections.length === 0) {
      toastError("Please enter at least one section name");
      return;
    }

    try {
      setIsCreatingSections(true);
      const result = await createMultipleGradeSections(
        targetGradeId,
        targetYearId,
        validSections
      );

      if (result.created.length > 0) {
        toastSuccess(
          `Successfully created ${result.created.length} section(s): ${result.created.map((s) => s.section).join(", ")}`
        );
      }

      if (result.skipped.length > 0) {
        toast.warning(
          `Skipped ${result.skipped.length} existing section(s): ${result.skipped.join(", ")}`
        );
      }

      // Reload target grades
      await loadTargetGrades();
      setShowCreateSectionDialog(false);
      setSectionInputs([""]);
    } catch (error: any) {
      toastError(error.message || "Failed to create sections");
    } finally {
      setIsCreatingSections(false);
    }
  };

  const handlePromote = async () => {
    if (!targetYearId || !targetGradeId || !targetSectionId) {
      toastError("Please select target academic year, grade, and section");
      return;
    }

    if (selectedStudents.size === 0) {
      toastError("Please select at least one student to promote");
      return;
    }

    try {
      setIsPromoting(true);
      const promotions = Array.from(selectedStudents).map((studentId) => {
        const student = students.find((s) => s.id === studentId);
        if (!student) throw new Error(`Student ${studentId} not found`);
        return {
          studentId,
          fromEnrollmentId: student.enrollmentId,
          toGradeId: targetGradeId,
          toGradeSectionId: targetSectionId,
          toAcademicYearId: targetYearId,
          notes: notes || undefined,
        };
      });

      const results = await promoteStudents(promotions);
      toastSuccess(`Successfully promoted ${results.length} student(s)`);
      
      // Reset form
      setSelectedStudents(new Set());
      setNotes("");
      setSelectedGradeId("");
      setSelectedSection("");
      setTargetGradeId("");
      setTargetSectionId("");
      
      // Reload data
      await loadData();
      await loadStudents();
    } catch (error: any) {
      toastError(error.message || "Failed to promote students");
    } finally {
      setIsPromoting(false);
    }
  };

  const filteredStudents = students.filter((student) => {
    if (!searchQuery) return true;
    const query = searchQuery.toLowerCase();
    return (
      student.firstName.toLowerCase().includes(query) ||
      student.lastName.toLowerCase().includes(query) ||
      student.displayName.toLowerCase().includes(query) ||
      student.email.toLowerCase().includes(query) ||
      student.rollNumber?.toLowerCase().includes(query)
    );
  });

  const selectedGrade = grades.find((g) => g.id === selectedGradeId);
  const selectedTargetGrade = targetGrades.find((g) => g.id === targetGradeId);
  const targetYear = academicYears.find((y) => y.id === targetYearId);

  if (isLoading) {
    return (
      <div className="min-h-screen bg-muted/5 dark:bg-background flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-muted-foreground" />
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
          className="flex flex-col md:flex-row md:items-center justify-between gap-4"
        >
          <div>
            <h1 className="text-2xl font-bold tracking-tight">Student Promotions</h1>
            <p className="text-sm text-muted-foreground mt-1">
              Promote students to the next grade for a new academic year
            </p>
          </div>
        </motion.div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Left Column - Source Selection */}
          <div className="lg:col-span-2 space-y-6">
            {/* Current Academic Year Info */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Calendar className="h-5 w-5" />
                  Academic Year Information
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <Label>Current Academic Year</Label>
                  <div className="mt-1 p-3 bg-muted rounded-md">
                    <div className="font-medium">{currentYear?.year}</div>
                    <div className="text-sm text-muted-foreground">
                      {currentYear?.startDate && new Date(currentYear.startDate).toLocaleDateString()} -{" "}
                      {currentYear?.endDate && new Date(currentYear.endDate).toLocaleDateString()}
                    </div>
                  </div>
                </div>
                <div>
                  <Label>Target Academic Year *</Label>
                  <Select value={targetYearId} onValueChange={setTargetYearId}>
                    <SelectTrigger className="mt-1">
                      <SelectValue placeholder="Select target academic year" />
                    </SelectTrigger>
                    <SelectContent>
                      {academicYears.map((year) => (
                        <SelectItem key={year.id} value={year.id}>
                          {year.year}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </CardContent>
            </Card>

            {/* Source Grade/Section Selection */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <GraduationCap className="h-5 w-5" />
                  Select Source Grade & Section
                </CardTitle>
                <CardDescription>
                  Choose the grade and section from the current academic year
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <Label>Grade *</Label>
                  <Select value={selectedGradeId} onValueChange={(value) => {
                    setSelectedGradeId(value);
                    setSelectedSection("");
                  }}>
                    <SelectTrigger className="mt-1">
                      <SelectValue placeholder="Select grade" />
                    </SelectTrigger>
                    <SelectContent>
                      {grades.map((grade) => (
                        <SelectItem key={grade.id} value={grade.id}>
                          {grade.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                {selectedGrade && (
                  <div>
                    <Label>Section (Optional)</Label>
                    <Select 
                      value={selectedSection || "all"} 
                      onValueChange={handleSectionChange}
                    >
                      <SelectTrigger className="mt-1">
                        <SelectValue placeholder="All sections" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">All Sections</SelectItem>
                        {selectedGrade.sections.map((section) => (
                          <SelectItem key={section.id} value={section.section}>
                            {section.section}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Student Selection */}
            {students.length > 0 && (
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Users className="h-5 w-5" />
                      Select Students to Promote
                    </div>
                    <Badge variant="outline">
                      {selectedStudents.size} selected
                    </Badge>
                  </CardTitle>
                  <CardDescription>
                    {selectedGrade?.name} {selectedSection ? `Section ${selectedSection}` : ""}
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="flex items-center gap-2">
                    <Input
                      placeholder="Search students..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className="flex-1"
                    />
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={handleSelectAll}
                    >
                      {selectedStudents.size === students.length ? "Deselect All" : "Select All"}
                    </Button>
                  </div>
                  <div className="border rounded-md max-h-[400px] overflow-auto">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead className="w-12">
                            <Checkbox
                              checked={selectedStudents.size === students.length && students.length > 0}
                              onCheckedChange={handleSelectAll}
                            />
                          </TableHead>
                          <TableHead>Roll No.</TableHead>
                          <TableHead>Name</TableHead>
                          <TableHead>Email</TableHead>
                          <TableHead>Current Grade</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {filteredStudents.map((student) => (
                          <TableRow key={student.id}>
                            <TableCell>
                              <Checkbox
                                checked={selectedStudents.has(student.id)}
                                onCheckedChange={() => handleSelectStudent(student.id)}
                              />
                            </TableCell>
                            <TableCell>{student.rollNumber || "-"}</TableCell>
                            <TableCell className="font-medium">
                              {student.displayName}
                            </TableCell>
                            <TableCell className="text-muted-foreground">
                              {student.email}
                            </TableCell>
                            <TableCell>
                              {student.currentGrade} {student.currentSection && `(${student.currentSection})`}
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Target Grade/Section Selection */}
            {selectedStudents.size > 0 && targetYearId && (
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <ArrowRight className="h-5 w-5" />
                    Select Target Grade & Section
                  </CardTitle>
                  <CardDescription>
                    Choose where to promote {selectedStudents.size} selected student(s)
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div>
                    <Label>Target Grade *</Label>
                    <div className="flex gap-2 mt-1">
                      <Select 
                        value={targetGradeId} 
                        onValueChange={(value) => {
                          setTargetGradeId(value);
                          setTargetSectionId("");
                        }}
                        className="flex-1"
                      >
                        <SelectTrigger>
                          <SelectValue placeholder="Select target grade" />
                        </SelectTrigger>
                        <SelectContent>
                          {targetGrades.map((grade) => (
                            <SelectItem key={grade.id} value={grade.id}>
                              {grade.name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <Button
                        variant="outline"
                        size="icon"
                        onClick={() => setShowCreateGradeDialog(true)}
                        title="Create Grade"
                      >
                        <Plus className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                  {selectedTargetGrade && (
                    <div>
                      <Label>Target Section *</Label>
                      <div className="flex gap-2 mt-1">
                        {selectedTargetGrade.sections.length === 0 ? (
                          <div className="flex-1 p-3 border border-amber-200 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/20 rounded-md">
                            <p className="text-sm text-amber-800 dark:text-amber-200">
                              <AlertCircle className="h-4 w-4 inline mr-1" />
                              No sections available
                            </p>
                          </div>
                        ) : (
                          <Select 
                            value={targetSectionId} 
                            onValueChange={setTargetSectionId}
                            className="flex-1"
                          >
                            <SelectTrigger>
                              <SelectValue placeholder="Select target section" />
                            </SelectTrigger>
                            <SelectContent>
                              {selectedTargetGrade.sections.map((section) => (
                                <SelectItem key={section.id} value={section.id}>
                                  {section.section}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        )}
                        <Button
                          variant="outline"
                          size="icon"
                          onClick={() => setShowCreateSectionDialog(true)}
                          title="Create Section"
                        >
                          <Plus className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                  )}
                  <div>
                    <Label>Notes (Optional)</Label>
                    <Textarea
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                      placeholder="Add any notes about this promotion..."
                      className="mt-1"
                      rows={3}
                    />
                  </div>
                  <Button
                    onClick={handlePromote}
                    disabled={isPromoting || !targetGradeId || !targetSectionId}
                    className="w-full"
                    size="lg"
                  >
                    {isPromoting ? (
                      <>
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        Promoting...
                      </>
                    ) : (
                      <>
                        <CheckCircle2 className="mr-2 h-4 w-4" />
                        Promote {selectedStudents.size} Student(s)
                      </>
                    )}
                  </Button>
                </CardContent>
              </Card>
            )}
          </div>

          {/* Right Column - Promotion History */}
          <div className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <History className="h-5 w-5" />
                  Recent Promotions
                </CardTitle>
                <CardDescription>
                  Last 100 promotion records
                </CardDescription>
              </CardHeader>
              <CardContent>
                {promotionHistory.length === 0 ? (
                  <div className="text-center py-8 text-muted-foreground">
                    <AlertCircle className="h-8 w-8 mx-auto mb-2 opacity-50" />
                    <p>No promotion history yet</p>
                  </div>
                ) : (
                  <div className="space-y-4 max-h-[800px] overflow-auto">
                    {promotionHistory.map((promotion) => (
                      <div
                        key={promotion.id}
                        className="p-4 border rounded-md space-y-2"
                      >
                        <div className="flex items-start justify-between">
                          <div className="font-medium">{promotion.student.name}</div>
                          <Badge variant="outline" className="text-xs">
                            {new Date(promotion.promotedAt).toLocaleDateString()}
                          </Badge>
                        </div>
                        <div className="flex items-center gap-2 text-sm text-muted-foreground">
                          <span>
                            {promotion.from.grade} {promotion.from.section && `(${promotion.from.section})`}
                          </span>
                          <ArrowRight className="h-3 w-3" />
                          <span>
                            {promotion.to.grade} {promotion.to.section && `(${promotion.to.section})`}
                          </span>
                        </div>
                        <div className="text-xs text-muted-foreground">
                          {promotion.from.academicYear} → {promotion.to.academicYear}
                        </div>
                        {promotion.notes && (
                          <div className="text-xs text-muted-foreground italic">
                            Note: {promotion.notes}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      </div>

      {/* Create Grade Dialog */}
      <Dialog open={showCreateGradeDialog} onOpenChange={setShowCreateGradeDialog}>
        <DialogContent className="sm:max-w-[400px]">
          <DialogHeader>
            <DialogTitle>Create New Grade</DialogTitle>
            <DialogDescription>
              Create a new grade for the target academic year {targetYear?.year}.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 ">
            <div className="space-y-2">
              <Label>Grade Name</Label>
              <p className="text-xs text-muted-foreground">
                Format: Use ordinal numbers like "10th Grade", "11th Grade", "12th Grade" (not "Grade 11")
              </p>
              <Input
                placeholder="e.g., 10th Grade, 11th Grade, 12th Grade"
                value={newGradeName}
                onChange={(e) => setNewGradeName(e.target.value)}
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
            <Button
              variant="outline"
              onClick={() => {
                setShowCreateGradeDialog(false);
                setNewGradeName("");
              }}
            >
              Cancel
            </Button>
            <Button
              onClick={handleCreateGrade}
              disabled={isCreatingGrade || !newGradeName.trim()}
            >
              {isCreatingGrade ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Creating...
                </>
              ) : (
                <>
                  <Plus className="mr-2 h-4 w-4" />
                  Create Grade
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Create Sections Dialog */}
      <Dialog open={showCreateSectionDialog} onOpenChange={setShowCreateSectionDialog}>
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle>Create Sections for {selectedTargetGrade?.name}</DialogTitle>
            <DialogDescription>
              Create sections for {selectedTargetGrade?.name} in {targetYear?.year}. 
              Enter section names (e.g., A, B, C, D).
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label>Section Names</Label>
              {sectionInputs.map((input, index) => (
                <div key={index} className="flex gap-2">
                  <Input
                    placeholder={String.fromCharCode(65 + index)}
                    value={input}
                    onChange={(e) => handleSectionInputChange(index, e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" && index === sectionInputs.length - 1) {
                        e.preventDefault();
                        handleAddSectionInput();
                      }
                    }}
                  />
                  {sectionInputs.length > 1 && (
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => handleRemoveSectionInput(index)}
                    >
                      <X className="h-4 w-4" />
                    </Button>
                  )}
                </div>
              ))}
              <Button
                variant="outline"
                size="sm"
                onClick={handleAddSectionInput}
                className="w-full"
              >
                <Plus className="h-4 w-4 mr-1" />
                Add Another Section
              </Button>
            </div>
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => {
                setShowCreateSectionDialog(false);
                setSectionInputs([""]);
              }}
            >
              Cancel
            </Button>
            <Button
              onClick={handleCreateSections}
              disabled={isCreatingSections || sectionInputs.every((s) => !s.trim())}
            >
              {isCreatingSections ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Creating...
                </>
              ) : (
                <>
                  <Plus className="mr-2 h-4 w-4" />
                  Create Sections
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

