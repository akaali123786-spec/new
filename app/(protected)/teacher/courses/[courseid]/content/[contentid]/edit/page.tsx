"use client";

import React, { useState, useEffect } from "react";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import {
  ArrowLeft,
  Save,
  Eye,
  Loader2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Separator } from "@/components/ui/separator";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Prose } from "@/components/reusable/Prose";
import { DatePicker } from "@/components/ui/date-picker";
import { getContentById } from "@/features/courses/queries/get-content-by-id";
import { getCourseDetails } from "@/features/courses/queries/get-course-details";
import { getCourseModules } from "@/features/courses/queries/get-course-modules";
import { updateContent } from "@/features/courses/actions/update-content";
import { createAttachments } from "@/features/courses/actions/create-attachments";
import { ACCEPTED_FILE_TYPES, MAX_FILE_SIZE } from "@/lib/constants";
import { Upload, File as FileIcon, Download, Trash2 } from "lucide-react";
import { toastSuccess, toastError } from "@/lib/toast-helpers";
import { sanitizeNumberInput, parseNumber } from "@/lib/number-input-utils";
import { TEACHER_CONTENT_TYPES } from "@/lib/constants";
import { DownloadButton } from "@/components/ui/download-button";

const getContentTypeLabel = (contentType: string): string => {
  switch (contentType) {
    case "homework":
      return "Homework";
    case "assignment":
      return "Assignment";
    case "lecture":
      return "Lecture";
    case "quiz":
      return "Quiz";
    case "exam":
      return "Exam";
    case "project":
      return "Project";
    case "discussion":
      return "Discussion";
    case "reading":
      return "Reading";
    case "video":
      return "Video";
    case "resource":
      return "Resource";
    case "file":
      return "File";
    default:
      return "Content";
  }
};

