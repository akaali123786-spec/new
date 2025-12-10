"use client";

import React, { useState, useEffect } from "react";
import { useRouter, useParams } from "next/navigation";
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
import { updateContent } from "@/features/courses/actions/update-content";
import { updateQuiz } from "@/features/quiz/actions/update-quiz";
import { getQuizByContentId } from "@/features/quiz/queries/get-quiz-by-content-id";
import { getCourseModules } from "@/features/courses/queries/get-course-modules";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { sanitizeNumberInput, parseNumber } from "@/lib/number-input-utils";

export default function EditQuizPage() {
  const { showToast } = useToast();
  const router = useRouter();
  const params = useParams();
  const { courseid, quizid } = params as {
    courseid: string;
    quizid: string;
  };

  const [quiz, setQuiz] = useState<any>(null);
  const [modules, setModules] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [allowPasswordChange, setAllowPasswordChange] = useState(false);

  const [formData, setFormData] = useState({
    title: "",
    description: "",
    moduleId: "none",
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
    showCorrectAnswers: true,
    showCorrectAnswersAt: null as Date | null,
    passingScore: null as number | null,
    instructions: "",
    enableSecurityMonitoring: false,
  });

  const [dateError, setDateError] = useState<string | null>(null);

  useEffect(() => {
    async function loadData() {
      setIsLoading(true);
      try {
        const [quizData, courseModules] = await Promise.all([
          getQuizByContentId(quizid),
          getCourseModules(courseid),
        ]);

        if (!quizData) {
          showToast("Quiz not found", "error");
          router.back();
          return;
        }

        setQuiz(quizData);
        setModules(courseModules);

        // Populate form with existing data
        const quizWithContent = quizData as any; // Type assertion for content property
        const startDate = quizData.startDate ? new Date(quizData.startDate) : null;
        const endDate = quizData.endDate ? new Date(quizData.endDate) : null;
        
        setFormData({
          title: quizWithContent.content?.title || "",
          description: quizWithContent.content?.description || "",
          moduleId: quizWithContent.content?.moduleId || "none",
          isPublished: quizWithContent.content?.isPublished || false,
          password: "", // Don't show existing password
          startDate: startDate,
          endDate: endDate,
          timeLimit: quizData.timeLimit,
          autoSubmit: quizData.autoSubmit,
          autoGrade: quizData.autoGrade ?? true,
          allowMultipleAttempts: quizData.allowMultipleAttempts,
          maxAttempts: quizData.maxAttempts,
          shuffleQuestions: quizData.shuffleQuestions,
          shuffleOptions: quizData.shuffleOptions,
          showResults: quizData.showResults,
          showCorrectAnswers: quizData.showCorrectAnswers ?? true,
          showCorrectAnswersAt: quizData.showCorrectAnswersAt
            ? new Date(quizData.showCorrectAnswersAt)
            : null,
          passingScore: quizData.passingScore,
          instructions: quizData.instructions || "",
          enableSecurityMonitoring: (quizData as any).enableSecurityMonitoring || false,
        });
        
        // Validate dates when loading existing data
        if (startDate && endDate && startDate >= endDate) {
          setDateError("Start date and time must be before end date and time");
        } else {
          setDateError(null);
        }
      } catch (error) {
        console.error("Error loading quiz data:", error);
        showToast("Failed to load quiz data", "error");
      } finally {
        setIsLoading(false);
      }
    }

    if (quizid && courseid) {
      loadData();
    }
  }, [quizid, courseid, router, showToast]);

  const handleSubmit = async (saveAsDraft: boolean) => {
    if (!formData.title.trim()) {
      showToast("Quiz title is required", "error");
      return;
    }

    if (!quiz) {
      showToast("Quiz not found", "error");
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
      // Update the content
      // quizid is the contentId from the route params
      const contentResponse = await updateContent(quizid, {
        title: formData.title.trim(),
        description: formData.description.trim() || undefined,
        moduleId: formData.moduleId === "none" ? null : formData.moduleId,
        isPublished: !saveAsDraft,
      });

      if (!contentResponse.success) {
        showToast("Failed to update content", "error");
        setIsSubmitting(false);
        return;
      }

      // Compute answerReleaseMode based on showCorrectAnswers and showCorrectAnswersAt
      let answerReleaseMode: "immediate" | "scheduled" | "manual";
      if (formData.showCorrectAnswersAt) {
        answerReleaseMode = "scheduled";
      } else if (formData.showCorrectAnswers) {
        answerReleaseMode = "immediate";
      } else {
        answerReleaseMode = "manual";
      }

      // Update quiz settings
      // Build update payload - only include password if password change is enabled
      const quizUpdatePayload: any = {
        startDate: formData.startDate || null,
        endDate: formData.endDate || null,
        timeLimit: formData.timeLimit || null,
        autoSubmit: formData.autoSubmit,
        autoGrade: formData.autoGrade,
        allowMultipleAttempts: formData.allowMultipleAttempts,
        maxAttempts: formData.maxAttempts || null,
        shuffleQuestions: formData.shuffleQuestions,
        shuffleOptions: formData.shuffleOptions,
        showResults: formData.showResults,
        showCorrectAnswers: formData.showCorrectAnswers,
        answerReleaseMode: answerReleaseMode,
        showCorrectAnswersAt: formData.showCorrectAnswersAt || null,
        passingScore: formData.passingScore || null,
        instructions: formData.instructions || undefined,
        enableSecurityMonitoring: formData.enableSecurityMonitoring,
      };
      
      // Only include password in update if password change is enabled
      if (allowPasswordChange) {
        quizUpdatePayload.password = formData.password || null;
      }
      
      const quizResponse = await updateQuiz(quiz.id, quizUpdatePayload);

      if (quizResponse.error) {
        showToast(quizResponse.error, "error");
        setIsSubmitting(false);
        return;
      }

      showToast(
        saveAsDraft ? "Quiz saved as draft!" : "Quiz updated successfully!",
        "success"
      );

      router.push(`/teacher/courses/${courseid}/quizzes/${quizid}`);
    } catch (error) {
      console.error("Failed to update quiz:", error);
      showToast(
        error instanceof Error ? error.message : "Failed to update quiz",
        "error"
      );
      setIsSubmitting(false);
    }
  };

  if (isLoading) {
    return (
      <Prose>
        <div className="min-h-screen bg-background flex items-center justify-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
        </div>
      </Prose>
    );
  }

  if (!quiz) {
    return null;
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
                    Edit Quiz
                  </h1>
                  <p className="text-sm text-muted-foreground truncate">
                    {quiz.content.title}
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
                      <span className="hidden sm:inline">Save as Draft</span>
                      <span className="sm:hidden">Draft</span>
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
                      <span className="hidden sm:inline">Updating...</span>
                    </div>
                  ) : (
                    <>
                      <Save className="h-4 w-4 mr-2" />
                      <span className="hidden sm:inline">Update and Publish Quiz</span>
                      <span className="sm:hidden">Update and Publish</span>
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
                <div className="flex items-center space-x-2 mb-2">
                  <Checkbox
                    id="allowPasswordChange"
                    checked={allowPasswordChange}
                    onCheckedChange={(checked) => {
                      setAllowPasswordChange(!!checked);
                      if (!checked) {
                        // Clear password when disabling password change
                        setFormData({ ...formData, password: "" });
                      }
                    }}
                  />
                  <Label htmlFor="allowPasswordChange" className="cursor-pointer">
                    Change password
                  </Label>
                </div>
                <Input
                  id="password"
                  type="password"
                  value={formData.password}
                  onChange={(e) =>
                    setFormData({ ...formData, password: e.target.value })
                  }
                  placeholder={allowPasswordChange ? "Enter new password (leave empty to remove password)" : "Enable password change to modify"}
                  disabled={!allowPasswordChange}
                  className={!allowPasswordChange ? "opacity-50 cursor-not-allowed" : ""}
                />
                <p className="text-sm text-muted-foreground">
                  {allowPasswordChange 
                    ? "Enter a new password to change it, or leave empty to remove the password."
                    : "Check the box above to enable password changes."}
                </p>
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
                    setFormData({
                      ...formData,
                      timeLimit: value ? parseNumber(value, false) : null,
                    });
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
                        setFormData({
                          ...formData,
                          maxAttempts: value ? parseNumber(value, false) : null,
                        });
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

                <div className="flex items-center space-x-2">
                  <Checkbox
                    id="showCorrectAnswers"
                    checked={formData.showCorrectAnswers}
                    onCheckedChange={(checked) =>
                      setFormData({ ...formData, showCorrectAnswers: !!checked })
                    }
                  />
                  <Label htmlFor="showCorrectAnswers" className="cursor-pointer">
                    Show correct answers
                  </Label>
                </div>

                {formData.showCorrectAnswers && (
                  <div className="space-y-4 ml-6">
                    <p className="text-sm text-muted-foreground">
                      {formData.showCorrectAnswersAt
                        ? "Correct answers will be shown at the scheduled date/time"
                        : "Correct answers will be shown immediately after submission"}
                    </p>
                    <div className="space-y-2">
                      <Label>Show Correct Answers At (Optional)</Label>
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
                        If set, correct answers will be shown at this specific date/time instead of immediately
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

