"use client";

import React, { useState, useEffect } from "react";
import { useRouter, useParams } from "next/navigation";
import { ArrowLeft, Save, Loader2, Plus, X, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { Separator } from "@/components/ui/separator";
import { useToast } from "@/components/ui/toast";
import { Prose } from "@/components/reusable/Prose";
import { updateQuestion } from "@/features/quiz/actions/update-question";
import { getQuizByContentId } from "@/features/quiz/queries/get-quiz-by-content-id";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { QuestionType } from "@prisma/client";
import { sanitizeNumberInput, parseNumber } from "@/lib/number-input-utils";

interface QuestionOption {
  id?: string;
  text: string;
  isCorrect: boolean;
  order: number;
}

export default function EditQuestionPage() {
  const { showToast } = useToast();
  const router = useRouter();
  const params = useParams();
  const { courseid, quizid, questionid } = params as {
    courseid: string;
    quizid: string;
    questionid: string;
  };

  const [quiz, setQuiz] = useState<any>(null);
  const [question, setQuestion] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [formData, setFormData] = useState({
    questionText: "",
    questionType: "MULTIPLE_CHOICE" as QuestionType,
    points: 1,
    isRequired: true,
    allowPartialCredit: false,
    maxSelections: null as number | null,
    correctFeedback: "",
    incorrectFeedback: "",
    explanation: "",
  });
  const [pointsInput, setPointsInput] = useState<string>("1");
  const [maxSelectionsInput, setMaxSelectionsInput] = useState<string>("");

  const [options, setOptions] = useState<QuestionOption[]>([]);

  useEffect(() => {
    loadData();
  }, [quizid, questionid]);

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

      // Find the question
      const foundQuestion = quizData.questions.find(
        (q: any) => q.id === questionid
      );
      if (!foundQuestion) {
        showToast("Question not found", "error");
        router.back();
        return;
      }

      setQuestion(foundQuestion);

      // Populate form with existing data
      const points = foundQuestion.points || 1;
      const maxSelections = foundQuestion.maxSelections ?? null;
      setFormData({
        questionText: foundQuestion.questionText || "",
        questionType: foundQuestion.questionType,
        points: points,
        isRequired: foundQuestion.isRequired ?? true,
        allowPartialCredit: foundQuestion.allowPartialCredit ?? false,
        maxSelections: maxSelections,
        correctFeedback: foundQuestion.correctFeedback || "",
        incorrectFeedback: foundQuestion.incorrectFeedback || "",
        explanation: foundQuestion.explanation || "",
      });
      setPointsInput(String(points));
      setMaxSelectionsInput(maxSelections ? String(maxSelections) : "");

      // Populate options
      if (foundQuestion.options && foundQuestion.options.length > 0) {
        setOptions(
          foundQuestion.options.map((opt: any) => ({
            id: opt.id,
            text: opt.text,
            isCorrect: opt.isCorrect,
            order: opt.order,
          }))
        );
      } else if (
        foundQuestion.questionType === "MULTIPLE_CHOICE" ||
        foundQuestion.questionType === "MULTIPLE_SELECT" ||
        foundQuestion.questionType === "TRUE_FALSE"
      ) {
        // Initialize with default options if none exist
        if (foundQuestion.questionType === "TRUE_FALSE") {
          setOptions([
            { text: "True", isCorrect: false, order: 1 },
            { text: "False", isCorrect: false, order: 2 },
          ]);
        } else {
          setOptions([
            { text: "", isCorrect: false, order: 1 },
            { text: "", isCorrect: false, order: 2 },
          ]);
        }
      }
    } catch (error) {
      console.error("Error loading data:", error);
      showToast("Failed to load question data", "error");
    } finally {
      setLoading(false);
    }
  }

  const handleAddOption = () => {
    setOptions([
      ...options,
      { text: "", isCorrect: false, order: options.length + 1 },
    ]);
  };

  const handleRemoveOption = (index: number) => {
    if (options.length <= 2) {
      showToast("At least 2 options are required", "error");
      return;
    }
    const newOptions = options.filter((_, i) => i !== index);
    // Reorder options
    const reorderedOptions = newOptions.map((opt, i) => ({
      ...opt,
      order: i + 1,
    }));
    setOptions(reorderedOptions);
  };

  const handleOptionChange = (
    index: number,
    field: "text" | "isCorrect",
    value: string | boolean
  ) => {
    const newOptions = [...options];
    newOptions[index] = {
      ...newOptions[index],
      [field]: value,
    };
    setOptions(newOptions);
  };

  const handleSubmit = async () => {
    // Validation
    if (!formData.questionText.trim()) {
      showToast("Question text is required", "error");
      return;
    }

    if (
      formData.questionType === "MULTIPLE_CHOICE" ||
      formData.questionType === "MULTIPLE_SELECT" ||
      formData.questionType === "TRUE_FALSE"
    ) {
      const validOptions = options.filter((opt) => opt.text.trim());
      if (validOptions.length < 2) {
        showToast("At least 2 options are required", "error");
        return;
      }

      // For multiple choice, ensure exactly one correct answer
      if (formData.questionType === "MULTIPLE_CHOICE") {
        const correctCount = validOptions.filter((opt) => opt.isCorrect).length;
        if (correctCount !== 1) {
          showToast(
            "Multiple choice questions must have exactly one correct answer",
            "error"
          );
          return;
        }
      }

      // For true/false, ensure exactly 2 options
      if (formData.questionType === "TRUE_FALSE") {
        if (validOptions.length !== 2) {
          showToast("True/False questions must have exactly 2 options", "error");
          return;
        }
        const correctCount = validOptions.filter((opt) => opt.isCorrect).length;
        if (correctCount !== 1) {
          showToast(
            "True/False questions must have exactly one correct answer",
            "error"
          );
          return;
        }
      }
    }

    if (formData.points < 1) {
      showToast("Points must be at least 1", "error");
      return;
    }

    setIsSubmitting(true);

    try {
      const validOptions =
        formData.questionType === "MULTIPLE_CHOICE" ||
        formData.questionType === "MULTIPLE_SELECT" ||
        formData.questionType === "TRUE_FALSE"
          ? options
              .filter((opt) => opt.text.trim())
              .map((opt, index) => ({
                id: opt.id, // Include existing option ID if available
                text: opt.text.trim(),
                isCorrect: opt.isCorrect,
                order: index + 1,
              }))
          : undefined;

      const result = await updateQuestion(questionid, {
        questionText: formData.questionText.trim(),
        questionType: formData.questionType,
        points: formData.points,
        isRequired: formData.isRequired,
        allowPartialCredit: formData.allowPartialCredit,
        maxSelections: formData.maxSelections,
        correctFeedback: formData.correctFeedback.trim() || null,
        incorrectFeedback: formData.incorrectFeedback.trim() || null,
        explanation: formData.explanation.trim() || null,
        options: validOptions,
      });

      if (result.error) {
        showToast(result.error, "error");
        setIsSubmitting(false);
        return;
      }

      showToast("Question updated successfully", "success");
      router.push(`/teacher/courses/${courseid}/quizzes/${quizid}`);
    } catch (error) {
      console.error("Failed to update question:", error);
      showToast(
        error instanceof Error ? error.message : "Failed to update question",
        "error"
      );
      setIsSubmitting(false);
    }
  };

  const needsOptions =
    formData.questionType === "MULTIPLE_CHOICE" ||
    formData.questionType === "MULTIPLE_SELECT" ||
    formData.questionType === "TRUE_FALSE";

  if (loading) {
    return (
      <Prose>
        <div className="flex items-center justify-center min-h-screen">
          <Loader2 className="h-8 w-8 animate-spin" />
        </div>
      </Prose>
    );
  }

  if (!quiz || !question) {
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
                    Edit Question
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
                  onClick={handleSubmit}
                  disabled={isSubmitting}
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
                      <span className="hidden sm:inline">Update Question</span>
                      <span className="sm:hidden">Update</span>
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
            {/* Question Details */}
            <div className="bg-background border border-border rounded-sm p-6 space-y-6">
              <h2 className="text-xl font-semibold">Question Details</h2>

              <div className="space-y-2">
                <Label htmlFor="questionType">
                  Question Type <span className="text-destructive">*</span>
                </Label>
                <Select
                  value={formData.questionType}
                  onValueChange={(value) => {
                    setFormData({ ...formData, questionType: value as QuestionType });
                    // Reset options for new type
                    if (
                      value === "MULTIPLE_CHOICE" ||
                      value === "MULTIPLE_SELECT" ||
                      value === "TRUE_FALSE"
                    ) {
                      if (value === "TRUE_FALSE") {
                        setOptions([
                          { text: "True", isCorrect: false, order: 1 },
                          { text: "False", isCorrect: false, order: 2 },
                        ]);
                      } else {
                        setOptions([
                          { text: "", isCorrect: false, order: 1 },
                          { text: "", isCorrect: false, order: 2 },
                        ]);
                      }
                    }
                  }}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select question type" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="MULTIPLE_CHOICE">Multiple Choice</SelectItem>
                    <SelectItem value="MULTIPLE_SELECT">Multiple Select</SelectItem>
                    <SelectItem value="TRUE_FALSE">True/False</SelectItem>
                    <SelectItem value="SHORT_ANSWER">Short Answer</SelectItem>
                    <SelectItem value="LONG_ANSWER">Long Answer</SelectItem>
                    <SelectItem value="FILE_UPLOAD">File Upload</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="questionText">
                  Question Text <span className="text-destructive">*</span>
                </Label>
                <Textarea
                  id="questionText"
                  value={formData.questionText}
                  onChange={(e) =>
                    setFormData({ ...formData, questionText: e.target.value })
                  }
                  placeholder="Enter your question here..."
                  rows={4}
                  className="w-full"
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-2">
                  <Label htmlFor="points">
                    Points <span className="text-destructive">*</span>
                  </Label>
                  <Input
                    id="points"
                    type="text"
                    inputMode="numeric"
                    value={pointsInput}
                    onChange={(e) => {
                      const value = sanitizeNumberInput(e.target.value, false, false);
                      setPointsInput(value);
                      // Update formData only if we have a valid positive number
                      const numValue = parseNumber(value, false);
                      if (!isNaN(numValue) && numValue > 0) {
                        setFormData({
                          ...formData,
                          points: numValue,
                        });
                      }
                    }}
                    onBlur={(e) => {
                      // Ensure minimum value of 1 when field loses focus
                      const value = parseNumber(e.target.value, false);
                      if (isNaN(value) || value < 1) {
                        setPointsInput("1");
                        setFormData({
                          ...formData,
                          points: 1,
                        });
                      } else {
                        // Sync the input value with formData
                        setPointsInput(String(value));
                      }
                    }}
                    className="w-full"
                  />
                </div>

                <div className="space-y-2">
                  <Label>Required</Label>
                  <div className="flex items-center space-x-2 pt-2">
                    <Checkbox
                      id="isRequired"
                      checked={formData.isRequired}
                      onCheckedChange={(checked) =>
                        setFormData({ ...formData, isRequired: !!checked })
                      }
                    />
                    <Label htmlFor="isRequired" className="cursor-pointer">
                      This question is required
                    </Label>
                  </div>
                </div>
              </div>
            </div>

            {/* Options Section */}
            {needsOptions && (
              <div className="bg-background border border-border rounded-sm p-6 space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="text-xl font-semibold">Answer Options</h2>
                  {formData.questionType !== "TRUE_FALSE" && (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={handleAddOption}
                    >
                      <Plus className="h-4 w-4 mr-2" />
                      Add Option
                    </Button>
                  )}
                </div>

                <div className="space-y-3">
                  {options.map((option, index) => (
                    <div
                      key={index}
                      className="flex items-start gap-3 p-3 border rounded-lg"
                    >
                      <div className="flex-1 space-y-2">
                        <Input
                          value={option.text}
                          onChange={(e) =>
                            handleOptionChange(index, "text", e.target.value)
                          }
                          placeholder={`Option ${index + 1}`}
                          disabled={formData.questionType === "TRUE_FALSE"}
                        />
                        <div className="flex items-center space-x-2">
                          <Checkbox
                            id={`correct-${index}`}
                            checked={option.isCorrect}
                            onCheckedChange={(checked) =>
                              handleOptionChange(index, "isCorrect", !!checked)
                            }
                            disabled={
                              formData.questionType === "MULTIPLE_CHOICE" &&
                              !option.isCorrect &&
                              options.some((opt, i) => i !== index && opt.isCorrect)
                            }
                          />
                          <Label
                            htmlFor={`correct-${index}`}
                            className="cursor-pointer text-sm"
                          >
                            Correct Answer
                          </Label>
                        </div>
                      </div>
                      {formData.questionType !== "TRUE_FALSE" &&
                        options.length > 2 && (
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            onClick={() => handleRemoveOption(index)}
                            className="text-destructive hover:text-destructive"
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        )}
                    </div>
                  ))}
                </div>

                {formData.questionType === "MULTIPLE_SELECT" && (
                  <div className="space-y-4 pt-2">
                    <div className="flex items-center space-x-2">
                      <Checkbox
                        id="allowPartialCredit"
                        checked={formData.allowPartialCredit}
                        onCheckedChange={(checked) =>
                          setFormData({
                            ...formData,
                            allowPartialCredit: !!checked,
                          })
                        }
                      />
                      <Label htmlFor="allowPartialCredit" className="cursor-pointer">
                        Allow partial credit
                      </Label>
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="maxSelections">
                        Maximum Selections (optional)
                      </Label>
                      <Input
                        id="maxSelections"
                        type="text"
                        inputMode="numeric"
                        value={maxSelectionsInput}
                        onChange={(e) => {
                          const value = sanitizeNumberInput(e.target.value, false, false);
                          setMaxSelectionsInput(value);
                          const numValue = parseNumber(value, false);
                          if (value === "") {
                            setFormData({
                              ...formData,
                              maxSelections: null,
                            });
                          } else if (!isNaN(numValue) && numValue > 0) {
                            setFormData({
                              ...formData,
                              maxSelections: numValue,
                            });
                          }
                        }}
                        onBlur={(e) => {
                          const value = parseNumber(e.target.value, false);
                          if (isNaN(value) || value < 1) {
                            setMaxSelectionsInput("");
                            setFormData({
                              ...formData,
                              maxSelections: null,
                            });
                          } else {
                            setMaxSelectionsInput(String(value));
                          }
                        }}
                        placeholder="Leave empty for unlimited"
                        className="w-full"
                      />
                      <p className="text-xs text-muted-foreground">
                        Limit how many options students can select. Leave empty to allow selecting all options.
                      </p>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Feedback Section */}
            <div className="bg-background border border-border rounded-sm p-6 space-y-4">
              <h2 className="text-xl font-semibold">Feedback & Explanation</h2>

              <div className="space-y-2">
                <Label htmlFor="correctFeedback">Correct Answer Feedback</Label>
                <Textarea
                  id="correctFeedback"
                  value={formData.correctFeedback}
                  onChange={(e) =>
                    setFormData({ ...formData, correctFeedback: e.target.value })
                  }
                  placeholder="Feedback shown when answer is correct (optional)"
                  rows={2}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="incorrectFeedback">Incorrect Answer Feedback</Label>
                <Textarea
                  id="incorrectFeedback"
                  value={formData.incorrectFeedback}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      incorrectFeedback: e.target.value,
                    })
                  }
                  placeholder="Feedback shown when answer is incorrect (optional)"
                  rows={2}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="explanation">Explanation</Label>
                <Textarea
                  id="explanation"
                  value={formData.explanation}
                  onChange={(e) =>
                    setFormData({ ...formData, explanation: e.target.value })
                  }
                  placeholder="Explanation shown after quiz completion (optional)"
                  rows={3}
                />
              </div>
            </div>
          </div>
        </div>
      </div>
    </Prose>
  );
}