export default function ContentEditPage() {
  const params = useParams();
  const router = useRouter();
  const searchParams = useSearchParams();
  const { courseid, contentid } = params as {
    courseid: string;
    contentid: string;
  };

  const [content, setContent] = useState<any>(null);
  const [courseData, setCourseData] = useState<any>(null);
  const [lessons, setLessons] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [attachments, setAttachments] = useState<any[]>([]);
  const [uploadingFiles, setUploadingFiles] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);

  // Form state
  const [formData, setFormData] = useState({
    title: "",
    description: "",
    lessonId: "",
    contentType: "",
    isPublished: false,
    isGradeable: false,
    notifyParents: true,
    maxPoints: 0,
    dueDate: null as Date | null,
    url: "",
    duration: "",
  });
  const [maxPointsInput, setMaxPointsInput] = useState<string>("0");

  const [hasChanges, setHasChanges] = useState(false);

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    
    if (files.length === 0) {
      return;
    }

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
      setUploadError(validationErrors.join(". "));
      const fileInput = e.target;
      if (fileInput) {
        fileInput.value = "";
      }
      setUploadingFiles(false);
      return;
    }

    setUploadError(null);
    setUploadingFiles(true);

    try {
      const result = await createAttachments(contentid, files);

      if (!result.success) {
        setUploadError(result.error || "Failed to upload files");
        setUploadingFiles(false);
        return;
      }

      // Update attachments state immediately with the returned attachments
      if (result.attachments && result.attachments.length > 0) {
        // Map the returned attachments to match the expected format
        const newAttachments = result.attachments.map((att: any) => ({
          id: att.id,
          name: att.fileName || att.name,
          fileName: att.fileName || att.name,
          fileSize: att.fileSize,
          fileType: att.fileType,
          url: att.url,
          createdAt: att.createdAt,
        }));
        setAttachments((prev) => [...prev, ...newAttachments]);
        toastSuccess(`${newAttachments.length} file(s) uploaded successfully`);
      } else {
        toastSuccess("Files uploaded successfully");
      }

      // Reset file input
      const fileInput = document.getElementById("file-upload") as HTMLInputElement;
      if (fileInput) {
        fileInput.value = "";
      }
    } catch (error) {
      setUploadError("Failed to upload files. Please try again.");
      toastError("Failed to upload files. Please try again.");
    } finally {
      setUploadingFiles(false);
    }
  };

  useEffect(() => {
    async function loadData() {
      setLoading(true);
      try {
        const [contentData, course, courseModules] = await Promise.all([
          getContentById(contentid),
          getCourseDetails(courseid),
          getCourseModules(courseid),
        ]);

        if (!contentData) {
          setContent(null);
          setLoading(false);
          return;
        }

        setContent(contentData);
        setCourseData(course);
        setLessons(courseModules);
        setAttachments(contentData.attachments || []);

        // Get lessonId from URL params (for new content) or from existing content
        const lessonIdFromUrl = searchParams.get("lessonId");
        const existingLessonId = contentData.module?.id || "none";
        const initialLessonId = lessonIdFromUrl || existingLessonId;

        // Initialize form data
        const maxPoints = contentData.maxPoints || 0;
        setFormData({
          title: contentData.title || "",
          description: contentData.description || "",
          lessonId: initialLessonId,
          contentType: contentData.contentType || "",
          isPublished: contentData.isPublished || false,
          isGradeable: contentData.isGradeable || false,
          notifyParents: true, // Default to false, can be enhanced to read from DB later
          maxPoints: maxPoints,
          dueDate: contentData.dueDate ? new Date(contentData.dueDate) : null,
          url: contentData.url || "",
          duration: contentData.duration ? String(contentData.duration) : "",
        });
        setMaxPointsInput(String(maxPoints));
      } catch (error) {
        // Error loading content data
      } finally {
        setLoading(false);
      }
    }

    if (contentid && courseid) {
      loadData();
    }
  }, [contentid, courseid]);

  // Track changes
  useEffect(() => {
    if (content) {
      const currentLessonId = content.module?.id || "none";
      const hasFormChanges =
        formData.title !== (content.title || "") ||
        formData.description !== (content.description || "") ||
        formData.lessonId !== currentLessonId ||
        formData.contentType !== (content.contentType || "") ||
        formData.isPublished !== (content.isPublished || false) ||
        formData.isGradeable !== (content.isGradeable || false) ||
        formData.maxPoints !== (content.maxPoints || 0) ||
        (formData.dueDate ? formData.dueDate.getTime() : null) !==
          (content.dueDate ? new Date(content.dueDate).getTime() : null) ||
        formData.url !== (content.url || "") ||
        formData.duration !== (content.duration ? String(content.duration) : "");

      setHasChanges(hasFormChanges);
    }
  }, [formData, content]);

  const handleInputChange = (field: string, value: any) => {
    setFormData((prev) => ({
      ...prev,
      [field]: value,
    }));
  };

  const handleSave = async () => {
    if (!content || isSaving) return;

    setIsSaving(true);
    try {
      await updateContent(content.id, {
        title: formData.title,
        description: formData.description,
        moduleId: formData.lessonId === "none" ? null : formData.lessonId || null,
        contentType: formData.contentType,
        isPublished: formData.isPublished,
        isGradeable: formData.isGradeable,
        notifyParents: formData.notifyParents,
        maxPoints: formData.isGradeable ? formData.maxPoints : undefined,
        dueDate: formData.dueDate ? formData.dueDate.toISOString() : undefined,
        url: formData.url || undefined,
        duration: formData.duration ? parseInt(formData.duration) : undefined,
      });

      // Reload content to get updated data
      const updated = await getContentById(contentid);
      setContent(updated);
      setHasChanges(false);

      toastSuccess("Content updated successfully");
      // Redirect to view page
      router.push(`/teacher/courses/${courseid}/content/${contentid}`);
    } catch (error) {
      toastError("Failed to update content. Please try again.");
    } finally {
      setIsSaving(false);
    }
  };

  const handleCancel = () => {
    if (hasChanges) {
      if (confirm("You have unsaved changes. Are you sure you want to leave?")) {
        router.push(`/teacher/courses/${courseid}/content/${contentid}`);
      }
    } else {
      router.push(`/teacher/courses/${courseid}/content/${contentid}`);
    }
  };

  if (loading) {
    return (
      <Prose className="aeonik">
        <div className="min-h-screen bg-background flex items-center justify-center">
          <div className="text-center">
            <div className="animate-pulse text-lg">Loading content...</div>
          </div>
        </div>
      </Prose>
    );
  }

  if (!content) {
    return (
      <Prose className="aeonik">
        <div className="min-h-screen bg-background flex items-center justify-center">
          <div className="text-center max-w-md">
            <h1 className="text-2xl font-bold text-foreground mb-2">
              Content Not Found
            </h1>
            <p className="text-muted-foreground mb-2">
              The content you're looking for doesn't exist or has been removed.
            </p>
            <p className="text-xs text-muted-foreground mb-4 font-mono">
              Content ID: {contentid}
            </p>
            <p className="text-sm text-muted-foreground mb-4">
              Please check the server terminal for detailed error logs.
            </p>
            <div className="flex gap-2 justify-center">
              <Button onClick={() => router.push(`/teacher/courses/${courseid}`)}>
              <ArrowLeft className="mr-2 h-4 w-4" />
                Back to Course
            </Button>
            </div>
          </div>
        </div>
      </Prose>
    );
  }

  return (

      <div className="min-h-screen max-w-[68rem] mx-auto bg-background">
        {/* Header */}
        <div className="border-b border-border bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
          <div className="max-w-screen-xl mx-auto px-4 py-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-4">
                <Button variant="ghost" size="sm" onClick={handleCancel}>
                  <ArrowLeft className="mr-2 h-4 w-4" />
                  Cancel
                </Button>
                <Separator orientation="vertical" className="h-6" />
                <div>
                  <h1 className="text-xl font-semibold text-foreground">
                    Edit Content
                  </h1>
                  <p className="text-sm text-muted-foreground">
                    {courseData?.title || "Course"} • {getContentTypeLabel(content.contentType)}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                {hasChanges && (
                  <Badge variant="secondary">Unsaved Changes</Badge>
                )}
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() =>
                    router.push(
                      `/teacher/courses/${courseid}/content/${contentid}`
                    )
                  }
                >
                  <Eye className="mr-2 h-4 w-4" />
                  Preview
                </Button>
                <Button
                  size="sm"
                  onClick={handleSave}
                  disabled={!hasChanges}
                >
                  {isSaving ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Saving...
                    </>
                  ) : (
                    <>
                      <Save className="mr-2 h-4 w-4" />
                      Save
                    </>
                  )}
                </Button>
              </div>
            </div>
          </div>
        </div>

        {/* Content */}
        <div className="max-w-screen-xl mx-auto px-4 py-8">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            {/* Main Content */}
            <div className="lg:col-span-2 space-y-6">
              {/* Basic Information */}
              <Card>
                <CardHeader>
                  <CardTitle>Basic Information</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div>
                    <Label htmlFor="title">Title *</Label>
                    <Input
                      id="title"
                      value={formData.title}
                      onChange={(e) => handleInputChange("title", e.target.value)}
                      placeholder="Enter content title"
                      className="mt-1"
                    />
                  </div>

                  <div>
                    <Label htmlFor="description">Description</Label>
                    <Textarea
                      id="description"
                      value={formData.description}
                      onChange={(e) =>
                        handleInputChange("description", e.target.value)
                      }
                      placeholder="Enter content description"
                      className="mt-1"
                      rows={3}
                    />
                  </div>

                  {(formData.contentType === "url" ||
                    formData.contentType === "video" ||
                    formData.contentType === "resource" ||
                    formData.contentType === "file") && (
                    <div>
                      <Label htmlFor="url">URL</Label>
                      <Input
                        id="url"
                        type="url"
                        value={formData.url}
                        onChange={(e) => handleInputChange("url", e.target.value)}
                        placeholder="https://example.com"
                        className="mt-1"
                      />
                    </div>
                  )}

                  {(formData.contentType === "lecture" ||
                    formData.contentType === "video" ||
                    formData.contentType === "reading") && (
                    <div>
                      <Label htmlFor="duration">Duration (minutes)</Label>
                      <Input
                        id="duration"
                        type="text"
                        inputMode="numeric"
                        value={formData.duration}
                        onChange={(e) => {
                          const value = sanitizeNumberInput(e.target.value, false, false);
                          handleInputChange("duration", value);
                        }}
                        placeholder="60"
                        className="mt-1"
                      />
                    </div>
                  )}

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <Label htmlFor="lesson">Lesson</Label>
                      <Select
                        value={formData.lessonId || "none"}
                        onValueChange={(value) =>
                          handleInputChange("lessonId", value === "none" ? "" : value)
                        }
                      >
                        <SelectTrigger className="mt-1">
                          <SelectValue placeholder="Select lesson" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="none">No Lesson</SelectItem>
                          {lessons.map((lesson) => (
                            <SelectItem key={lesson.id} value={lesson.id}>
                              {lesson.name || lesson.title}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>

                    <div>
                      <Label htmlFor="contentType">Content Type</Label>
                      <Select
                        value={formData.contentType}
                        onValueChange={(value) =>
                          handleInputChange("contentType", value)
                        }
                      >
                        <SelectTrigger className="mt-1">
                          <SelectValue placeholder="Select type" />
                        </SelectTrigger>
                        <SelectContent>
                          {TEACHER_CONTENT_TYPES.filter(
                            (type) =>
                              type.value !== "video" &&
                              type.value !== "resource" &&
                              type.value !== "discussion"
                          ).map((type) => (
                            <SelectItem key={type.value} value={type.value}>
                              {type.label}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* File Upload Section - Available for all content types */}
              {formData.contentType && (
                <Card>
                  <CardHeader>
                    <CardTitle>Attachments</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    {/* Existing Attachments */}
                    {attachments.length > 0 && (
                      <div className="space-y-2">
                        <Label>Uploaded Files ({attachments.length})</Label>
                        <div className="space-y-2">
                          {attachments.map((attachment) => {
                            const fileName = attachment.name || attachment.fileName || "Unknown file";
                            const fileSize = attachment.fileSize 
                              ? `${(attachment.fileSize / 1024).toFixed(1)} KB` 
                              : "";
                            
                            return (
                            <div
                              key={attachment.id}
                                className="flex items-center justify-between p-3 border rounded-lg bg-muted/50 hover:bg-muted/80 transition-colors"
                            >
                                <div className="flex items-center gap-3 flex-1 min-w-0">
                                  <FileIcon className="h-4 w-4 text-muted-foreground flex-shrink-0" />
                                  <div className="min-w-0 flex-1">
                                    <p className="font-medium text-sm truncate">{fileName}</p>
                                    {fileSize && (
                                      <p className="text-xs text-muted-foreground">{fileSize}</p>
                                    )}
                                  </div>
                                </div>
                                <div className="flex items-center gap-2 flex-shrink-0">
                                  {attachment.id && (
                                    <DownloadButton
                                      variant="ghost"
                                      size="sm"
                                      attachmentId={attachment.id}
                                      filename={fileName}
                                    />
                                  )}
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    )}

                    {/* File Upload */}
                    <div className="space-y-3">
                      <Label htmlFor="file-upload">Upload Files</Label>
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

                      {/* Upload Status */}
                      {uploadingFiles && (
                        <div className="flex items-center justify-center py-4">
                          <div className="flex items-center gap-2">
                            <Loader2 className="h-4 w-4 animate-spin text-primary" />
                            <span className="text-sm text-muted-foreground">Uploading files...</span>
                          </div>
                        </div>
                      )}

                      {/* Upload Error */}
                      {uploadError && (
                        <div className="p-3 border border-destructive/50 bg-destructive/10 rounded-lg">
                          <p className="text-sm text-destructive">{uploadError}</p>
                        </div>
                      )}
                    </div>
                  </CardContent>
                </Card>
              )}

              {/* Grading Settings */}
              {formData.isGradeable && (
                <Card>
                  <CardHeader>
                    <CardTitle>Grading Settings</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <Label htmlFor="points">Points</Label>
                        <Input
                          id="points"
                          type="text"
                          inputMode="numeric"
                          value={maxPointsInput}
                          onChange={(e) => {
                            const value = sanitizeNumberInput(e.target.value, false, false);
                            setMaxPointsInput(value);
                            // Update formData only if we have a valid non-negative number
                            const numValue = parseNumber(value, false);
                            if (!isNaN(numValue) && numValue >= 0) {
                              handleInputChange("maxPoints", numValue);
                            }
                          }}
                          onBlur={(e) => {
                            // Ensure minimum value of 0 when field loses focus
                            const value = parseNumber(e.target.value, false);
                            if (isNaN(value) || value < 0) {
                              setMaxPointsInput("0");
                              handleInputChange("maxPoints", 0);
                            } else {
                              // Sync the input value with formData
                              setMaxPointsInput(String(value));
                            }
                          }}
                          placeholder="0"
                          className="mt-1"
                        />
                      </div>

                      <div>
                        <Label htmlFor="dueDate">Due Date</Label>
                        <div className="mt-1">
                          <DatePicker
                            id="dueDate"
                            value={formData.dueDate}
                            onChange={(date) =>
                              handleInputChange("dueDate", date || null)
                            }
                            placeholder="Select due date and time"
                            showTime={true}
                          />
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              )}
            </div>

            {/* Sidebar */}
            <div className="space-y-6">
              {/* Publishing Settings */}
              <Card>
                <CardHeader>
                  <CardTitle>Publishing</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="flex items-center space-x-2">
                    <Checkbox
                      id="published"
                      checked={formData.isPublished}
                      onCheckedChange={(checked) =>
                        handleInputChange("isPublished", checked)
                      }
                    />
                    <div className="grid gap-1.5 leading-none">
                      <Label
                        htmlFor="published"
                        className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70"
                      >
                        Published
                      </Label>
                      <p className="text-xs text-muted-foreground">
                        Make this content visible to students
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center space-x-2">
                    <Checkbox
                      id="gradeable"
                      checked={formData.isGradeable}
                      onCheckedChange={(checked) =>
                        handleInputChange("isGradeable", checked)
                      }
                    />
                    <div className="grid gap-1.5 leading-none">
                      <Label
                        htmlFor="gradeable"
                        className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70"
                      >
                        Gradeable
                      </Label>
                      <p className="text-xs text-muted-foreground">
                        This content can be graded
                      </p>
                    </div>
                  </div>

                  <Separator />

                  <div className="flex items-center space-x-2">
                    <Checkbox
                      id="notifyParents"
                      checked={formData.notifyParents}
                      onCheckedChange={(checked) =>
                        handleInputChange("notifyParents", checked)
                      }
                    />
                    <div className="grid gap-1.5 leading-none">
                      <Label
                        htmlFor="notifyParents"
                        className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70"
                      >
                        Notify Parents
                      </Label>
                      <p className="text-xs text-muted-foreground">
                        Send notification to parents about this content
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Content Info */}
              <Card>
                <CardHeader>
                  <CardTitle>Information</CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-muted-foreground">Created</span>
                    <span className="text-foreground">
                      {new Date(content.createdAt).toLocaleDateString()}
                    </span>
                  </div>

                  <div className="flex items-center justify-between text-sm">
                    <span className="text-muted-foreground">Last Updated</span>
                    <span className="text-foreground">
                      {new Date(content.updatedAt).toLocaleDateString()}
                    </span>
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>
        </div>
      </div>
  );
}

