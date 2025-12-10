"use client";

import React, { useState, useEffect, useMemo } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import {
  ArrowLeft,
  Eye,
  Clock,
  CheckCircle,
  AlertCircle,
  FileText,
  Calendar,
  Search,
  X,
  Loader2,
  Award,
  Play,
  Unlock,
  Lock,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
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
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { getQuizByContentId } from "@/features/quiz/queries/get-quiz-by-content-id";
import { getQuizAttempts } from "@/features/quiz/queries/get-quiz-attempts";
import { releaseQuizGrades } from "@/features/quiz/actions/release-quiz-grades";
import { revokeQuizGrades } from "@/features/quiz/actions/revoke-quiz-grades";
import { useToast } from "@/components/ui/toast";
import { formatDate } from "@/lib/date-utils";
import { formatTime } from "@/features/quiz/utils/secure-timer";
import { Prose } from "@/components/reusable/Prose";

type AttemptStatus = "in_progress" | "submitted" | "graded";

function getStatusBadge(status: AttemptStatus) {
  const badges: Record<AttemptStatus, React.ReactElement> = {
    in_progress: (
      <Badge variant="outline" className="bg-yellow-50 text-yellow-700 border-yellow-300">
        <Clock className="h-3 w-3 mr-1" />
        In Progress
      </Badge>
    ),
    submitted: (
      <Badge variant="default" className="bg-blue-600">
        <CheckCircle className="h-3 w-3 mr-1" />
        Submitted
      </Badge>
    ),
    graded: (
      <Badge variant="default" className="bg-purple-600">
        <Award className="h-3 w-3 mr-1" />
        Graded
      </Badge>
    ),
  };

  return badges[status];
}

export default function QuizAttemptsPage() {
  const { showToast } = useToast();
  const params = useParams();
  const router = useRouter();
  const { courseid, quizid } = params as {
    courseid: string;
    quizid: string;
  };

  const [quiz, setQuiz] = useState<any>(null);
  const [attempts, setAttempts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [latestOnly, setLatestOnly] = useState<boolean>(true);
  const [releasingGrades, setReleasingGrades] = useState(false);
  const [showConfirmDialog, setShowConfirmDialog] = useState(false);

  useEffect(() => {
    async function loadData() {
      setLoading(true);
      try {
        const quizData = await getQuizByContentId(quizid);
        
        if (!quizData) {
          showToast("Quiz not found", "error");
          router.back();
          return;
        }

        setQuiz(quizData);
        
        // Load attempts after quiz is loaded
        const attemptsData = await getQuizAttempts(quizData.id).catch(() => []);
        setAttempts(attemptsData);
      } catch (error) {
        console.error("Error loading data:", error);
        showToast("Failed to load quiz attempts", "error");
      } finally {
        setLoading(false);
      }
    }

    if (quizid) {
      loadData();
    }
  }, [quizid, router, showToast]);

  const filteredAttempts = useMemo(() => {
    let filtered = attempts;

    // Filter by latest only if enabled
    if (latestOnly) {
      // Group attempts by user and get the latest one for each user
      const userLatestAttempts = new Map<string, any>();
      filtered.forEach((attempt) => {
        const userId = attempt.userId;
        const existing = userLatestAttempts.get(userId);
        
        if (!existing) {
          userLatestAttempts.set(userId, attempt);
        } else {
          // Compare by submittedAt date, then startedAt
          const attemptDate = attempt.submittedAt 
            ? new Date(attempt.submittedAt) 
            : attempt.startedAt 
            ? new Date(attempt.startedAt) 
            : null;
          const existingDate = existing.submittedAt 
            ? new Date(existing.submittedAt) 
            : existing.startedAt 
            ? new Date(existing.startedAt) 
            : null;
          
          if (attemptDate && existingDate) {
            if (attemptDate > existingDate) {
              userLatestAttempts.set(userId, attempt);
            }
          } else if (attemptDate && !existingDate) {
            userLatestAttempts.set(userId, attempt);
          }
        }
      });
      filtered = Array.from(userLatestAttempts.values());
    }

    // Apply search and status filters
    return filtered.filter((attempt) => {
      const matchesSearch =
        searchTerm === "" ||
        attempt.user.firstName?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        attempt.user.lastName?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        attempt.user.email?.toLowerCase().includes(searchTerm.toLowerCase());

      const matchesStatus =
        statusFilter === "all" || statusFilter === attempt.status;

      return matchesSearch && matchesStatus;
    });
  }, [attempts, searchTerm, statusFilter, latestOnly]);

  // Check if grades are already released
  const areGradesReleased = attempts.some(
    (attempt) => attempt.gradesReleased === true
  );

  function handleReleaseOrRevokeClick() {
    setShowConfirmDialog(true);
  }

  async function handleReleaseOrRevokeConfirm() {
    if (!quiz) return;
    
    const isRevoking = areGradesReleased;
    setShowConfirmDialog(false);
    setReleasingGrades(true);
    
    try {
      const result = isRevoking
        ? await revokeQuizGrades(quiz.id)
        : await releaseQuizGrades(quiz.id);
      
      if (result.error) {
        showToast(result.error, "error");
      } else {
        showToast(
          isRevoking
            ? "Grade release revoked successfully"
            : "All grades released successfully. Correct answers are now visible to students.",
          "success"
        );
        // Reload quiz and attempts to show updated status
        const quizData = await getQuizByContentId(quizid);
        if (quizData) {
          setQuiz(quizData);
        }
        const attemptsData = await getQuizAttempts(quiz.id);
        setAttempts(attemptsData);
      }
    } catch (error) {
      showToast(
        isRevoking
          ? "Failed to revoke grade release"
          : "Failed to release grades",
        "error"
      );
    } finally {
      setReleasingGrades(false);
    }
  }

  if (loading) {
    return (
      <Prose>
        <div className="flex items-center justify-center min-h-screen">
          <Loader2 className="h-8 w-8 animate-spin" />
        </div>
      </Prose>
    );
  }

  if (!quiz) {
    return (
      <Prose>
        <div className="container mx-auto py-8 px-4">
          <p>Quiz not found</p>
        </div>
      </Prose>
    );
  }

  return (
    <Prose>
      <div className="container mx-auto py-8 px-4 max-w-7xl">
      <div className="mb-6">
        <Button variant="ghost" onClick={() => router.back()} className="mb-4">
          <ArrowLeft className="h-4 w-4 mr-2" />
          Back
        </Button>
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold">{quiz.content.title}</h1>
            <p className="text-muted-foreground mt-2">
              Quiz Attempts ({attempts.length} total)
            </p>
          </div>
          {!quiz.showResults && attempts.length > 0 && (
            <Button
              variant={areGradesReleased ? "destructive" : "outline"}
              onClick={handleReleaseOrRevokeClick}
              disabled={releasingGrades}
            >
              {releasingGrades ? (
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
              ) : areGradesReleased ? (
                <Lock className="h-4 w-4 mr-2" />
              ) : (
                <Unlock className="h-4 w-4 mr-2" />
              )}
              {areGradesReleased ? "Revoke Grade Release" : "Release All Grades"}
            </Button>
          )}
        </div>
      </div>

      {/* Filters */}
      <div className="mb-6 bg-background border border-border rounded-sm">
        <div className="p-6 pt-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="space-y-2">
              <label className="text-sm font-medium">Search</label>
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search by student name or email..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-9"
                />
                {searchTerm && (
                  <Button
                    variant="ghost"
                    size="sm"
                    className="absolute right-1 top-1/2 transform -translate-y-1/2 h-6 w-6 p-0"
                    onClick={() => setSearchTerm("")}
                  >
                    <X className="h-4 w-4" />
                  </Button>
                )}
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium">Status</label>
              <Select value={statusFilter} onValueChange={setStatusFilter}>
                <SelectTrigger>
                  <SelectValue placeholder="All statuses" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Statuses</SelectItem>
                  <SelectItem value="in_progress">In Progress</SelectItem>
                  <SelectItem value="submitted">Submitted</SelectItem>
                  <SelectItem value="graded">Graded</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium">View</label>
              <Select
                value={latestOnly ? "latest" : "all"}
                onValueChange={(value) => setLatestOnly(value === "latest")}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="latest">Latest Attempt Only</SelectItem>
                  <SelectItem value="all">All Attempts</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </div>
      </div>

      {/* Attempts Table */}
      <div className="bg-background border border-border rounded-sm">
        <div className="p-6 pb-4">
          <h3 className="text-lg font-semibold">
            Attempts ({filteredAttempts.length} {latestOnly ? "students" : "total"})
          </h3>
        </div>
        <div className="p-6 pt-0">
          {filteredAttempts.length === 0 ? (
            <div className="text-center py-12">
              <FileText className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
              <p className="text-muted-foreground">
                {attempts.length === 0
                  ? "No attempts yet"
                  : "No attempts match your filters"}
              </p>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Student</TableHead>
                  <TableHead>Attempt #</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Score</TableHead>
                  <TableHead>Time Spent</TableHead>
                  <TableHead>Started</TableHead>
                  <TableHead>Submitted</TableHead>
                  <TableHead>Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredAttempts.map((attempt) => {
                  return (
                    <TableRow key={attempt.id}>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <div className="w-8 h-8 bg-gradient-to-br from-blue-500 to-purple-600 rounded-full flex items-center justify-center text-white text-xs font-bold">
                            {attempt.user.firstName?.charAt(0) ||
                              attempt.user.email?.charAt(0) ||
                              "S"}
                          </div>
                          <div>
                            <div className="font-medium text-sm">
                              {attempt.user.firstName || ""}{" "}
                              {attempt.user.lastName || ""}
                            </div>
                            <div className="text-xs text-muted-foreground">
                              {attempt.user.email}
                            </div>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline">#{attempt.attemptNumber}</Badge>
                      </TableCell>
                      <TableCell>
                        {getStatusBadge(attempt.status as AttemptStatus)}
                      </TableCell>
                      <TableCell>
                        {attempt.score !== null ? (
                          <div>
                            <span className="font-medium">
                              {attempt.score.toFixed(1)} / {attempt.maxScore}
                            </span>
                            {attempt.percentage !== null && (
                              <span className="text-xs text-muted-foreground ml-2">
                                ({attempt.percentage.toFixed(1)}%)
                              </span>
                            )}
                          </div>
                        ) : (
                          <span className="text-muted-foreground">-</span>
                        )}
                      </TableCell>
                      <TableCell>
                        {attempt.timeSpent !== null ? (
                          <div className="flex items-center gap-1">
                            <Clock className="h-3 w-3 text-muted-foreground" />
                            <span>{formatTime(attempt.timeSpent)}</span>
                          </div>
                        ) : (
                          <span className="text-muted-foreground">-</span>
                        )}
                      </TableCell>
                      <TableCell>
                        {attempt.startedAt ? (
                          <div className="text-sm">
                            <span className="text-muted-foreground">
                              {new Date(attempt.startedAt).toLocaleDateString("en-US", {
                                month: "short",
                                day: "numeric",
                                year: "numeric",
                              })}
                            </span>
                            <br />
                            <span className="text-xs text-muted-foreground">
                              {new Date(attempt.startedAt).toLocaleTimeString("en-US", {
                                hour: "2-digit",
                                minute: "2-digit",
                                hour12: true,
                              })}
                            </span>
                          </div>
                        ) : (
                          <span className="text-muted-foreground">-</span>
                        )}
                      </TableCell>
                      <TableCell>
                        {attempt.submittedAt ? (
                          <div className="text-sm">
                            <span className="text-muted-foreground">
                              {new Date(attempt.submittedAt).toLocaleDateString("en-US", {
                                month: "short",
                                day: "numeric",
                                year: "numeric",
                              })}
                            </span>
                            <br />
                            <span className="text-xs text-muted-foreground">
                              {new Date(attempt.submittedAt).toLocaleTimeString("en-US", {
                                hour: "2-digit",
                                minute: "2-digit",
                                hour12: true,
                              })}
                            </span>
                          </div>
                        ) : (
                          <span className="text-muted-foreground">-</span>
                        )}
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          {attempt.status === "in_progress" ? (
                            <Link
                              href={`/teacher/courses/${courseid}/quizzes/${quizid}/attempts/${attempt.id}`}
                            >
                              <Button variant="outline" size="sm">
                                <Play className="h-4 w-4 mr-1" />
                                View
                              </Button>
                            </Link>
                          ) : (
                            <Link
                              href={`/teacher/courses/${courseid}/quizzes/${quizid}/attempts/${attempt.id}`}
                            >
                              <Button variant="outline" size="sm">
                                <Eye className="h-4 w-4 mr-1" />
                                View
                              </Button>
                            </Link>
                          )}
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          )}
        </div>
      </div>

      {/* Release/Revoke Grades Confirmation Dialog */}
      <Dialog open={showConfirmDialog} onOpenChange={setShowConfirmDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {areGradesReleased ? "Revoke Grade Release" : "Release All Grades"}
            </DialogTitle>
            <DialogDescription>
              {areGradesReleased
                ? "Are you sure you want to revoke grade release for this quiz? This will hide grades and answers from all students."
                : "Are you sure you want to release all grades for this quiz? This will make grades and answers visible to all students."}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setShowConfirmDialog(false)}
              disabled={releasingGrades}
            >
              Cancel
            </Button>
            <Button
              variant={areGradesReleased ? "destructive" : "default"}
              onClick={handleReleaseOrRevokeConfirm}
              disabled={releasingGrades}
            >
              {releasingGrades ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  {areGradesReleased ? "Revoking..." : "Releasing..."}
                </>
              ) : (
                areGradesReleased ? "Revoke Grade Release" : "Release All Grades"
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
    </Prose>
  );
}

