"use client";

import React, { useState, useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import {
  ArrowLeft,
  Plus,
  Edit,
  Trash2,
  Loader2,
  Eye,
  Users,
  Copy,
  Database,
  ChevronDown,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/components/ui/toast";
import { Prose } from "@/components/reusable/Prose";
import { getQuizByContentId } from "@/features/quiz/queries/get-quiz-by-content-id";
import { getQuizAttempts } from "@/features/quiz/queries/get-quiz-attempts";
import { deleteQuestion } from "@/features/quiz/actions/delete-question";
import { releaseQuizGrades } from "@/features/quiz/actions/release-quiz-grades";
import { deleteContent } from "@/features/courses/actions/delete-content";
import { getCourseDetails } from "@/features/courses/queries/get-course-details";
import { addQuestionToBank } from "@/features/quiz/actions/add-question-to-bank";
import { getQuestionBank } from "@/features/quiz/queries/get-question-bank";
import { importQuestionFromBank } from "@/features/quiz/actions/import-question-from-bank";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { QuestionType } from "@prisma/client";
import {
  Breadcrumb,
  BreadcrumbList,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";
import Link from "next/link";

export default function QuizManagementPage() {
  const { showToast } = useToast();
  const params = useParams();
  const router = useRouter();
  const { courseid, quizid } = params as {
    courseid: string;
    quizid: string;
  };

  const [quiz, setQuiz] = useState<any>(null);
  const [course, setCourse] = useState<any>(null);
  const [attempts, setAttempts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [deletingQuestionId, setDeletingQuestionId] = useState<string | null>(
    null
  );
  const [releasingGrades, setReleasingGrades] = useState(false);
  const [deletingQuiz, setDeletingQuiz] = useState(false);
  const [showImportDialog, setShowImportDialog] = useState(false);
  const [questionBank, setQuestionBank] = useState<any>(null);
  const [loadingBank, setLoadingBank] = useState(false);
  const [importingQuestionId, setImportingQuestionId] = useState<string | null>(null);
  const [addingToBankId, setAddingToBankId] = useState<string | null>(null);

  useEffect(() => {
    loadQuiz();
  }, [quizid]);

  async function loadQuiz() {
    setLoading(true);
    try {
      const [quizData, courseData] = await Promise.all([
        getQuizByContentId(quizid),
        getCourseDetails(courseid),
      ]);
      setQuiz(quizData);
      setCourse(courseData);
      if (quizData) {
        const attemptsResult = await getQuizAttempts(quizData.id);
        setAttempts(attemptsResult);
      }
    } catch (error) {
      console.error("Error loading quiz:", error);
      showToast("Failed to load quiz", "error");
    } finally {
      setLoading(false);
    }
  }

  async function handleDeleteQuestion(questionId: string) {
    if (!confirm("Are you sure you want to delete this question?")) {
      return;
    }

    setDeletingQuestionId(questionId);
    try {
      const result = await deleteQuestion(questionId);
      if (result.error) {
        showToast(result.error, "error");
      } else {
        showToast("Question deleted successfully", "success");
        loadQuiz();
      }
    } catch (error) {
      showToast("Failed to delete question", "error");
    } finally {
      setDeletingQuestionId(null);
    }
  }

  async function handleReleaseGrades() {
    if (!quiz) return;
    
    if (!confirm("Are you sure you want to release all grades for this quiz? This will make grades and answers visible to all students.")) {
      return;
    }

    setReleasingGrades(true);
    try {
      const result = await releaseQuizGrades(quiz.id);
      if (result.error) {
        showToast(result.error, "error");
      } else {
        showToast("All grades released successfully", "success");
        loadQuiz();
      }
    } catch (error) {
      showToast("Failed to release grades", "error");
    } finally {
      setReleasingGrades(false);
    }
  }

  async function handleDeleteQuiz() {
    if (!quiz) return;

    const hasAttempts = attempts.length > 0;
    const warningMessage = hasAttempts
      ? `Warning: This quiz has ${attempts.length} attempt${attempts.length === 1 ? "" : "s"}. Deleting this quiz will permanently delete all attempts and answers. This action cannot be undone.\n\nAre you sure you want to delete this quiz?`
      : "Are you sure you want to delete this quiz? This action cannot be undone.";

    if (!confirm(warningMessage)) {
      return;
    }

    setDeletingQuiz(true);
    try {
      await deleteContent(quiz.contentId);
      showToast("Quiz deleted successfully", "success");
      router.push(`/teacher/courses/${courseid}`);
    } catch (error) {
      console.error("Error deleting quiz:", error);
      showToast(
        error instanceof Error ? error.message : "Failed to delete quiz",
        "error"
      );
      setDeletingQuiz(false);
    }
  }

  async function handleAddToBank(questionId: string) {
    setAddingToBankId(questionId);
    try {
      const result = await addQuestionToBank(questionId);
      if (result.error) {
        showToast(result.error, "error");
      } else {
        showToast("Question added to bank successfully", "success");
      }
    } catch (error) {
      console.error("Error adding question to bank:", error);
      showToast("Failed to add question to bank", "error");
    } finally {
      setAddingToBankId(null);
    }
  }

  async function handleOpenImportDialog() {
    setLoadingBank(true);
    setShowImportDialog(true);
    try {
      const bank = await getQuestionBank(courseid);
      setQuestionBank(bank);
    } catch (error) {
      console.error("Error loading question bank:", error);
      showToast("Failed to load question bank", "error");
    } finally {
      setLoadingBank(false);
    }
  }

  async function handleImportFromBank(bankQuestionId: string) {
    if (!quiz) return;

    setImportingQuestionId(bankQuestionId);
    try {
      const result = await importQuestionFromBank(quiz.id, bankQuestionId);
      if (result.error) {
        showToast(result.error, "error");
      } else {
        showToast("Question imported successfully", "success");
        setShowImportDialog(false);
        loadQuiz();
      }
    } catch (error) {
      console.error("Error importing question:", error);
      showToast("Failed to import question", "error");
    } finally {
      setImportingQuestionId(null);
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

  const questionTypeLabels: Record<QuestionType, string> = {
    MULTIPLE_CHOICE: "Multiple Choice",
    MULTIPLE_SELECT: "Multiple Select",
    SHORT_ANSWER: "Short Answer",
    LONG_ANSWER: "Long Answer",
    TRUE_FALSE: "True/False",
    FILE_UPLOAD: "File Upload",
  };

  return (
    <Prose>
      <div className="min-h-screen bg-background">
        <div className="container mx-auto py-8 px-4 max-w-6xl">
          <div className="mb-6">
            {/* Breadcrumb */}
            <Breadcrumb className="mb-4">
              <BreadcrumbList>
                <BreadcrumbItem>
                  <BreadcrumbLink href="/teacher/courses">Courses</BreadcrumbLink>
                </BreadcrumbItem>
                <BreadcrumbSeparator />
                <BreadcrumbItem>
                  <BreadcrumbLink href={`/teacher/courses/${courseid}`}>
                    {course?.title || "Course"}
                  </BreadcrumbLink>
                </BreadcrumbItem>
                <BreadcrumbSeparator />
                <BreadcrumbItem>
                  <BreadcrumbLink href={`/teacher/courses/${courseid}#main`}>
                    Quizzes
                  </BreadcrumbLink>
                </BreadcrumbItem>
                <BreadcrumbSeparator />
                <BreadcrumbItem>
                  <BreadcrumbPage>{quiz.content.title}</BreadcrumbPage>
                </BreadcrumbItem>
              </BreadcrumbList>
            </Breadcrumb>
            <div className="flex items-center justify-between">
              <div>
                <h1 className="text-3xl font-bold">{quiz.content.title}</h1>
                <p className="text-muted-foreground mt-2">
                  {quiz.content.description || "No description"}
                </p>
              </div>
              <div className="flex space-x-2">
                <Link href={`/teacher/courses/${courseid}/quizzes/${quizid}/attempts`}>
                  <Button variant="outline">
                    <Users className="h-4 w-4 mr-2" />
                    View Attempts ({attempts.length})
                  </Button>
                </Link>
                <Link href={`/teacher/courses/${courseid}/quizzes/${quizid}/edit`}>
                  <Button>
                    <Edit className="h-4 w-4 mr-2" />
                    Edit Quiz
                  </Button>
                </Link>
                <Button
                  variant="destructive"
                  onClick={handleDeleteQuiz}
                  disabled={deletingQuiz}
                >
                  {deletingQuiz ? (
                    <>
                      <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                      Deleting...
                    </>
                  ) : (
                    <>
                      <Trash2 className="h-4 w-4 mr-2" />
                      Delete Quiz
                    </>
                  )}
                </Button>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-6">
            <Card>
              <CardHeader>
                <CardTitle className="text-sm font-medium">Total Points</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-2xl font-bold">{quiz.totalPoints}</p>
              </CardContent>
            </Card>
            <Card>
              <CardHeader>
                <CardTitle className="text-sm font-medium">Questions</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-2xl font-bold">{quiz.questions.length}</p>
              </CardContent>
            </Card>
            <Card>
              <CardHeader>
                <CardTitle className="text-sm font-medium">Attempts</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-2xl font-bold">{attempts.length}</p>
              </CardContent>
            </Card>
          </div>

          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <h2 className="text-2xl font-semibold">Questions</h2>
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                <Button>
                  <Plus className="h-4 w-4 mr-2" />
                  Add Question
                    <ChevronDown className="h-4 w-4 ml-2" />
                </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  <DropdownMenuItem asChild>
                    <Link href={`/teacher/courses/${courseid}/quizzes/${quizid}/questions/new`}>
                      <Plus className="h-4 w-4 mr-2" />
                      Create New Question
              </Link>
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onClick={handleOpenImportDialog}>
                    <Database className="h-4 w-4 mr-2" />
                    Import from Question Bank
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>

            {quiz.questions.length === 0 ? (
              <Card>
                <CardContent className="py-12 text-center">
                  <p className="text-muted-foreground mb-4">
                    No questions yet. Add your first question to get started.
                  </p>
                  <div className="flex items-center justify-center gap-3">
                  <Link
                    href={`/teacher/courses/${courseid}/quizzes/${quizid}/questions/new`}
                  >
                    <Button>
                      <Plus className="h-4 w-4 mr-2" />
                        Create New Question
                      </Button>
                    </Link>
                    <Button variant="outline" onClick={handleOpenImportDialog}>
                      <Database className="h-4 w-4 mr-2" />
                      Import from Bank
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ) : (
              <div className="space-y-4">
                {quiz.questions.map((question: any, index: number) => (
                  <Card key={question.id}>
                    <CardHeader>
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <div className="flex items-center space-x-2 mb-2">
                            <Badge variant="outline">Question {index + 1}</Badge>
                            <Badge>{questionTypeLabels[question.questionType]}</Badge>
                            <Badge variant="secondary">{question.points} pts</Badge>
                          </div>
                          <CardTitle className="text-lg">
                            {question.questionText}
                          </CardTitle>
                        </div>
                        <div className="flex space-x-2">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleAddToBank(question.id)}
                            disabled={addingToBankId === question.id}
                            title="Add to Question Bank"
                          >
                            {addingToBankId === question.id ? (
                              <Loader2 className="h-4 w-4 animate-spin" />
                            ) : (
                              <Database className="h-4 w-4" />
                            )}
                          </Button>
                          <Link
                            href={`/teacher/courses/${courseid}/quizzes/${quizid}/questions/${question.id}/edit`}
                          >
                            <Button variant="ghost" size="sm">
                              <Edit className="h-4 w-4" />
                            </Button>
                          </Link>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleDeleteQuestion(question.id)}
                            disabled={deletingQuestionId === question.id}
                          >
                            {deletingQuestionId === question.id ? (
                              <Loader2 className="h-4 w-4 animate-spin" />
                            ) : (
                              <Trash2 className="h-4 w-4 text-destructive" />
                            )}
                          </Button>
                        </div>
                      </div>
                    </CardHeader>
                    <CardContent>
                      {question.options.length > 0 && (
                        <div className="space-y-2 mt-4">
                          <p className="text-sm font-medium">Options:</p>
                          <ul className="list-disc list-inside space-y-1">
                            {question.options.map((option: any) => (
                              <li
                                key={option.id}
                                className={`text-sm ${
                                  option.isCorrect
                                    ? "text-green-600 font-semibold"
                                    : "text-muted-foreground"
                                }`}
                              >
                                {option.text}
                                {option.isCorrect && " ✓"}
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Import from Question Bank Dialog */}
      <Dialog open={showImportDialog} onOpenChange={setShowImportDialog}>
        <DialogContent className="max-w-3xl max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Import from Question Bank</DialogTitle>
            <DialogDescription>
              Select a question from your question bank to import into this quiz.
            </DialogDescription>
          </DialogHeader>
          {loadingBank ? (
            <div className="flex items-center justify-center py-8">
              <Loader2 className="h-6 w-6 animate-spin" />
            </div>
          ) : questionBank && questionBank.questions.length > 0 ? (
            <div className="space-y-3 max-h-[400px] overflow-y-auto">
              {questionBank.questions.map((bankQuestion: any) => (
                <Card key={bankQuestion.id} className="cursor-pointer hover:bg-muted/50 transition-colors">
                  <CardContent className="p-4">
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-2">
                          <Badge variant="outline">
                            {questionTypeLabels[bankQuestion.questionType]}
                          </Badge>
                          <Badge variant="secondary">{bankQuestion.points} pts</Badge>
                          {bankQuestion.tags && bankQuestion.tags.length > 0 && (
                            <div className="flex gap-1">
                              {bankQuestion.tags.map((tag: string, idx: number) => (
                                <Badge key={idx} variant="outline" className="text-xs">
                                  {tag}
                                </Badge>
                              ))}
                            </div>
                          )}
                        </div>
                        <p className="text-sm font-medium">{bankQuestion.questionText}</p>
                        {bankQuestion.options && bankQuestion.options.length > 0 && (
                          <div className="mt-2 text-xs text-muted-foreground">
                            {bankQuestion.options.length} option{bankQuestion.options.length !== 1 ? "s" : ""}
                          </div>
                        )}
                      </div>
                      <Button
                        size="sm"
                        onClick={() => handleImportFromBank(bankQuestion.id)}
                        disabled={importingQuestionId === bankQuestion.id}
                      >
                        {importingQuestionId === bankQuestion.id ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                          <>
                            <Copy className="h-4 w-4 mr-2" />
                            Import
                          </>
                        )}
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          ) : (
            <div className="py-8 text-center text-muted-foreground">
              <Database className="h-12 w-12 mx-auto mb-4 opacity-50" />
              <p>No questions in your question bank yet.</p>
              <p className="text-sm mt-2">Add questions to the bank to reuse them across quizzes.</p>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowImportDialog(false)}>
              Close
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Prose>
  );
}

