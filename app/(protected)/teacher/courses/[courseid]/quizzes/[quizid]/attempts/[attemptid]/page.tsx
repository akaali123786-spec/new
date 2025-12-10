"use client";

import React, { useState, useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import {
  ArrowLeft,
  Save,
  FileText,
  Calendar,
  Award,
  User,
  File,
  Download,
  CheckCircle2,
  XCircle,
  Loader2,
  Clock,
  Shield,
  AlertTriangle,
  Network,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { getQuizAttempt } from "@/features/quiz/queries/get-quiz-attempt";
import { gradeQuizAnswer, gradeQuizAnswerByQuestion } from "@/features/quiz/actions/grade-quiz-answer";
import { useToast } from "@/components/ui/toast";
import { formatDate } from "@/lib/date-utils";
import { formatTime } from "@/features/quiz/utils/secure-timer";
import { QuestionType, SecurityEventType } from "@prisma/client";
import { DownloadButton } from "@/components/ui/download-button";
import { Prose } from "@/components/reusable/Prose";
import { sanitizeNumberInput, parseNumber } from "@/lib/number-input-utils";

export default function QuizAttemptViewPage() {
  const { showToast, toast } = useToast();
  const params = useParams();
  const router = useRouter();
  const { courseid, quizid, attemptid } = params as {
    courseid: string;
    quizid: string;
    attemptid: string;
  };

  const [attempt, setAttempt] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [savingAll, setSavingAll] = useState(false);
  const [gradingAnswers, setGradingAnswers] = useState<Record<string, boolean>>({});
  const [pointsInputs, setPointsInputs] = useState<Record<string, string>>({});
  const [isCorrectInputs, setIsCorrectInputs] = useState<Record<string, boolean>>({});
  const [feedbackInputs, setFeedbackInputs] = useState<Record<string, string>>({});

  useEffect(() => {
    loadAttempt();
  }, [attemptid]);

  async function loadAttempt() {
    setLoading(true);
    try {
      const attemptData = await getQuizAttempt(attemptid);
      if (!attemptData) {
        showToast("Attempt not found", "error");
        router.back();
        return;
      }
      setAttempt(attemptData);
      
      // Initialize points inputs for all answers
      const inputs: Record<string, string> = {};
      const correctInputs: Record<string, boolean> = {};
      const feedbackInputsData: Record<string, string> = {};
      
      attemptData.answers.forEach((ans: any) => {
        if (ans.pointsAwarded !== null && ans.pointsAwarded !== undefined) {
          inputs[ans.id] = String(ans.pointsAwarded);
        }
        if (ans.isCorrect !== null && ans.isCorrect !== undefined) {
          correctInputs[ans.id] = ans.isCorrect;
        }
        if (ans.feedback) {
          feedbackInputsData[ans.id] = ans.feedback;
        }
      });
      
      // Also initialize for questions without answers
      attemptData.quiz.questions.forEach((q: any) => {
        const answer = attemptData.answers.find((a: any) => a.questionId === q.id);
        if (!answer) {
          // Initialize with default values for unanswered questions
          inputs[q.id] = "";
          correctInputs[q.id] = false;
          feedbackInputsData[q.id] = "";
        }
      });
      
      setPointsInputs(inputs);
      setIsCorrectInputs(correctInputs);
      setFeedbackInputs(feedbackInputsData);
    } catch (error) {
      console.error("Error loading attempt:", error);
      showToast("Failed to load quiz attempt", "error");
    } finally {
      setLoading(false);
    }
  }

  async function handleGradeAnswer(answerId: string | null, question: any, isCorrect: boolean, pointsAwarded: number, feedback?: string) {
    const key = answerId || question.id;
    if (gradingAnswers[key]) return;

    setGradingAnswers((prev) => ({ ...prev, [key]: true }));
    try {
      let result;
      if (answerId) {
        // Answer exists, use the existing function
        result = await gradeQuizAnswer(answerId, {
          isCorrect,
          pointsAwarded,
          feedback: feedback || null,
        });
      } else {
        // Answer doesn't exist, create and grade it
        result = await gradeQuizAnswerByQuestion(attemptid, question.id, {
          isCorrect,
          pointsAwarded,
          feedback: feedback || null,
        });
      }

      if (result.error) {
        showToast(result.error, "error");
        return;
      }

      showToast("Answer graded successfully", "success");
      // Reload attempt to get updated scores
      await loadAttempt();
      // Update points input for this answer
      const finalAnswerId = answerId || (await getQuizAttempt(attemptid))?.answers.find((a: any) => a.questionId === question.id)?.id;
      if (finalAnswerId) {
        setPointsInputs((prev) => ({ ...prev, [finalAnswerId]: String(pointsAwarded) }));
      }
    } catch (error) {
      console.error("Error grading answer:", error);
      showToast("Failed to grade answer", "error");
    } finally {
      setGradingAnswers((prev) => ({ ...prev, [key]: false }));
    }
  }

  async function handleSaveAllGrades() {
    if (!attempt || !quiz) return;
    if (savingAll) return;

    setSavingAll(true);
    const errors: string[] = [];
    const successes: number[] = [];

    try {
      // Collect all grading data for all questions
      const gradingPromises = quiz.questions.map(async (question: any, index: number) => {
        const answer = attempt.answers.find((a: any) => a.questionId === question.id);
        const answerKey = answer?.id || question.id;
        
        // Get current input values from state
        const pointsValue = pointsInputs[answerKey] ?? (answer?.pointsAwarded !== null && answer?.pointsAwarded !== undefined ? String(answer.pointsAwarded) : "");
        const points = parseFloat(pointsValue);
        
        // Get isCorrect from state
        const isCorrect = isCorrectInputs[answerKey] ?? (answer?.isCorrect ?? false);
        
        // Get feedback from state
        const feedback = feedbackInputs[answerKey]?.trim() || (answer?.feedback || undefined);

        // Validate points
        if (isNaN(points) || points < 0 || points > question.points) {
          errors.push(`Question ${index + 1}: Points must be between 0 and ${question.points}`);
          return;
        }

        // Grade this answer
        try {
          const result = answer
            ? await gradeQuizAnswer(answer.id, {
                isCorrect,
                pointsAwarded: points,
                feedback: feedback || null,
              })
            : await gradeQuizAnswerByQuestion(attemptid, question.id, {
                isCorrect,
                pointsAwarded: points,
                feedback: feedback || null,
              });

          if (result.error) {
            errors.push(`Question ${index + 1}: ${result.error}`);
          } else {
            successes.push(index + 1);
          }
        } catch (error) {
          errors.push(`Question ${index + 1}: Failed to save grade`);
        }
      });

      await Promise.all(gradingPromises);

      // Show results
      if (errors.length > 0) {
        const errorMessage = errors.map((err) => `• ${err}`).join("\n");
        toast({
          title: `Saved ${successes.length} grades. ${errors.length} error${errors.length > 1 ? "s" : ""} occurred.`,
          description: errorMessage,
          variant: "error",
        });
        console.error("Grading errors:", errors);
      } else if (successes.length > 0) {
        showToast(`Successfully saved all ${successes.length} grades!`, "success");
      }

      // Reload attempt to get updated scores
      await loadAttempt();
    } catch (error) {
      console.error("Error saving all grades:", error);
      showToast("Failed to save grades", "error");
    } finally {
      setSavingAll(false);
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <Loader2 className="h-8 w-8 animate-spin" />
      </div>
    );
  }

  if (!attempt) {
    return null;
  }

  const quiz = attempt.quiz;
  const questionTypeLabels: Record<QuestionType, string> = {
    MULTIPLE_CHOICE: "Multiple Choice",
    MULTIPLE_SELECT: "Multiple Select",
    SHORT_ANSWER: "Short Answer",
    LONG_ANSWER: "Long Answer",
    TRUE_FALSE: "True/False",
    FILE_UPLOAD: "File Upload",
  };

  const passed =
    quiz.passingScore !== null
      ? (attempt.percentage || 0) >= quiz.passingScore
      : null;

  return (
    <Prose>
      <div className="container mx-auto py-8 px-4 max-w-6xl">
      <div className="mb-6">
        <Button variant="ghost" onClick={() => router.back()} className="mb-4">
          <ArrowLeft className="h-4 w-4 mr-2" />
          Back to Attempts
        </Button>
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold">{quiz.content.title}</h1>
            <p className="text-muted-foreground mt-2">
              Student: {attempt.user.firstName} {attempt.user.lastName} ({attempt.user.email})
            </p>
          </div>
        </div>
      </div>

      {/* Attempt Summary */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
        <Card>
          <CardHeader>
            <CardTitle className="text-sm font-medium">Status</CardTitle>
          </CardHeader>
          <CardContent>
            <Badge
              variant={
                attempt.status === "graded"
                  ? "default"
                  : attempt.status === "submitted"
                  ? "secondary"
                  : "outline"
              }
            >
              {attempt.status === "graded"
                ? "Graded"
                : attempt.status === "submitted"
                ? "Submitted"
                : "In Progress"}
            </Badge>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle className="text-sm font-medium">Score</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold">
              {attempt.score !== null
                ? attempt.score.toFixed(1)
                : "Not graded"}
              {" / "}
              {attempt.maxScore || quiz.totalPoints}
            </p>
            {attempt.percentage !== null && (
              <p className="text-sm text-muted-foreground">
                {attempt.percentage.toFixed(1)}%
              </p>
            )}
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle className="text-sm font-medium">Time Spent</CardTitle>
          </CardHeader>
          <CardContent>
            {attempt.timeSpent ? (
              <div className="flex items-center gap-1">
                <Clock className="h-4 w-4 text-muted-foreground" />
                <span>{formatTime(attempt.timeSpent)}</span>
              </div>
            ) : (
              <span className="text-muted-foreground">-</span>
            )}
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle className="text-sm font-medium">Attempt #</CardTitle>
          </CardHeader>
          <CardContent>
            <Badge variant="outline">#{attempt.attemptNumber}</Badge>
          </CardContent>
        </Card>
      </div>

      {/* Attempt Details */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
        <Card>
          <CardHeader>
            <CardTitle className="text-sm font-medium">Started</CardTitle>
          </CardHeader>
          <CardContent>
            {attempt.startedAt ? (
              <div className="flex items-center gap-1 text-sm">
                <Calendar className="h-4 w-4 text-muted-foreground" />
                <span>{formatDate(attempt.startedAt)}</span>
              </div>
            ) : (
              <span className="text-muted-foreground">-</span>
            )}
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle className="text-sm font-medium">Submitted</CardTitle>
          </CardHeader>
          <CardContent>
            {attempt.submittedAt ? (
              <div className="flex items-center gap-1 text-sm">
                <Calendar className="h-4 w-4 text-muted-foreground" />
                <span>{formatDate(attempt.submittedAt)}</span>
              </div>
            ) : (
              <span className="text-muted-foreground">Not submitted</span>
            )}
          </CardContent>
        </Card>
      </div>

      {passed !== null && (
        <Card className="mb-6">
          <CardContent className="pt-6">
            <div className="flex items-center gap-2">
              {passed ? (
                <>
                  <CheckCircle2 className="h-5 w-5 text-green-500" />
                  <span className="font-semibold text-green-700">
                    Passed (Passing score: {quiz.passingScore}%)
                  </span>
                </>
              ) : (
                <>
                  <XCircle className="h-5 w-5 text-destructive" />
                  <span className="font-semibold text-destructive">
                    Failed (Passing score: {quiz.passingScore}%)
                  </span>
                </>
              )}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Security Monitoring Section */}
      <Card className="mb-6">
        <CardHeader>
          <div className="flex items-center gap-2">
            <Shield className="h-5 w-5" />
            <CardTitle>Security Monitoring</CardTitle>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* IP Address Information */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <Label className="text-sm font-medium flex items-center gap-2 mb-2">
                <Network className="h-4 w-4" />
                Initial IP Address
              </Label>
              <p className="text-sm font-mono bg-muted p-2 rounded">
                {(() => {
                  const ip = attempt.initialIpAddress;
                  if (!ip) return "Not recorded";
                  if (ip === "::1" || ip === "127.0.0.1" || ip === "localhost") {
                    return "Development/Localhost (IP not available)";
                  }
                  return ip;
                })()}
              </p>
            </div>
            <div>
              <Label className="text-sm font-medium flex items-center gap-2 mb-2">
                <Network className="h-4 w-4" />
                Current IP Address
              </Label>
              <p className="text-sm font-mono bg-muted p-2 rounded">
                {(() => {
                  const ip = attempt.currentIpAddress || attempt.initialIpAddress;
                  if (!ip) return "Not recorded";
                  if (ip === "::1" || ip === "127.0.0.1" || ip === "localhost") {
                    return "Development/Localhost (IP not available)";
                  }
                  return ip;
                })()}
              </p>
              {attempt.initialIpAddress && 
               attempt.currentIpAddress && 
               attempt.initialIpAddress !== attempt.currentIpAddress &&
               attempt.initialIpAddress !== "::1" &&
               attempt.initialIpAddress !== "127.0.0.1" &&
               attempt.currentIpAddress !== "::1" &&
               attempt.currentIpAddress !== "127.0.0.1" && (
                <Badge variant="destructive" className="mt-2">
                  <AlertTriangle className="h-3 w-3 mr-1" />
                  IP Changed
                </Badge>
              )}
            </div>
          </div>
          {(attempt.initialIpAddress === "::1" || attempt.initialIpAddress === "127.0.0.1" || !attempt.initialIpAddress) && (
            <div className="p-3 bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800 rounded">
              <p className="text-sm text-yellow-800 dark:text-yellow-200">
                <strong>Note:</strong> IP address detection may not work correctly in development mode (localhost). 
                In production with proper proxy headers, real client IP addresses will be recorded.
              </p>
            </div>
          )}

          {/* Security Risk Score */}
          {attempt.securityRiskScore !== null && attempt.securityRiskScore !== undefined && (
            <div>
              <Label className="text-sm font-medium flex items-center gap-2 mb-2">
                <Shield className="h-4 w-4" />
                Security Risk Score
              </Label>
              <div className="flex items-center gap-3">
                <div className="flex-1 bg-muted rounded-full h-4 relative overflow-hidden">
                  <div
                    className={`h-full transition-all ${
                      attempt.securityRiskScore < 30
                        ? "bg-green-500"
                        : attempt.securityRiskScore < 60
                        ? "bg-yellow-500"
                        : "bg-red-500"
                    }`}
                    style={{ width: `${Math.min(100, attempt.securityRiskScore)}%` }}
                  />
                </div>
                <span className="text-sm font-semibold min-w-[3rem] text-right">
                  {attempt.securityRiskScore.toFixed(1)}/100
                </span>
              </div>
              <p className="text-xs text-muted-foreground mt-1">
                {attempt.securityRiskScore < 30
                  ? "Low risk - Normal activity detected"
                  : attempt.securityRiskScore < 60
                  ? "Medium risk - Some suspicious activity detected"
                  : "High risk - Multiple security violations detected"}
              </p>
            </div>
          )}

          {/* Time Away */}
          {attempt.timeAwayFromQuiz !== null && attempt.timeAwayFromQuiz > 0 && (
            <div>
              <Label className="text-sm font-medium mb-2">Total Time Away</Label>
              <p className="text-sm">
                {formatTime(attempt.timeAwayFromQuiz)} away from quiz
              </p>
            </div>
          )}

          {/* Security Events */}
          {attempt.securityEvents && attempt.securityEvents.length > 0 ? (
            <div>
              <Label className="text-sm font-medium mb-2">
                Security Events ({attempt.securityEvents.length})
              </Label>
              <div className="space-y-2 max-h-64 overflow-y-auto">
                {attempt.securityEvents.map((event: any) => {
                  const getEventIcon = () => {
                    switch (event.eventType) {
                      case SecurityEventType.TAB_SWITCH:
                      case SecurityEventType.WINDOW_BLUR:
                        return <FileText className="h-4 w-4" />;
                      case SecurityEventType.COPY_ATTEMPT:
                      case SecurityEventType.PASTE_ATTEMPT:
                        return <AlertTriangle className="h-4 w-4 text-yellow-500" />;
                      case SecurityEventType.DEVELOPER_TOOLS:
                      case SecurityEventType.IP_CHANGE:
                        return <AlertTriangle className="h-4 w-4 text-red-500" />;
                      default:
                        return <Shield className="h-4 w-4" />;
                    }
                  };

                  const getEventColor = () => {
                    switch (event.eventType) {
                      case SecurityEventType.DEVELOPER_TOOLS:
                      case SecurityEventType.IP_CHANGE:
                        return "border-red-500 bg-red-50 dark:bg-red-900/20";
                      case SecurityEventType.COPY_ATTEMPT:
                      case SecurityEventType.PASTE_ATTEMPT:
                        return "border-yellow-500 bg-yellow-50 dark:bg-yellow-900/20";
                      default:
                        return "border-muted bg-muted";
                    }
                  };

                  return (
                    <div
                      key={event.id}
                      className={`p-3 border rounded ${getEventColor()}`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-start gap-2 flex-1">
                          {getEventIcon()}
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2 flex-wrap">
                              <Badge variant="outline" className="text-xs">
                                {event.eventType.replace(/_/g, " ")}
                              </Badge>
                              {event.ipAddress && (
                                <span className="text-xs text-muted-foreground font-mono">
                                  {event.ipAddress}
                                </span>
                              )}
                            </div>
                            {event.description && (
                              <p className="text-sm mt-1">{event.description}</p>
                            )}
                            {event.metadata && (
                              <p className="text-xs text-muted-foreground mt-1">
                                {JSON.stringify(event.metadata)}
                              </p>
                            )}
                          </div>
                        </div>
                        <span className="text-xs text-muted-foreground whitespace-nowrap">
                          {formatDate(event.timestamp)}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ) : (
            <div className="text-sm text-muted-foreground">
              No security events recorded
            </div>
          )}
        </CardContent>
      </Card>

      {/* Questions and Answers */}
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <h2 className="text-2xl font-semibold">Questions & Answers</h2>
          <Button
            onClick={handleSaveAllGrades}
            disabled={savingAll || loading}
            size="lg"
            className="flex items-center gap-2"
          >
            {savingAll ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Saving All Grades...
              </>
            ) : (
              <>
                <Save className="h-4 w-4" />
                Save All Grades
              </>
            )}
          </Button>
        </div>
        {quiz.questions.map((question: any, index: number) => {
          const answer = attempt.answers.find(
            (a: any) => a.questionId === question.id
          );

          const needsManualGrading =
            question.questionType === "SHORT_ANSWER" ||
            question.questionType === "LONG_ANSWER" ||
            question.questionType === "FILE_UPLOAD";

          const isGraded =
            answer &&
            answer.isCorrect !== null &&
            answer.isCorrect !== undefined &&
            answer.pointsAwarded !== null &&
            answer.pointsAwarded !== undefined;

          // Check if this was manually graded (has gradedBy field)
          const isManuallyGraded = answer?.gradedBy !== null && answer?.gradedBy !== undefined;
          const isAutoGraded = isGraded && !isManuallyGraded;

          return (
            <Card key={question.id}>
              <CardHeader>
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <div className="flex items-center space-x-2 mb-2">
                      <Badge variant="outline">Question {index + 1}</Badge>
                      <Badge>{questionTypeLabels[question.questionType]}</Badge>
                      <Badge variant="secondary">{question.points} pts</Badge>
                      {isGraded && answer && (
                        <>
                          <Badge
                            variant={
                              answer.pointsAwarded === question.points
                                ? "default"
                                : answer.pointsAwarded === 0
                                ? "destructive"
                                : "secondary"
                            }
                          >
                            {answer.pointsAwarded} / {question.points} pts
                          </Badge>
                          {isAutoGraded && (
                            <Badge variant="outline" className="text-xs">
                              Auto-graded
                            </Badge>
                          )}
                          {isManuallyGraded && (
                            <Badge variant="outline" className="text-xs">
                              Manual
                            </Badge>
                          )}
                        </>
                      )}
                    </div>
                    <CardTitle className="text-lg">
                      {question.questionText}
                    </CardTitle>
                  </div>
                  {isGraded && answer && (
                    <div>
                      {answer.isCorrect ? (
                        <CheckCircle2 className="h-6 w-6 text-green-500" />
                      ) : (
                        <XCircle className="h-6 w-6 text-destructive" />
                      )}
                    </div>
                  )}
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                {/* Student's Answer */}
                <div>
                  <p className="font-semibold mb-2">Student's Answer:</p>
                  {question.questionType === "MULTIPLE_CHOICE" ||
                  question.questionType === "MULTIPLE_SELECT" ||
                  question.questionType === "TRUE_FALSE" ? (
                    <div className="space-y-1">
                      {answer?.selectedOptions?.map((optionId: string) => {
                        const option = question.options.find(
                          (opt: any) => opt.id === optionId
                        );
                        return option ? (
                          <p
                            key={optionId}
                            className={`p-2 border rounded ${
                              option.isCorrect
                                ? "bg-green-100 dark:bg-green-900/30 border-green-500 dark:border-green-600 text-green-900 dark:text-green-100"
                                : "bg-red-100 dark:bg-red-900/30 border-red-500 dark:border-red-600 text-red-900 dark:text-red-100"
                            }`}
                          >
                            {option.text}
                            {option.isCorrect && " ✓ (Correct)"}
                            {!option.isCorrect && " ✗ (Incorrect)"}
                          </p>
                        ) : null;
                      })}
                      {(!answer?.selectedOptions ||
                        answer.selectedOptions.length === 0) && (
                        <p className="text-muted-foreground italic p-2 border rounded">
                          No answer provided
                        </p>
                      )}
                    </div>
                  ) : question.questionType === "SHORT_ANSWER" ||
                    question.questionType === "LONG_ANSWER" ? (
                    <div className="p-2 border rounded bg-muted min-h-[60px] overflow-hidden">
                      <p className="break-words whitespace-pre-wrap max-w-full" style={{ overflowWrap: 'anywhere' }}>
                        {answer?.textAnswer || "No answer provided"}
                      </p>
                    </div>
                  ) : question.questionType === "FILE_UPLOAD" ? (
                    <div className="space-y-2">
                      {answer?.files && answer.files.length > 0 ? (
                        answer.files.map((file: any) => (
                          <div
                            key={file.id}
                            className="flex items-center justify-between p-2 border rounded"
                          >
                            <div className="flex items-center gap-2">
                              <File className="h-4 w-4" />
                              <span className="text-sm">{file.name}</span>
                              <span className="text-xs text-muted-foreground">
                                ({(file.size / 1024).toFixed(1)} KB)
                              </span>
                            </div>
                            <DownloadButton
                              fileId={file.id}
                              filename={file.name}
                              variant="outline"
                              size="sm"
                            />
                          </div>
                        ))
                      ) : (
                        <p className="text-muted-foreground italic p-2 border rounded">
                          No files uploaded
                        </p>
                      )}
                    </div>
                  ) : null}
                </div>

                {/* Correct Answer (for objective questions) */}
                {(question.questionType === "MULTIPLE_CHOICE" ||
                  question.questionType === "MULTIPLE_SELECT" ||
                  question.questionType === "TRUE_FALSE") && (
                  <div>
                    <p className="font-semibold mb-2">Correct Answer:</p>
                    <div className="space-y-1">
                      {question.options
                        .filter((opt: any) => opt.isCorrect)
                        .map((option: any) => (
                          <p
                            key={option.id}
                            className="p-2 border rounded bg-green-100 dark:bg-green-900/30 border-green-500 dark:border-green-600 text-green-900 dark:text-green-100"
                          >
                            {option.text} ✓
                          </p>
                        ))}
                    </div>
                  </div>
                )}

                {/* Grading Section - Available for ALL questions, even if not answered */}
                <div className="border-t pt-4 space-y-4">
                  {!answer && (
                    <div className="p-3 bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800 rounded mb-4">
                      <p className="text-sm text-yellow-800 dark:text-yellow-200">
                        <strong>Note:</strong> Student has not answered this question yet. You can still grade it (e.g., assign 0 points or partial credit).
                      </p>
                    </div>
                  )}
                  <div className="flex items-center justify-between">
                    <p className="font-semibold">
                      {isGraded ? "Adjust Grade" : answer ? "Grade This Answer" : "Grade Question (Not Answered)"}
                      {isAutoGraded && (
                        <span className="ml-2 text-sm font-normal text-muted-foreground">
                          (Currently auto-graded)
                        </span>
                      )}
                    </p>
                    {isGraded && answer && answer.pointsAwarded !== null && answer.pointsAwarded !== undefined && (
                      <Badge variant="outline">
                        Current: {answer.pointsAwarded} / {question.points} pts
                      </Badge>
                    )}
                  </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label htmlFor={`points-${answer?.id || question.id}`}>
                          Points Awarded (0 - {question.points})
                        </Label>
                        <Input
                          id={`points-${answer?.id || question.id}`}
                          type="text"
                          inputMode="decimal"
                          value={pointsInputs[answer?.id || question.id] ?? (answer?.pointsAwarded !== null && answer?.pointsAwarded !== undefined ? String(answer.pointsAwarded) : "")}
                          onChange={(e) => {
                            const value = sanitizeNumberInput(e.target.value, true, false);
                            setPointsInputs((prev) => ({ ...prev, [answer?.id || question.id]: value }));
                          }}
                          onBlur={(e) => {
                            const value = parseNumber(e.target.value, true);
                            const maxPoints = question.points;
                            if (isNaN(value) || value < 0) {
                              setPointsInputs((prev) => ({ ...prev, [answer?.id || question.id]: String(answer?.pointsAwarded ?? 0) }));
                            } else if (value > maxPoints) {
                              setPointsInputs((prev) => ({ ...prev, [answer?.id || question.id]: String(maxPoints) }));
                            } else {
                              setPointsInputs((prev) => ({ ...prev, [answer?.id || question.id]: String(value) }));
                            }
                          }}
                          placeholder={`0 - ${question.points}`}
                          className="w-full"
                        />
                        <p className="text-xs text-muted-foreground">
                          Enter custom points to override auto-grade. Supports decimals.
                        </p>
                      </div>
                      <div className="space-y-2">
                        <div className="flex items-center justify-between">
                          <Label htmlFor={`correct-${answer?.id || question.id}`}>
                            Mark as Correct
                          </Label>
                          <Badge
                            variant={
                              isCorrectInputs[answer?.id || question.id] ?? (answer?.isCorrect ?? false)
                                ? "default"
                                : "secondary"
                            }
                          >
                            {isCorrectInputs[answer?.id || question.id] ?? (answer?.isCorrect ?? false) ? "Correct" : "Incorrect"}
                          </Badge>
                        </div>
                        <div className="flex items-center space-x-2 pt-2">
                          <input
                            type="checkbox"
                            id={`correct-${answer?.id || question.id}`}
                            checked={isCorrectInputs[answer?.id || question.id] ?? (answer?.isCorrect ?? false)}
                            onChange={(e) => {
                              const key = answer?.id || question.id;
                              setIsCorrectInputs((prev) => ({ ...prev, [key]: e.target.checked }));
                            }}
                            className="h-4 w-4"
                          />
                          <Label
                            htmlFor={`correct-${answer?.id || question.id}`}
                            className="cursor-pointer text-sm"
                          >
                            Check to mark this answer as correct
                          </Label>
                        </div>
                        {!needsManualGrading && isAutoGraded && answer && (
                          <p className="text-xs text-muted-foreground">
                            Auto-graded as: {answer.isCorrect ? "Correct" : "Incorrect"}
                          </p>
                        )}
                        {!answer && (
                          <p className="text-xs text-muted-foreground">
                            Student hasn't answered yet
                          </p>
                        )}
                      </div>
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor={`feedback-${answer?.id || question.id}`}>
                        Feedback (Optional)
                      </Label>
                      <Textarea
                        id={`feedback-${answer?.id || question.id}`}
                        value={feedbackInputs[answer?.id || question.id] ?? (answer?.feedback || "")}
                        onChange={(e) => {
                          const key = answer?.id || question.id;
                          setFeedbackInputs((prev) => ({ ...prev, [key]: e.target.value }));
                        }}
                        placeholder="Provide feedback for this answer..."
                        rows={3}
                        className="w-full"
                      />
                      <p className="text-xs text-muted-foreground">
                        Add personalized feedback for the student
                      </p>
                    </div>
                  </div>

                {/* Existing Feedback */}
                {answer?.feedback && (
                  <div className="p-4 bg-muted rounded">
                    <p className="font-semibold mb-2">Feedback:</p>
                    <p className="text-sm">{answer.feedback}</p>
                  </div>
                )}

                {/* Explanation */}
                {question.explanation && (
                  <div className="p-4 bg-blue-50 rounded">
                    <p className="font-semibold mb-2">Explanation:</p>
                    <p className="text-sm">{question.explanation}</p>
                  </div>
                )}
              </CardContent>
            </Card>
          );
        })}
      </div>
      </div>
    </Prose>
  );
}

