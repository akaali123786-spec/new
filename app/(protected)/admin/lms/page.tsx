"use client";

import React, { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { useRouter } from "next/navigation";
import {
  BookOpen,
  Search,
  Loader2,
  FileText,
  BookMarked,
  ClipboardList,
  Users,
  ChevronRight,
  Plus,
} from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { getGradeSubjectsForLMS } from "@/features/admin/lms/queries/get-grade-subjects-for-lms";
import { toastSuccess, toastError } from "@/lib/toast-helpers";

type GradeSubject = Awaited<ReturnType<typeof getGradeSubjectsForLMS>>[0];

export default function LMSPage() {
  const router = useRouter();
  const [gradeSubjects, setGradeSubjects] = useState<GradeSubject[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      setIsLoading(true);
      const data = await getGradeSubjectsForLMS();
      setGradeSubjects(data);
    } catch (error) {
      console.error("Error fetching data:", error);
      toastError("Failed to load LMS data");
    } finally {
      setIsLoading(false);
    }
  };

  const filteredSubjects = gradeSubjects.filter((gs) => {
    if (!searchQuery) return true;
    const query = searchQuery.toLowerCase();
    return (
      gs.subject.name.toLowerCase().includes(query) ||
      gs.gradeSection.grade.name.toLowerCase().includes(query) ||
      gs.gradeSection.section.toLowerCase().includes(query)
    );
  });

  const handleViewSubject = (gradeSubject: GradeSubject) => {
    router.push(`/admin/lms/${gradeSubject.id}`);
  };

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
            <h1 className="text-2xl font-bold tracking-tight">LMS Portal</h1>
            <p className="text-sm text-muted-foreground mt-1">
              Manage lessons, resources, assignments, and attendance for each subject
            </p>
          </div>
        </motion.div>

        {/* Stats Cards */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4"
        >
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium">Total Subjects</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{gradeSubjects.length}</div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium">Total Lessons</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">
                {gradeSubjects.reduce((sum, gs) => sum + gs._count.lessons, 0)}
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium">Total Resources</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">
                {gradeSubjects.reduce((sum, gs) => sum + gs._count.resources, 0)}
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium">Total Assignments</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">
                {gradeSubjects.reduce((sum, gs) => sum + gs._count.assignments, 0)}
              </div>
            </CardContent>
          </Card>
        </motion.div>

        {/* Search */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="flex gap-4"
        >
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground w-4 h-4" />
            <Input
              placeholder="Search by subject, grade, or section..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10"
            />
          </div>
        </motion.div>

        {/* Grade Subjects Grid */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4"
        >
          {filteredSubjects.map((gradeSubject) => (
            <Card
              key={gradeSubject.id}
              className="cursor-pointer hover:shadow-lg transition-shadow"
              onClick={() => handleViewSubject(gradeSubject)}
            >
              <CardHeader>
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <CardTitle className="text-lg">{gradeSubject.subject.name}</CardTitle>
                    <CardDescription className="mt-1">
                      {gradeSubject.gradeSection.grade.name} - Section {gradeSubject.gradeSection.section}
                    </CardDescription>
                  </div>
                  <ChevronRight className="w-5 h-5 text-muted-foreground" />
                </div>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-3 gap-4 mt-4">
                  <div className="flex flex-col items-center p-3 rounded-lg bg-muted/50">
                    <BookOpen className="w-5 h-5 text-blue-500 mb-1" />
                    <div className="text-lg font-semibold">{gradeSubject._count.lessons}</div>
                    <div className="text-xs text-muted-foreground">Lessons</div>
                  </div>
                  <div className="flex flex-col items-center p-3 rounded-lg bg-muted/50">
                    <FileText className="w-5 h-5 text-green-500 mb-1" />
                    <div className="text-lg font-semibold">{gradeSubject._count.resources}</div>
                    <div className="text-xs text-muted-foreground">Resources</div>
                  </div>
                  <div className="flex flex-col items-center p-3 rounded-lg bg-muted/50">
                    <ClipboardList className="w-5 h-5 text-orange-500 mb-1" />
                    <div className="text-lg font-semibold">{gradeSubject._count.assignments}</div>
                    <div className="text-xs text-muted-foreground">Assignments</div>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </motion.div>

        {filteredSubjects.length === 0 && (
          <div className="text-center py-12">
            <BookOpen className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
            <p className="text-muted-foreground">No subjects found</p>
          </div>
        )}
      </div>
    </div>
  );
}

