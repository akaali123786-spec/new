"use client";

import React, { useState, useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import { motion } from "framer-motion";
import {
  BookOpen,
  Loader2,
  School,
  ArrowLeft,
  ChevronRight,
  Users,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { toastSuccess, toastError } from "@/lib/toast-helpers";
import { getGradeWithSections } from "@/features/admin/grades/queries/get-grade-with-sections";

type GradeData = Awaited<ReturnType<typeof getGradeWithSections>>;

export default function GradeDetailPage() {
  const router = useRouter();
  const params = useParams();
  const gradeId = params.gradeId as string;

  const [grade, setGrade] = useState<GradeData | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    fetchData();
  }, [gradeId]);

  const fetchData = async () => {
    try {
      setIsLoading(true);
      const gradeData = await getGradeWithSections(gradeId);
      setGrade(gradeData);
    } catch (error) {
      console.error("Error fetching data:", error);
      toastError("Failed to load grade data");
    } finally {
      setIsLoading(false);
    }
  };

  const handleViewSection = (sectionId: string) => {
    router.push(`/admin/grades/${gradeId}/${sectionId}`);
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-muted/5 dark:bg-background flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (!grade) {
    return (
      <div className="min-h-screen bg-muted/5 dark:bg-background flex items-center justify-center">
        <p className="text-muted-foreground">Grade not found.</p>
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
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <div>
            <h1 className="text-2xl font-bold tracking-tight">{grade.name}</h1>
            <p className="text-sm text-muted-foreground mt-1">
              Manage sections for {grade.name}
            </p>
          </div>
        </motion.div>

        {/* Sections */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="space-y-4"
        >
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold">Sections ({grade.sections.length})</h2>
          </div>
          {grade.sections.length === 0 ? (
            <div className="text-center py-12 text-muted-foreground rounded-sm border bg-card">
              <BookOpen className="h-12 w-12 mx-auto mb-4 opacity-50" />
              <p>No sections configured</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {grade.sections.map((section) => (
                <motion.div
                  key={section.id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="rounded-sm border p-6 bg-card hover:shadow-md transition-shadow cursor-pointer group"
                  onClick={() => handleViewSection(section.id)}
                >
                  <div className="flex items-start justify-between mb-4">
                    <div className="flex items-center gap-3">
                      <div className="p-2 bg-blue-50 dark:bg-blue-900/20 rounded-lg">
                        <School className="h-5 w-5 text-blue-600 dark:text-blue-400" />
                      </div>
                      <div>
                        <h3 className="text-lg font-semibold">
                          Section {section.section}
                        </h3>
                        <p className="text-sm text-muted-foreground mt-1">
                          {grade.name} - {section.section}
                        </p>
                      </div>
                    </div>
                    <ChevronRight className="h-5 w-5 text-muted-foreground group-hover:translate-x-1 transition-transform" />
                  </div>

                  <div className="space-y-3">
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-muted-foreground">Students</span>
                      <span className="font-medium">{section.studentCount}</span>
                    </div>
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-muted-foreground">Subjects</span>
                      <span className="font-medium">{section.subjectCount}</span>
                    </div>
                    {section.classTeacher && (
                      <div className="flex items-center gap-2 pt-2 border-t">
                        <Avatar className="h-8 w-8">
                          <AvatarFallback className="text-xs">
                            {section.classTeacher.name.substring(0, 2).toUpperCase()}
                          </AvatarFallback>
                        </Avatar>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium truncate">
                            {section.classTeacher.name}
                          </p>
                          <p className="text-xs text-muted-foreground truncate">
                            Class Teacher
                          </p>
                        </div>
                      </div>
                    )}
                    {!section.classTeacher && (
                      <div className="pt-2 border-t">
                        <Badge variant="outline" className="text-xs">
                          No class teacher assigned
                        </Badge>
                      </div>
                    )}
                  </div>
                </motion.div>
              ))}
            </div>
          )}
        </motion.div>
      </div>
    </div>
  );
}
