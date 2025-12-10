"use client";

import React, { useState, useEffect } from "react";
import { useRouter, useParams, useSearchParams } from "next/navigation";
import {
  ArrowLeft,
  Save,
  FileText,
  Calendar,
  Award,
  ChevronDown,
  Upload,
  X,
  File as FileIcon,
  Loader2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import { getCourseDetails } from "@/features/courses/queries/get-course-details";
import { getCourseModules } from "@/features/courses/queries/get-course-modules";
import { getContentById } from "@/features/courses/queries/get-content-by-id";
import { createContent } from "@/features/courses/actions/create-content";
import { createAttachments } from "@/features/courses/actions/create-attachments";
import { ACCEPTED_FILE_TYPES, MAX_FILE_SIZE } from "@/lib/constants";
import { DatePicker } from "@/components/ui/date-picker";
import { useToast } from "@/components/ui/toast";
import { Prose } from "@/components/reusable/Prose";

// Collapsible Card Component
function CollapsibleCard({
  title,
  icon: Icon,
  children,
  defaultOpen = false,
  className,
}: {
  title: string;
  icon: React.ComponentType<any>;
  children: React.ReactNode;
  defaultOpen?: boolean;
  className?: string;
}) {
  const [isOpen, setIsOpen] = useState(defaultOpen);

  return (
    <div className={`bg-background border border-border rounded-sm ${className || ""}`}>
      <div
        className="cursor-pointer hover:bg-muted/50 transition-colors p-6 border-b border-border"
        onClick={() => setIsOpen(!isOpen)}
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <Icon className="h-5 w-5 text-primary" />
            <h3 className="text-lg font-semibold">{title}</h3>
          </div>
          <ChevronDown
            className={`h-4 w-4 transition-transform duration-200 ${
              isOpen ? "rotate-180" : ""
            }`}
          />
        </div>
      </div>
      {isOpen && <div className="p-6">{children}</div>}
    </div>
  );
}

// Form Field Component
function FormField({
  label,
  description,
  error,
  required = false,
  children,
}: {
  label: string;
  description?: string;
  error?: string;
  required?: boolean;
  children: React.ReactNode;
}) {
  return (
    <div className="space-y-2">
      <Label className="text-sm font-medium">
        {label}
        {required && <span className="text-destructive ml-1">*</span>}
      </Label>
      {description && (
        <p className="text-xs text-muted-foreground">{description}</p>
      )}
      {children}
      {error && <p className="text-xs text-destructive">{error}</p>}
    </div>
  );
}

interface AssignmentFormData {
  title: string;
  description: string;
  instructions: string;
  points: number;
  dueDate: Date | null;
  isPublished: boolean;
  isGradeable: boolean;
  allowMultipleSubmissions: boolean;
  moduleId: string;
}

interface AssignmentErrors {
  [key: string]: string;
}

export default function CreateAssignmentPage() {
  const { showToast } = useToast();
  const router = useRouter();
  const params = useParams();
  const searchParams = useSearchParams();
  const courseId = params.courseid as string;
  const moduleIdParam = searchParams.get("moduleId");

  const [courseData, setCourseData] = useState<any>(null);
  const [modules, setModules] = useState<any[]>([]);
  const [formData, setFormData] = useState<AssignmentFormData>({
    title: "",
    description: "",
    instructions: "",
    points: 100,
    dueDate: null,
    isPublished: false,
    isGradeable: true,
    allowMultipleSubmissions: false,
    moduleId: moduleIdParam || "none",
  });

  const [errors, setErrors] = useState<AssignmentErrors>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [isLoadingDuplicate, setIsLoadingDuplicate] = useState(false);
  const [createdContentId, setCreatedContentId] = useState<string | null>(null);
  const [pendingFiles, setPendingFiles] = useState<File[]>([]);
  const [isUploadingAttachments, setIsUploadingAttachments] = useState(false);
  const [message, setMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);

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
        setMessage({ type: "error", text: "Failed to load course data" });
      } finally {
        setIsLoading(false);
      }
    }

    if (courseId) {
      loadData();
    }
  }, [courseId]);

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
          const duplicateContent = await getContentById(duplicateId);
          if (duplicateContent && duplicateContent.contentType === "assignment") {
            // Split description into description and instructions
            const fullDescription = duplicateContent.description || "";
            const parts = fullDescription.split("\n\n");
            const descriptionPart = parts[0] || "";
            const instructionsPart = parts.slice(1).join("\n\n") || "";

            setFormData({
              title: `${duplicateContent.title} (Copy)`,
              description: descriptionPart,
              instructions: instructionsPart,
              points: duplicateContent.maxPoints || 100,
              dueDate: duplicateContent.dueDate ? new Date(duplicateContent.dueDate) : null,
              isPublished: false, // Always start as draft
              isGradeable: duplicateContent.isGradeable ?? true,
              allowMultipleSubmissions: false,
              moduleId: duplicateContent.module?.id || moduleIdParam || "none",
            });
          } else {
            setMessage({ type: "error", text: "Content not found or is not an assignment" });
          }
        } catch (error) {
          console.error("Error loading duplicate content:", error);
          setMessage({ type: "error", text: "Failed to load duplicate content" });
        } finally {
          setIsLoadingDuplicate(false);
        }
      }
      loadDuplicateContent();
    }
  }, [searchParams, moduleIdParam]);

  const updateFormData = (updates: Partial<AssignmentFormData>) => {
    setFormData((prev) => ({ ...prev, ...updates }));
  };

  const validateForm = () => {
    const newErrors: AssignmentErrors = {};

    if (!formData.title.trim()) {
      newErrors.title = "Assignment title is required";
    }

    if (formData.points < 1) {
      newErrors.points = "Points must be at least 1";
    }

    if (formData.dueDate) {
      const now = Date.now();
      const dueTime = formData.dueDate.getTime();
      if (dueTime < now) {
        newErrors.dueDate = "Due date cannot be in the past";
      }
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (saveAsDraft: boolean) => {
    if (!validateForm()) {
      return;
    }

    setIsSubmitting(true);
    setMessage(null);

    try {
      const fullDescription = formData.description
        ? formData.instructions
          ? `${formData.description}\n\n${formData.instructions}`
          : formData.description
        : formData.instructions;

      const assignmentResponse = await createContent(courseId, {
        title: formData.title.trim(),
        description: fullDescription || undefined,
        contentType: "assignment",
        moduleId: formData.moduleId === "none" ? null : formData.moduleId || null,
        isPublished: !saveAsDraft,
        isGradeable: formData.isGradeable,
        maxPoints: formData.isGradeable ? formData.points : undefined,
        dueDate: formData.dueDate ? formData.dueDate.toISOString() : undefined,
        allowMultipleSubmissions: formData.allowMultipleSubmissions,
      });

      if (assignmentResponse.error) {
        const errorMsg = assignmentResponse.error;
        setMessage({ type: "error", text: errorMsg });
        showToast(errorMsg, "error");
        setIsSubmitting(false);
        return;
      }

      // Upload any pending attachments
      if (pendingFiles.length > 0 && assignmentResponse.content?.id) {
        setIsUploadingAttachments(true);
        try {
          const attachmentFormData = new FormData();
          pendingFiles.forEach((file) => {
            attachmentFormData.append("files", file);
          });

          const result = await createAttachments(assignmentResponse.content.id, attachmentFormData);

          if (!result.ok) {
            const errorMsg = result.message || "Assignment created but some attachments failed to upload";
            setMessage({ type: "error", text: errorMsg });
            showToast(errorMsg, "warning");
          } else {
            setPendingFiles([]);
          }
        } catch (error) {
          console.error("Error uploading attachments:", error);
          const errorMsg = "Assignment created but attachments failed to upload. You can add them later.";
          setMessage({ type: "error", text: errorMsg });
          showToast(errorMsg, "warning");
        } finally {
          setIsUploadingAttachments(false);
        }
      }

      const successMsg = saveAsDraft
        ? "Assignment saved as draft!"
        : "Assignment published successfully!";
      setMessage({ type: "success", text: successMsg });
      showToast(successMsg, "success");

      if (saveAsDraft) {
        setCreatedContentId(assignmentResponse.content?.id || null);
        setTimeout(() => {
          const attachmentsSection = document.getElementById("attachments-section");
          if (attachmentsSection) {
            attachmentsSection.scrollIntoView({ behavior: "smooth", block: "start" });
            window.scrollBy(0, -20);
          }
        }, 300);
        router.push(`/teacher/courses/${courseId}/content/${assignmentResponse.content?.id}`);
      } else {
        router.push(`/teacher/courses/${courseId}/content/${assignmentResponse.content?.id}`);
      }
    } catch (error) {
      console.error("Failed to create assignment:", error);
      setMessage({
        type: "error",
        text: error instanceof Error
          ? error.message
          : "Failed to create assignment. Please try again.",
      });
    } finally {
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
                  Create New Assignment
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
                disabled={isSubmitting || isUploadingAttachments || !formData.title.trim()}
                className="h-10 px-4"
              >
                {isSubmitting || isUploadingAttachments ? (
                  <div className="flex items-center">
                    <Loader2 className="h-4 w-4 animate-spin mr-2" />
                    <span className="hidden sm:inline">
                      {isUploadingAttachments ? "Uploading..." : "Saving..."}
                    </span>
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
                disabled={isSubmitting || isUploadingAttachments || !formData.title.trim()}
                className="h-10 px-4 bg-primary hover:bg-primary/90 text-primary-foreground"
              >
                {isSubmitting || isUploadingAttachments ? (
                  <div className="flex items-center">
                    <Loader2 className="h-4 w-4 animate-spin mr-2" />
                    <span className="hidden sm:inline">
                      {isUploadingAttachments ? "Uploading..." : "Publishing..."}
                    </span>
                  </div>
                ) : (
                  <>
                    <Save className="h-4 w-4 mr-2" />
                    <span className="hidden sm:inline">Publish Assignment</span>
                    <span className="sm:hidden">Publish</span>
                  </>
                )}
              </Button>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {message && (
          <div
            className={`mb-4 p-4 rounded-lg ${
              message.type === "success"
                ? "bg-green-50 dark:bg-green-950 border border-green-200 dark:border-green-800 text-green-900 dark:text-green-100"
                : "bg-destructive/10 border border-destructive/50 text-destructive"
            }`}
          >
            {message.text}
          </div>
        )}

        <div className="space-y-8">
          {/* Assignment Details */}
          <div className="bg-background border border-border rounded-sm">
            <div className="p-6 space-y-6">
              <FormField
                label="Assignment Title"
                description="Enter a descriptive title for your assignment"
                error={errors.title}
                required
              >
                <Input
                  value={formData.title}
                  onChange={(e) => updateFormData({ title: e.target.value })}
                  placeholder="e.g., Research Paper - Climate Change"
                  className="w-full"
                />
              </FormField>

              <FormField
                label="Description"
                description="Provide a brief overview of the assignment"
              >
                <Textarea
                  value={formData.description}
                  onChange={(e) =>
                    updateFormData({ description: e.target.value })
                  }
                  placeholder="Enter assignment description..."
                  className="w-full min-h-[120px]"
                  rows={5}
                />
              </FormField>

              <FormField
                label="Instructions"
                description="Detailed instructions for students"
              >
                <Textarea
                  value={formData.instructions}
                  onChange={(e) =>
                    updateFormData({ instructions: e.target.value })
                  }
                  placeholder="Enter detailed instructions..."
                  className="w-full min-h-[160px]"
                  rows={7}
                />
              </FormField>

              <FormField label="Module" description="Select which module this assignment belongs to">
                <Select
                  value={formData.moduleId || "none"}
                  onValueChange={(value) =>
                    updateFormData({ moduleId: value })
                  }
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select module" />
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
              </FormField>
            </div>
          </div>

          {/* Attachments Section */}
          <div id="attachments-section" className="bg-background border border-border rounded-sm">
            <div className="p-6 border-b border-border">
              <h3 className="text-lg font-semibold">Attachments</h3>
            </div>
            <div className="p-6">
              <div className="space-y-4">
                <Label className="text-base font-semibold">Upload Files</Label>
                <div className="border-2 border-dashed border-border rounded-lg p-6">
                  <input
                    id="file-upload-pending"
                    type="file"
                    multiple
                    accept={ACCEPTED_FILE_TYPES.join(",")}
                    onChange={(e) => {
                      const files = e.target.files;
                      if (!files || files.length === 0) return;

                      const newFiles = Array.from(files);
                      const errors: string[] = [];

                      newFiles.forEach((file) => {
                        const fileSizeMB = file.size / (1024 * 1024);
                        if (fileSizeMB > MAX_FILE_SIZE) {
                          errors.push(
                            `"${file.name}": File size (${fileSizeMB.toFixed(2)}MB) exceeds maximum allowed size of ${MAX_FILE_SIZE}MB`
                          );
                        }

                        if (!ACCEPTED_FILE_TYPES.some((type) => type === file.type)) {
                          errors.push(
                            `"${file.name}": File type "${file.type || "unknown"}" is not supported`
                          );
                        }
                      });

                      if (errors.length > 0) {
                        setMessage({ type: "error", text: errors.join(". ") });
                        e.target.value = "";
                        return;
                      }

                      setPendingFiles((prev) => [...prev, ...newFiles]);
                      e.target.value = "";
                    }}
                    className="hidden"
                    disabled={isSubmitting}
                  />
                  <label
                    htmlFor="file-upload-pending"
                    className="flex flex-col items-center justify-center cursor-pointer"
                  >
                    <Upload className="h-8 w-8 text-muted-foreground mb-2" />
                    <span className="text-sm font-medium text-foreground mb-1">
                      Click to upload or drag and drop
                    </span>
                    <span className="text-xs text-muted-foreground">
                      Accepted: PDF, DOC, DOCX, XLS, XLSX, PPT, PPTX, Images, ZIP (Max {MAX_FILE_SIZE}MB)
                    </span>
                  </label>
                </div>

                {pendingFiles.length > 0 && (
                  <div className="space-y-2">
                    {pendingFiles.map((file, index) => (
                      <div
                        key={index}
                        className="flex items-center justify-between p-3 border rounded-lg bg-muted/50"
                      >
                        <div className="flex items-center gap-3 flex-1 min-w-0">
                          <FileIcon className="h-4 w-4 text-muted-foreground flex-shrink-0" />
                          <div className="min-w-0 flex-1">
                            <p className="font-medium text-sm truncate">{file.name}</p>
                            <p className="text-xs text-muted-foreground">
                              {((file.size / (1024 * 1024)).toFixed(2))} MB
                            </p>
                          </div>
                        </div>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => {
                            setPendingFiles((prev) => prev.filter((_, i) => i !== index));
                          }}
                          disabled={isSubmitting}
                          className="flex items-center gap-1 text-destructive hover:text-destructive"
                        >
                          <X className="h-4 w-4" />
                        </Button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Grading & Due Date */}
          <div className="bg-background border border-border rounded-sm">
            <div className="p-6 space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <FormField
                  label="Points"
                  description="Total points possible"
                  error={errors.points}
                  required
                >
                  <Input
                    value={formData.points}
                    onChange={(e) =>
                      updateFormData({
                        points: parseInt(e.target.value) || 100,
                      })
                    }
                    min="1"
                    max="1000"
                    className="w-full"
                  />
                </FormField>

                <FormField
                  label="Due Date"
                  description="When this assignment is due (optional)"
                  error={errors.dueDate}
                >
                  <div className="mt-1">
                    <DatePicker
                      value={formData.dueDate}
                      onChange={(date) =>
                        updateFormData({ dueDate: date || null })
                      }
                      placeholder="Select due date and time"
                      showTime={true}
                    />
                  </div>
                </FormField>
              </div>

              <div className="space-y-3">
                <div className="flex items-center space-x-2">
                  <Checkbox
                    id="isGradeable"
                    checked={formData.isGradeable}
                    onCheckedChange={(checked) =>
                      updateFormData({ isGradeable: checked as boolean })
                    }
                  />
                  <Label
                    htmlFor="isGradeable"
                    className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70"
                  >
                    This assignment is graded
                  </Label>
                </div>
                <div className="flex items-center space-x-2">
                  <Checkbox
                    id="allowMultipleSubmissions"
                    checked={formData.allowMultipleSubmissions}
                    onCheckedChange={(checked) =>
                      updateFormData({ allowMultipleSubmissions: checked as boolean })
                    }
                  />
                  <Label
                    htmlFor="allowMultipleSubmissions"
                    className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70"
                  >
                    Allow multiple submissions
                  </Label>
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

