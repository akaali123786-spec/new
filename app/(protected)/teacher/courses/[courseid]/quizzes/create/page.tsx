"use client";

import React, { useState, useEffect, Suspense } from "react";
import { useRouter, useParams, useSearchParams } from "next/navigation";
import { ArrowLeft, Save, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { DatePicker } from "@/components/ui/date-picker";
import { Separator } from "@/components/ui/separator";
import { useToast } from "@/components/ui/toast";
import { Prose } from "@/components/reusable/Prose";
import { createContent } from "@/features/courses/actions/create-content";
import { createQuiz } from "@/features/quiz/actions/create-quiz";
import { getCourseDetails } from "@/features/courses/queries/get-course-details";
import { getCourseModules } from "@/features/courses/queries/get-course-modules";
import { getContentById } from "@/features/courses/queries/get-content-by-id";
import { getQuizByContentId } from "@/features/quiz/queries/get-quiz-by-content-id";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { sanitizeNumberInput, parseNumber } from "@/lib/number-input-utils";

function CreateQuizPageContent() {
  const { showToast } = useToast();
  const router = useRouter();
  const params = useParams();
  const searchParams = useSearchParams();
  const courseId = params.courseid as string;
  const moduleIdParam = searchParams.get("moduleId");

  const [courseData, setCourseData] = useState<any>(null);
  const [modules, setModules] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isLoadingDuplicate, setIsLoadingDuplicate] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [createdContentId, setCreatedContentId] = useState<string | null>(null);

  const [formData, setFormData] = useState({
    title: "",
    description: "",
    moduleId: moduleIdParam || "none",
    isPublished: false,
    // Quiz settings
    password: "",
    startDate: null as Date | null,
    endDate: null as Date | null,
    timeLimit: null as number | null,
    autoSubmit: true,
    autoGrade: true,
    allowMultipleAttempts: false,
    maxAttempts: null as number | null,
    shuffleQuestions: false,
    shuffleOptions: false,
    showResults: true,
    showCorrectAnswersAt: null as Date | null,
    passingScore: null as number | null,
    instructions: "",
    questionsPerPage: null as number | null,
    navigationMode: "free" as "sequential" | "free",
    enableSecurityMonitoring: false,
  });

  const [dateError, setDateError] = useState<string | null>(null);

  useEffect(() => {
    async function loadData() {
      setIsLoading(true);
      try {
        const [course, courseModules] = await Promise.all([
          getCourseDetails(courseId),
          getCourseModules(courseId),
        ]);

        setCourseData(course);
        setModules(courseModules);
      } catch (error) {
        console.error("Error loading course data:", error);
        showToast("Failed to load course data", "error");
      } finally {
        setIsLoading(false);
      }
    }

    if (courseId) {
      loadData();
    }
  }, [courseId, showToast]);

  // Update module ID when search params change
  useEffect(() => {
    const moduleParam = searchParams.get("moduleId");
    if (moduleParam) {
      setFormData((prev) => ({ ...prev, moduleId: moduleParam }));
    }
  }, [searchParams]);

  // Check for duplicate content ID and fetch data
  useEffect(() => {
    const duplicateId = searchParams.get("duplicate");
    if (duplicateId) {
      async function loadDuplicateContent() {
        setIsLoadingDuplicate(true);
        try {
          const [duplicateContent, duplicateQuiz] = await Promise.all([
            getContentById(duplicateId),
            getQuizByContentId(duplicateId),
          ]);

          if (duplicateContent && duplicateContent.contentType === "quiz" && duplicateQuiz) {
            setFormData((prev) => ({
              ...prev,
              title: `${duplicateContent.title} (Copy)`,
              description: duplicateContent.description || "",
              moduleId: duplicateContent.module?.id || moduleIdParam || "none",
              isPublished: false, // Always start as draft
              // Copy all quiz settings
              password: "", // Don't copy password for security
              startDate: duplicateQuiz.startDate ? new Date(duplicateQuiz.startDate) : null,
              endDate: duplicateQuiz.endDate ? new Date(duplicateQuiz.endDate) : null,
              timeLimit: duplicateQuiz.timeLimit,
              autoSubmit: duplicateQuiz.autoSubmit,
              autoGrade: duplicateQuiz.autoGrade,
              allowMultipleAttempts: duplicateQuiz.allowMultipleAttempts,
              maxAttempts: duplicateQuiz.maxAttempts,
              shuffleQuestions: duplicateQuiz.shuffleQuestions,
              shuffleOptions: duplicateQuiz.shuffleOptions,
              showResults: duplicateQuiz.showResults,
              showCorrectAnswersAt: duplicateQuiz.showCorrectAnswersAt 
                ? new Date(duplicateQuiz.showCorrectAnswersAt) 
                : null,
              passingScore: duplicateQuiz.passingScore,
              instructions: duplicateQuiz.instructions || "",
              questionsPerPage: duplicateQuiz.questionsPerPage,
              navigationMode: duplicateQuiz.navigationMode as "sequential" | "free",
            }));
          } else {
            showToast("Content not found or is not a quiz", "error");
          }
        } catch (error) {
          console.error("Error loading duplicate content:", error);
          showToast("Failed to load duplicate content", "error");
        } finally {
          setIsLoadingDuplicate(false);
        }
      }
      loadDuplicateContent();
    }
  }, [searchParams, moduleIdParam, showToast]);

  const handleSubmit = async (saveAsDraft: boolean) => {
    if (!formData.title.trim()) {
      showToast("Quiz title is required", "error");
      return;
    }

    // Validate that start date is before end date
    if (formData.startDate && formData.endDate) {
      if (formData.startDate >= formData.endDate) {
        showToast("Start date and time must be before end date and time", "error");
        setDateError("Start date and time must be before end date and time");
        return;
      }
    }

    setDateError(null);
    setIsSubmitting(true);

    try {
      // First create the content
      const contentResponse = await createContent(courseId, {
        title: formData.title.trim(),
        description: formData.description.trim() || undefined,
        contentType: "quiz",
        moduleId: formData.moduleId === "none" ? null : formData.moduleId,
        isPublished: !saveAsDraft,
        isGradeable: true,
      });

      if (contentResponse.error || !contentResponse.content?.id) {
        // Show the actual error message from the server
        const errorMessage = contentResponse.error || "Failed to create quiz content";
        console.error("Content creation error:", errorMessage);
        showToast(errorMessage, "error");
        setIsSubmitting(false);
        return;
      }

      // Then create the quiz settings
      const quizResponse = await createQuiz(contentResponse.content.id, {
        password: formData.password || undefined,
        startDate: formData.startDate || undefined,
        endDate: formData.endDate || undefined,
        timeLimit: formData.timeLimit || undefined,
        autoSubmit: formData.autoSubmit,
        autoGrade: formData.autoGrade,
        allowMultipleAttempts: formData.allowMultipleAttempts,
        maxAttempts: formData.maxAttempts || undefined,
        shuffleQuestions: formData.shuffleQuestions,
        shuffleOptions: formData.shuffleOptions,
        showResults: formData.showResults,
        showCorrectAnswers: formData.showResults, // Always show answers if results are shown
        answerReleaseMode: formData.showResults ? "immediate" : "manual", // Auto-set based on showResults
        showCorrectAnswersAt: formData.showCorrectAnswersAt || undefined,
        passingScore: formData.passingScore || undefined,
        instructions: formData.instructions || undefined,
        questionsPerPage: formData.questionsPerPage || undefined,
        navigationMode: formData.navigationMode,
        enableSecurityMonitoring: formData.enableSecurityMonitoring,
      });

      if (quizResponse.error) {
        // Show the actual error message from the server
        const errorMessage = quizResponse.error || "Failed to create quiz settings";
        console.error("Quiz creation error:", errorMessage);
        showToast(errorMessage, "error");
        setIsSubmitting(false);
        return;
      }

      setCreatedContentId(contentResponse.content.id);
      showToast(
        saveAsDraft ? "Quiz saved as draft!" : "Quiz created successfully!",
        "success"
      );

      router.push(
        `/teacher/courses/${courseId}/quizzes/${contentResponse.content.id}`
      );
    } catch (error) {
      console.error("Failed to create quiz:", error);
      // Show detailed error message
      let errorMessage = "Failed to create quiz";
      if (error instanceof Error) {
        errorMessage = error.message || errorMessage;
      } else if (error && typeof error === "object" && "message" in error) {
        errorMessage = String(error.message) || errorMessage;
      }
      showToast(errorMessage, "error");
      setIsSubmitting(false);
    }
  };

  if (isLoading || isLoadingDuplicate) {
    return (
      <Prose>
        <div className="min-h-screen bg-background flex items-center justify-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
        </div>
      </Prose>
    );
  }

  return (
    <Prose>
      <div className="min-h-screen bg-background">
        {/* Header */}
        <div className="sticky top-0 z-40 backdrop-blur-sm border-b border-border bg-background/95">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex items-center justify-between h-20 py-4">
              <div className="flex items-center gap-6 min-w-0 flex-1">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => router.back()}
                  disabled={isSubmitting}
                  className="h-10 px-3 shrink-0"
                >
                  <ArrowLeft className="h-5 w-5 mr-1" />
                  <span className="text-base">Back</span>
                </Button>
                <Separator orientation="vertical" className="h-6" />
                <div className="min-w-0 flex-1">
                  <h1 className="text-xl font-semibold text-foreground truncate">
                    Create New Quiz
                  </h1>
                  <p className="text-sm text-muted-foreground truncate">
                    {courseData?.title || "Course"}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-3 shrink-0">
                <Button
                  variant="outline"
                  onClick={() => router.back()}
                  disabled={isSubmitting}
                  className="h-10 px-4"
                >
                  Cancel
                </Button>
                <Button
                  variant="outline"
                  onClick={() => handleSubmit(true)}
                  disabled={isSubmitting || !formData.title.trim()}
                  className="h-10 px-4"
                >
                  {isSubmitting ? (
                    <div className="flex items-center">
                      <Loader2 className="h-4 w-4 animate-spin mr-2" />
                      <span className="hidden sm:inline">Saving...</span>
                    </div>
                  ) : (
                    <>
                      <Save className="h-4 w-4 mr-2" />
                      <span className="hidden sm:inline">Continue without publishing</span>
                      <span className="sm:hidden">Continue without publishing</span>
                    </>
                  )}
                </Button>
                <Button
                  onClick={() => handleSubmit(false)}
                  disabled={isSubmitting || !formData.title.trim()}
                  className="h-10 px-4 bg-primary hover:bg-primary/90 text-primary-foreground"
                >
                  {isSubmitting ? (
                    <div className="flex items-center">
                      <Loader2 className="h-4 w-4 animate-spin mr-2" />
                      <span className="hidden sm:inline">Publishing...</span>
                    </div>
                  ) : (
                    <>
                      <Save className="h-4 w-4 mr-2" />
                      <span className="hidden sm:inline">Create and Publish Quiz</span>
                      <span className="sm:hidden">Create and Publish</span>
                    </>
                  )}
                </Button>
              </div>
            </div>
          </div>
        </div>

        {/* Main Content */}
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="space-y-6">
            {/* Basic Info */}
            <div className="bg-background border border-border rounded-sm p-6 space-y-4">
              <h2 className="text-xl font-semibold">Basic Information</h2>

              <div className="space-y-2">
                <Label htmlFor="title">
                  Quiz Title <span className="text-destructive">*</span>
                </Label>
                <Input
                  id="title"
                  value={formData.title}
                  onChange={(e) =>
                    setFormData({ ...formData, title: e.target.value })
                  }
                  placeholder="Enter quiz title"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="description">Description</Label>
                <Textarea
                  id="description"
                  value={formData.description}
                  onChange={(e) =>
                    setFormData({ ...formData, description: e.target.value })
                  }
                  placeholder="Enter quiz description"
                  rows={3}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="module">Module</Label>
                <Select
                  value={formData.moduleId || "none"}
                  onValueChange={(value) =>
                    setFormData({ ...formData, moduleId: value })
                  }
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select a module" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">No Module</SelectItem>
                    {modules.map((module) => (
                      <SelectItem key={module.id} value={module.id}>
                        {module.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            {/* Quiz Settings */}
            <div className="bg-background border border-border rounded-sm p-6 space-y-4">
              <h2 className="text-xl font-semibold">Quiz Settings</h2>

              <div className="space-y-2">
                <Label htmlFor="password">Password (Optional)</Label>
                <Input
                  id="password"
                  type="password"
                  value={formData.password}
                  onChange={(e) =>
                    setFormData({ ...formData, password: e.target.value })
                  }
                  placeholder="Leave empty for no password"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Start Date & Time</Label>
                  <DatePicker
                    value={formData.startDate}
                    onChange={(date) => {
                      const newStartDate = date || null;
                      setFormData({ ...formData, startDate: newStartDate });
                      
                      // Validate dates in real-time
                      if (newStartDate && formData.endDate) {
                        if (newStartDate >= formData.endDate) {
                          setDateError("Start date and time must be before end date and time");
                        } else {
                          setDateError(null);
                        }
                      } else {
                        setDateError(null);
                      }
                    }}
                    placeholder="Select start date and time"
                    showTime={true}
                  />
                </div>
                <div className="space-y-2">
                  <Label>End Date & Time</Label>
                  <DatePicker
                    value={formData.endDate}
                    onChange={(date) => {
                      const newEndDate = date || null;
                      setFormData({ ...formData, endDate: newEndDate });
                      
                      // Validate dates in real-time
                      if (formData.startDate && newEndDate) {
                        if (formData.startDate >= newEndDate) {
                          setDateError("Start date and time must be before end date and time");
                        } else {
                          setDateError(null);
                        }
                      } else {
                        setDateError(null);
                      }
                    }}
                    placeholder="Select end date and time"
                    showTime={true}
                  />
                </div>
              </div>
              {dateError && (
                <p className="text-sm text-destructive">{dateError}</p>
              )}

              <div className="space-y-2">
                <Label htmlFor="timeLimit">Time Limit (minutes)</Label>
                <Input
                  id="timeLimit"
                  type="text"
                  inputMode="numeric"
                  value={formData.timeLimit || ""}
                  onChange={(e) => {
                    const value = sanitizeNumberInput(e.target.value, false, false);
                    if (!value) {
                      setFormData({
                        ...formData,
                        timeLimit: null,
                      });
                    } else {
                      const parsed = parseNumber(value, false);
                      setFormData({
                        ...formData,
                        timeLimit: Number.isNaN(parsed) ? null : parsed,
                      });
                    }
                  }}
                  placeholder="Leave empty for no time limit"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="instructions">Instructions</Label>
                <Textarea
                  id="instructions"
                  value={formData.instructions}
                  onChange={(e) =>
                    setFormData({ ...formData, instructions: e.target.value })
                  }
                  placeholder="Enter quiz instructions for students"
                  rows={4}
                />
              </div>

              <div className="space-y-4">
                <div className="flex items-center space-x-2">
                  <Checkbox
                    id="autoSubmit"
                    checked={formData.autoSubmit}
                    onCheckedChange={(checked) =>
                      setFormData({ ...formData, autoSubmit: !!checked })
                    }
                  />
                  <Label htmlFor="autoSubmit" className="cursor-pointer">
                    Auto-submit when time expires
                  </Label>
                </div>

                <div className="flex items-center space-x-2">
                  <Checkbox
                    id="autoGrade"
                    checked={formData.autoGrade}
                    onCheckedChange={(checked) =>
                      setFormData({ ...formData, autoGrade: !!checked })
                    }
                  />
                  <Label htmlFor="autoGrade" className="cursor-pointer">
                    Auto-grade objective questions (multiple choice, true/false, etc.)
                  </Label>
                </div>

                <div className="flex items-center space-x-2">
                  <Checkbox
                    id="allowMultipleAttempts"
                    checked={formData.allowMultipleAttempts}
                    onCheckedChange={(checked) =>
                      setFormData({
                        ...formData,
                        allowMultipleAttempts: !!checked,
                      })
                    }
                  />
                  <Label htmlFor="allowMultipleAttempts" className="cursor-pointer">
                    Allow multiple attempts
                  </Label>
                </div>

                {formData.allowMultipleAttempts && (
                  <div className="space-y-2 ml-6">
                    <Label htmlFor="maxAttempts">Max Attempts</Label>
                    <Input
                      id="maxAttempts"
                      type="text"
                      inputMode="numeric"
                      value={formData.maxAttempts || ""}
                      onChange={(e) => {
                        const value = sanitizeNumberInput(e.target.value, false, false);
                        if (!value) {
                          setFormData({
                            ...formData,
                            maxAttempts: null,
                          });
                        } else {
                          const parsed = parseNumber(value, false);
                          setFormData({
                            ...formData,
                            maxAttempts: Number.isNaN(parsed) ? null : parsed,
                          });
                        }
                      }}
                      placeholder="Leave empty for unlimited"
                    />
                  </div>
                )}

                <div className="flex items-center space-x-2">
                  <Checkbox
                    id="shuffleQuestions"
                    checked={formData.shuffleQuestions}
                    onCheckedChange={(checked) =>
                      setFormData({ ...formData, shuffleQuestions: !!checked })
                    }
                  />
                  <Label htmlFor="shuffleQuestions" className="cursor-pointer">
                    Shuffle questions
                  </Label>
                </div>

                <div className="flex items-center space-x-2">
                  <Checkbox
                    id="shuffleOptions"
                    checked={formData.shuffleOptions}
                    onCheckedChange={(checked) =>
                      setFormData({ ...formData, shuffleOptions: !!checked })
                    }
                  />
                  <Label htmlFor="shuffleOptions" className="cursor-pointer">
                    Shuffle answer options
                  </Label>
                </div>

                <div className="flex items-center space-x-2">
                  <Checkbox
                    id="showResults"
                    checked={formData.showResults}
                    onCheckedChange={(checked) =>
                      setFormData({ ...formData, showResults: !!checked })
                    }
                  />
                  <Label htmlFor="showResults" className="cursor-pointer">
                    Show results after submission
                  </Label>
                </div>

                {formData.showResults && (
                  <div className="space-y-4 ml-6">
                    <p className="text-sm text-muted-foreground">
                      {formData.showResults
                        ? "Results and correct answers will be shown immediately after submission"
                        : "Results and answers will only be shown after you manually release them"}
                    </p>
                    <div className="space-y-2">
                      <Label>Show Results At (Optional)</Label>
                      <DatePicker
                        value={formData.showCorrectAnswersAt}
                        onChange={(date) =>
                          setFormData({
                            ...formData,
                            showCorrectAnswersAt: date || null,
                          })
                        }
                        placeholder="Select date and time (leave empty for immediate)"
                        showTime={true}
                      />
                      <p className="text-xs text-muted-foreground">
                        If set, results and answers will be shown at this specific date/time instead of immediately
                      </p>
                    </div>
                  </div>
                )}

                <div className="space-y-2">
                  <Label htmlFor="passingScore">Passing Score (%)</Label>
                  <Input
                    id="passingScore"
                    type="text"
                    inputMode="numeric"
                    value={formData.passingScore || ""}
                    onChange={(e) => {
                      const value = sanitizeNumberInput(e.target.value, false, false);
                      const numValue = value ? parseNumber(value, false) : null;
                      // Enforce max of 100
                      if (numValue !== null && numValue > 100) {
                        setFormData({
                          ...formData,
                          passingScore: 100,
                        });
                      } else {
                        setFormData({
                          ...formData,
                          passingScore: numValue,
                        });
                      }
                    }}
                    onBlur={(e) => {
                      const value = parseNumber(e.target.value, false);
                      if (!isNaN(value) && value < 0) {
                        setFormData({
                          ...formData,
                          passingScore: 0,
                        });
                      } else if (!isNaN(value) && value > 100) {
                        setFormData({
                          ...formData,
                          passingScore: 100,
                        });
                      }
                    }}
                    placeholder="Leave empty for no passing score"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="questionsPerPage">Questions Per Page</Label>
                  <Select
                    value={
                      formData.questionsPerPage === null
                        ? "all"
                        : formData.questionsPerPage === 1
                        ? "one"
                        : "custom"
                    }
                    onValueChange={(value) => {
                      if (value === "all") {
                        setFormData({ ...formData, questionsPerPage: null });
                      } else if (value === "one") {
                        setFormData({ ...formData, questionsPerPage: 1 });
                      } else {
                        // Keep current value for custom, or set to 1 as default
                        setFormData({
                          ...formData,
                          questionsPerPage: formData.questionsPerPage || 1,
                        });
                      }
                    }}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All questions on one page</SelectItem>
                      <SelectItem value="one">One question per page</SelectItem>
                    </SelectContent>
                  </Select>
                  {formData.questionsPerPage !== null &&
                    formData.questionsPerPage !== 1 && (
                      <Input
                        id="questionsPerPageCustom"
                        type="text"
                        inputMode="numeric"
                        value={formData.questionsPerPage || ""}
                        onChange={(e) => {
                          const value = sanitizeNumberInput(e.target.value, false, false);
                          if (!value) {
                            setFormData({
                              ...formData,
                              questionsPerPage: null,
                            });
                          } else {
                            const parsed = parseNumber(value, false);
                            setFormData({
                              ...formData,
                              questionsPerPage: Number.isNaN(parsed) ? null : parsed,
                            });
                          }
                        }}
                        placeholder="Number of questions per page"
                      />
                    )}
                  <p className="text-xs text-muted-foreground">
                    Choose how many questions to display per page. Leave as "All questions on one page" to show all questions at once.
                  </p>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="navigationMode">Navigation Mode</Label>
                  <Select
                    value={formData.navigationMode}
                    onValueChange={(value: "sequential" | "free") =>
                      setFormData({ ...formData, navigationMode: value })
                    }
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="free">Free Navigation</SelectItem>
                      <SelectItem value="sequential">Sequential (must answer in order)</SelectItem>
                    </SelectContent>
                  </Select>
                  <p className="text-xs text-muted-foreground">
                    {formData.navigationMode === "free"
                      ? "Students can navigate freely between questions and pages."
                      : "Students must answer questions in order and cannot go back to previous questions."}
                  </p>
                </div>

                <Separator />

                <div className="space-y-3">
                  <div className="flex items-start space-x-2">
                    <Checkbox
                      id="enableSecurityMonitoring"
                      checked={formData.enableSecurityMonitoring}
                      onCheckedChange={(checked) =>
                        setFormData({ ...formData, enableSecurityMonitoring: !!checked })
                      }
                      className="mt-1"
                    />
                    <div className="flex-1 space-y-1">
                      <Label htmlFor="enableSecurityMonitoring" className="cursor-pointer font-medium">
                        Enable Advanced Security Monitoring
                      </Label>
                      <p className="text-sm text-muted-foreground">
                        Monitor quiz attempts for unusual activity and potential academic integrity violations.
                      </p>
                      {formData.enableSecurityMonitoring && (
                        <div className="mt-2 p-3 bg-muted rounded-md space-y-1 text-sm">
                          <p className="font-medium">Security features include:</p>
                          <ul className="list-disc list-inside space-y-1 text-muted-foreground ml-2">
                            <li>IP address tracking and change detection</li>
                            <li>Tab switching and window focus monitoring</li>
                            <li>Copy/paste attempt detection</li>
                            <li>Right-click and context menu detection</li>
                            <li>Developer tools detection</li>
                            <li>Print attempt detection</li>
                            <li>Time away from quiz tracking</li>
                          </ul>
                          <p className="text-xs text-muted-foreground mt-2">
                            Students will see a generic "unusual activity detected" warning if violations occur. 
                            Detailed security logs are only visible to instructors.
                          </p>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </Prose>
  );
}

export default function CreateQuizPage() {
  return (
    <Suspense fallback={
      <Prose>
        <div className="min-h-screen bg-background flex items-center justify-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
        </div>
      </Prose>
    }>
      <CreateQuizPageContent />
    </Suspense>
  );
}

