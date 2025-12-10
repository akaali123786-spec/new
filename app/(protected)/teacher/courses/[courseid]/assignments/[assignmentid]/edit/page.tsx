"use client";

import React, { useState, useEffect } from "react";
import { useRouter, useParams } from "next/navigation";
import {
  ArrowLeft,
  Save,
  FileText,
  Award,
  ChevronDown,
  Eye,
  Loader2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import { Badge } from "@/components/ui/badge";
import { getContentById } from "@/features/courses/queries/get-content-by-id";
import { getCourseDetails } from "@/features/courses/queries/get-course-details";
import { getCourseModules } from "@/features/courses/queries/get-course-modules";
import { updateContent } from "@/features/courses/actions/update-content";
import { createAttachments } from "@/features/courses/actions/create-attachments";
import { ACCEPTED_FILE_TYPES, MAX_FILE_SIZE } from "@/lib/constants";
import { File as FileIcon, Upload, X } from "lucide-react";
import { DatePicker } from "@/components/ui/date-picker";
import { Prose } from "@/components/reusable/Prose";
import { sanitizeNumberInput, parseNumber } from "@/lib/number-input-utils";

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
    <Card className={className}>
      <CardHeader
        className="cursor-pointer hover:bg-muted/50 transition-colors"
        onClick={() => setIsOpen(!isOpen)}
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <Icon className="h-5 w-5 text-primary" />
            <CardTitle className="text-lg">{title}</CardTitle>
          </div>
          <ChevronDown
            className={`h-4 w-4 transition-transform duration-200 ${
              isOpen ? "rotate-180" : ""
            }`}
          />
        </div>
      </CardHeader>
      {isOpen && <CardContent>{children}</CardContent>}
    </Card>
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

export default function EditAssignmentPage() {
  const router = useRouter();
  const params = useParams();
  const { courseid, assignmentid } = params as {
    courseid: string;
    assignmentid: string;
  };

  const [content, setContent] = useState<any>(null);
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
    moduleId: "none",
  });
  const [pointsInput, setPointsInput] = useState<string>("100");

  const [errors, setErrors] = useState<AssignmentErrors>({});
  const [isSaving, setIsSaving] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [hasChanges, setHasChanges] = useState(false);
  const [message, setMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);
  const [attachments, setAttachments] = useState<any[]>([]);
  const [uploadingFiles, setUploadingFiles] = useState(false);
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);

  useEffect(() => {
    async function loadData() {
      setIsLoading(true);
      try {
        const [contentData, course, courseModules] = await Promise.all([
          getContentById(assignmentid),
          getCourseDetails(courseid),
          getCourseModules(courseid),
        ]);

        if (!contentData || contentData.contentType !== "assignment") {
          setMessage({ type: "error", text: "Assignment not found" });
          router.push(`/teacher/courses/${courseid}`);
          return;
        }

        setContent(contentData);
        setCourseData(course);
        setModules(courseModules);
        setAttachments(contentData.attachments || []);

        const fullDescription = contentData.description || "";
        const parts = fullDescription.split("\n\n");
        const descriptionPart = parts[0] || "";
        const instructionsPart = parts.slice(1).join("\n\n") || "";

        const points = contentData.maxPoints || 100;
        setFormData({
          title: contentData.title || "",
          description: descriptionPart,
          instructions: instructionsPart,
          points: points,
          dueDate: contentData.dueDate
            ? new Date(contentData.dueDate)
            : null,
          isPublished: contentData.isPublished || false,
          isGradeable: contentData.isGradeable || false,
          allowMultipleSubmissions: contentData.allowMultipleSubmissions || false,
          moduleId: contentData.module?.id || "none",
        });
        setPointsInput(String(points));
      } catch (error) {
        console.error("Error loading assignment data:", error);
        setMessage({ type: "error", text: "Failed to load assignment data" });
      } finally {
        setIsLoading(false);
      }
    }

    if (assignmentid && courseid) {
      loadData();
    }
  }, [assignmentid, courseid, router]);

  useEffect(() => {
    if (content) {
      const fullDescription = content.description || "";
      const parts = fullDescription.split("\n\n");
      const descriptionPart = parts[0] || "";
      const instructionsPart = parts.slice(1).join("\n\n") || "";

      const hasFormChanges =
        formData.title !== (content.title || "") ||
        formData.description !== descriptionPart ||
        formData.instructions !== instructionsPart ||
        formData.moduleId !== (content.module?.id || "none") ||
        formData.isPublished !== (content.isPublished || false) ||
        formData.isGradeable !== (content.isGradeable || false) ||
        formData.allowMultipleSubmissions !== (content.allowMultipleSubmissions || false) ||
        formData.points !== (content.maxPoints || 100) ||
        (formData.dueDate ? formData.dueDate.getTime() : null) !== (content.dueDate
            ? new Date(content.dueDate).getTime()
            : null);

      setHasChanges(hasFormChanges);
    }
  }, [formData, content]);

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

  const handleSave = async () => {
    if (!content || !validateForm()) return;

    setIsSaving(true);
    setMessage(null);

    try {
      const fullDescription = formData.description
        ? formData.instructions
          ? `${formData.description}\n\n${formData.instructions}`
          : formData.description
        : formData.instructions;

      await updateContent(content.id, {
        title: formData.title.trim(),
        description: fullDescription || undefined,
        moduleId: formData.moduleId === "none" ? null : formData.moduleId || null,
        isPublished: formData.isPublished,
        isGradeable: formData.isGradeable,
        maxPoints: formData.isGradeable ? formData.points : undefined,
        dueDate: formData.dueDate ? formData.dueDate.toISOString() : undefined,
        allowMultipleSubmissions: formData.allowMultipleSubmissions,
      });

      const updated = await getContentById(assignmentid);
      setContent(updated);
      setAttachments(updated.attachments || []);
      setHasChanges(false);

      setMessage({ type: "success", text: "Assignment updated successfully!" });
      
      // Redirect to view page after a short delay
      setTimeout(() => {
        router.push(`/teacher/courses/${courseid}/content/${assignmentid}`);
      }, 1000);
    } catch (error) {
      console.error("Error updating assignment:", error);
      setMessage({
        type: "error",
        text: error instanceof Error
          ? error.message
          : "Failed to update assignment. Please try again.",
      });
    } finally {
      setIsSaving(false);
    }
  };

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;

    // Validate files before upload
    const validationErrors: string[] = [];
    files.forEach((file) => {
      const fileSizeMB = file.size / (1024 * 1024);
      if (fileSizeMB > MAX_FILE_SIZE) {
        validationErrors.push(
          `"${file.name}": File size is ${fileSizeMB.toFixed(2)}MB, which exceeds the maximum allowed size of ${MAX_FILE_SIZE}MB`
        );
      }
      if (!ACCEPTED_FILE_TYPES.some((type) => type === file.type)) {
        validationErrors.push(
          `"${file.name}": File type "${file.type || "unknown"}" is not supported. Accepted types: PDF, DOC, DOCX, XLS, XLSX, PPT, PPTX, Images, ZIP`
        );
      }
    });

    if (validationErrors.length > 0) {
      setMessage({ type: "error", text: validationErrors.join(". ") });
      const fileInput = e.target;
      if (fileInput) {
        fileInput.value = "";
      }
      return;
    }

    setSelectedFiles(files);
    setUploadingFiles(true);
    setMessage(null);

    try {
      const formData = new FormData();
      files.forEach((file) => {
        formData.append("files", file);
      });

      const result = await createAttachments(assignmentid, formData);

      if (!result.ok) {
        setMessage({ type: "error", text: result.message });
        setUploadingFiles(false);
        return;
      }

      const contentData = await getContentById(assignmentid);
      if (contentData) {
        setAttachments(contentData.attachments || []);
      }

      setSelectedFiles([]);
      const fileInput = document.getElementById("file-upload") as HTMLInputElement;
      if (fileInput) {
        fileInput.value = "";
      }
      setMessage({ type: "success", text: "Files uploaded successfully!" });
    } catch (error) {
      console.error("Error uploading files:", error);
      setMessage({ type: "error", text: "Failed to upload files. Please try again." });
    } finally {
      setUploadingFiles(false);
    }
  };

  const handleCancel = () => {
    if (hasChanges) {
      if (confirm("You have unsaved changes. Are you sure you want to leave?")) {
        router.push(`/teacher/courses/${courseid}/content/${assignmentid}`);
      }
    } else {
      router.push(`/teacher/courses/${courseid}/content/${assignmentid}`);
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

  if (!content) {
    return (
      <Prose>
        <div className="min-h-screen bg-background flex items-center justify-center">
          <div className="text-center">
            <h1 className="text-2xl font-bold text-foreground mb-2">
              Assignment Not Found
            </h1>
            <p className="text-muted-foreground mb-4">
              The assignment you're looking for doesn't exist or has been removed.
            </p>
            <Button onClick={() => router.back()}>
              <ArrowLeft className="mr-2 h-4 w-4" />
              Go Back
            </Button>
          </div>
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
                onClick={handleCancel}
                disabled={isSaving}
                className="h-10 px-3 shrink-0"
              >
                <ArrowLeft className="h-4 w-4 mr-2" />
                Cancel
              </Button>
              <Separator orientation="vertical" className="h-6" />
              <div className="min-w-0 flex-1">
                <h1 className="text-xl font-semibold text-foreground truncate">
                  Edit Assignment
                </h1>
                <p className="text-sm text-muted-foreground truncate">
                  {courseData?.title || "Course"} • {content.contentType}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3 shrink-0">
              {hasChanges && (
                <Badge variant="secondary">Unsaved Changes</Badge>
              )}
              <Button
                variant="outline"
                size="sm"
                onClick={() =>
                  router.push(
                    `/teacher/courses/${courseid}/content/${assignmentid}`
                  )
                }
              >
                <Eye className="mr-2 h-4 w-4" />
                Preview
              </Button>
              <Button
                onClick={handleSave}
                disabled={!hasChanges || isSaving}
                className="h-10 px-4 bg-primary hover:bg-primary/90 text-primary-foreground"
              >
                {isSaving ? (
                  <div className="flex items-center">
                    <Loader2 className="h-4 w-4 animate-spin mr-2" />
                    <span className="hidden sm:inline">Saving...</span>
                  </div>
                ) : (
                  <>
                    <Save className="h-4 w-4 mr-2" />
                    <span className="hidden sm:inline">Save Changes</span>
                    <span className="sm:hidden">Save</span>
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
          <CollapsibleCard
            title="Assignment Details"
            icon={FileText}
            defaultOpen={true}
          >
            <div className="space-y-6">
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

              <FormField
                label="Module"
                description="Select which module this assignment belongs to"
              >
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
          </CollapsibleCard>

          {/* Attachments */}
          <Card>
            <CardHeader>
              <CardTitle>Attachments</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {attachments.length > 0 && (
                  <div className="space-y-2">
                    <Label>Uploaded Files</Label>
                    <div className="space-y-2">
                      {attachments.map((attachment) => (
                        <div
                          key={attachment.id}
                          className="flex items-center justify-between p-3 border rounded-lg bg-muted/50"
                        >
                          <div className="flex items-center gap-3 flex-1 min-w-0">
                            <FileIcon className="h-4 w-4 text-muted-foreground flex-shrink-0" />
                            <div className="min-w-0 flex-1">
                              <p className="font-medium text-sm truncate">{attachment.name}</p>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                <div className="space-y-3">
                  <Label className="text-base font-semibold">Upload Files</Label>
                  <div className="border-2 border-dashed border-border rounded-lg p-6">
                    <input
                      id="file-upload"
                      type="file"
                      multiple
                      accept={ACCEPTED_FILE_TYPES.join(",")}
                      onChange={handleFileSelect}
                      className="hidden"
                    />
                    <label
                      htmlFor="file-upload"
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

                  {uploadingFiles && (
                    <div className="flex items-center justify-center py-4">
                      <div className="flex items-center gap-2">
                        <Loader2 className="h-4 w-4 animate-spin text-primary" />
                        <span className="text-sm text-muted-foreground">Uploading files...</span>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Grading & Due Date */}
          <CollapsibleCard
            title="Grading & Timeline"
            icon={Award}
            defaultOpen={true}
          >
            <div className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <FormField
                  label="Points"
                  description="Total points possible"
                  error={errors.points}
                  required
                >
                  <Input
                    type="text"
                    inputMode="numeric"
                    value={pointsInput}
                    onChange={(e) => {
                      const value = sanitizeNumberInput(e.target.value, false, false);
                      setPointsInput(value);
                      // Update formData only if we have a valid positive number
                      const numValue = parseNumber(value, false);
                      if (!isNaN(numValue) && numValue > 0) {
                        updateFormData({
                          points: numValue,
                        });
                      }
                    }}
                    onBlur={(e) => {
                      // Ensure minimum value of 1 when field loses focus
                      const value = parseNumber(e.target.value, false);
                      if (isNaN(value) || value < 1) {
                        setPointsInput("100");
                        updateFormData({
                          points: 100,
                        });
                      } else {
                        // Sync the input value with formData
                        setPointsInput(String(value));
                      }
                    }}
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
          </CollapsibleCard>
        </div>
      </div>
    </div>
    </Prose>
  );
}

