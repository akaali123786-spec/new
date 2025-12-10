"use client";

import React, { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { useRouter } from "next/navigation";
import {
  GraduationCap,
  Users,
  BookOpen,
  Search,
  Loader2,
  School,
  BookMarked,
  ChevronRight,
} from "lucide-react";
import { Input } from "@/components/ui/input";
import { getAllGrades } from "@/features/admin/grades/queries/get-all-grades";
import { toastSuccess, toastError } from "@/lib/toast-helpers";

type GradeData = Awaited<ReturnType<typeof getAllGrades>>[0];

export default function GradesPage() {
  const router = useRouter();
  const [grades, setGrades] = useState<GradeData[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      setIsLoading(true);
      const gradesData = await getAllGrades();
      setGrades(gradesData);
    } catch (error) {
      console.error("Error fetching data:", error);
      toastError("Failed to load grades data");
    } finally {
      setIsLoading(false);
    }
  };

  const filteredGrades = grades.filter((grade) => {
    if (!searchQuery) return true;
    const query = searchQuery.toLowerCase();
    return (
      grade.name.toLowerCase().includes(query) ||
      grade.sections.some((s: { id: string; section: string; studentCount: number }) => s.section.toLowerCase().includes(query))
    );
  });

  // Calculate stats
  const stats = {
    totalGrades: grades.length,
    totalSections: grades.reduce((sum, g) => sum + g.sections.length, 0),
    totalStudents: grades.reduce((sum, g) => sum + g.totalStudents, 0),
    totalSubjects: 0, // Subjects are now section-specific, so we can't easily count them here
  };

  // Handle view grade details
  const handleViewGradeDetails = (grade: GradeData) => {
    router.push(`/admin/grades/${grade.id}`);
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
            <h1 className="text-2xl font-bold tracking-tight">Grade Management</h1>
            <p className="text-sm text-muted-foreground mt-1">
              Manage grades, sections, students, and subjects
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
          <div className="rounded-sm border p-5 bg-card">
            <div className="flex justify-between items-start">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Total Grades</p>
                <h3 className="text-2xl font-bold mt-2">{stats.totalGrades}</h3>
              </div>
              <div className="p-2 bg-blue-50 dark:bg-blue-900/20 rounded-lg">
                <GraduationCap className="w-5 h-5 text-blue-600 dark:text-blue-400" />
              </div>
            </div>
          </div>

          <div className="rounded-sm border p-5 bg-card">
            <div className="flex justify-between items-start">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Total Sections</p>
                <h3 className="text-2xl font-bold mt-2">{stats.totalSections}</h3>
              </div>
              <div className="p-2 bg-purple-50 dark:bg-purple-900/20 rounded-lg">
                <BookOpen className="w-5 h-5 text-purple-600 dark:text-purple-400" />
              </div>
            </div>
          </div>

          <div className="rounded-sm border p-5 bg-card">
            <div className="flex justify-between items-start">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Total Students</p>
                <h3 className="text-2xl font-bold mt-2">{stats.totalStudents}</h3>
              </div>
              <div className="p-2 bg-emerald-50 dark:bg-emerald-900/20 rounded-lg">
                <Users className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
              </div>
            </div>
          </div>

          <div className="rounded-sm border p-5 bg-card">
            <div className="flex justify-between items-start">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Total Subjects</p>
                <h3 className="text-2xl font-bold mt-2">{stats.totalSubjects}</h3>
              </div>
              <div className="p-2 bg-amber-50 dark:bg-amber-900/20 rounded-lg">
                <BookMarked className="w-5 h-5 text-amber-600 dark:text-amber-400" />
              </div>
            </div>
          </div>
        </motion.div>

        {/* Search */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.15 }}
          className="relative"
        >
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search grades, sections, or teachers..."
            className="pl-9"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </motion.div>

        {/* Grades Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredGrades.length === 0 ? (
            <div className="col-span-full text-center py-12 text-muted-foreground">
              <GraduationCap className="h-12 w-12 mx-auto mb-4 opacity-50" />
              <p>No grades found</p>
            </div>
          ) : (
            filteredGrades.map((grade, index) => (
              <motion.div
                key={grade.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.05 }}
                className="rounded-sm border bg-card hover:shadow-md transition-shadow cursor-pointer group"
                onClick={() => handleViewGradeDetails(grade)}
              >
                <div className="p-6">
                  <div className="flex items-start justify-between mb-4">
                    <div className="flex items-center gap-3">
                      <div className="p-2 bg-blue-50 dark:bg-blue-900/20 rounded-lg">
                        <School className="h-5 w-5 text-blue-600 dark:text-blue-400" />
                      </div>
                      <div>
                        <h3 className="text-lg font-semibold">{grade.name}</h3>
                        <p className="text-sm text-muted-foreground mt-1">
                          {grade.sections.length} section{grade.sections.length !== 1 ? 's' : ''}
                        </p>
                      </div>
                    </div>
                    <ChevronRight className="h-5 w-5 text-muted-foreground group-hover:translate-x-1 transition-transform" />
                  </div>

                  <div className="space-y-3">
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-muted-foreground">Students</span>
                      <span className="font-medium">{grade.totalStudents}</span>
                    </div>
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-muted-foreground">Sections</span>
                      <span className="font-medium">{grade.sections.length}</span>
                    </div>
                  </div>
                </div>
              </motion.div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
