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
  Lock,
  Unlock,
  CheckCircle,
  AlertCircle,
  Loader2,
  Upload,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { getContentById } from "@/features/courses/queries/get-content-by-id";
import { getCourseDetails } from "@/features/courses/queries/get-course-details";
import { getAssignmentSubmissions } from "@/features/submissions/queries/get-assignment-submissions";
import { getSubmissionById } from "@/features/submissions/queries/get-submission-by-id";
import { gradeSubmission } from "@/features/submissions/actions/grade-submission";
import { toggleSubmissionLock } from "@/features/submissions/actions/toggle-submission-lock";
import { useToast } from "@/components/ui/toast";
import { DownloadButton } from "@/components/ui/download-button";
import { sanitizeNumberInput, parseNumber } from "@/lib/number-input-utils";

export default function GradeSubmissionPage() {
  const { showToast } = useToast();
  const params = useParams();
  const router = useRouter();
  const { courseid, assignmentid, submissionid } = params as {
    courseid: string;
    assignmentid: string;
    submissionid: string;
  };

  const [assignment, setAssignment] = useState<any>(null);
  const [course, setCourse] = useState<any>(null);
  const [submission, setSubmission] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [togglingLock, setTogglingLock] = useState(false);
  const [message, setMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);

  const [grade, setGrade] = useState("");
  const [feedback, setFeedback] = useState("");
  const [uploadingAnnotatedFile, setUploadingAnnotatedFile] = useState(false);
  const [annotatedFile, setAnnotatedFile] = useState<File | null>(null);

  useEffect(() => {
    async function loadData() {
      setLoading(true);
      try {
        const [assignmentData, courseData, submissionData] = await Promise.all([
          getContentById(assignmentid),
          getCourseDetails(courseid),
          getSubmissionById(submissionid).catch(() => null),
        ]);

        if (assignmentData?.contentType !== "assignment") {
          setMessage({ type: "error", text: "This content is not an assignment" });
          router.push(`/teacher/courses/${courseid}`);
          return;
        }

        if (!submissionData) {
          setMessage({ type: "error", text: "Submission not found" });
          router.push(
            `/teacher/courses/${courseid}/assignments/${assignmentid}/submissions`
          );
          return;
        }

        setAssignment(assignmentData);
        setCourse(courseData);
        setSubmission(submissionData);
        setGrade(submissionData.grade?.toString() || "");
        setFeedback(submissionData.feedback || "");
      } catch (error) {
        console.error("Error loading data:", error);
        setMessage({ type: "error", text: "Failed to load submission" });
      } finally {
        setLoading(false);
      }
    }

    if (assignmentid && courseid && submissionid) {
      loadData();
    }
  }, [assignmentid, courseid, submissionid, router]);

  const handleSave = async () => {
    if (!assignment || !submission) return;

    setSaving(true);
    setMessage(null);
    try {
      const gradeValue = grade.trim() ? parseInt(grade.trim()) : undefined;

      if (gradeValue !== undefined) {
        const maxPoints = assignment.maxPoints || 100;
        if (gradeValue < 0 || gradeValue > maxPoints) {
          setMessage({ type: "error", text: `Grade must be between 0 and ${maxPoints}` });
          setSaving(false);
          return;
        }
      }

      const result = await gradeSubmission(submissionid, {
        grade: gradeValue,
        feedback: feedback.trim() || undefined,
      });

      if (result.error) {
        setMessage({ type: "error", text: result.error });
        showToast(result.error, "error");
        setSaving(false);
        return;
      }

      const successMsg = "Grade saved successfully";
      setMessage({ type: "success", text: successMsg });
      showToast(successMsg, "success");
      const updated = await getAssignmentSubmissions(assignmentid);
      const updatedSubmission = updated.find((s: any) => s.id === submissionid);
      setSubmission(updatedSubmission);
    } catch (error) {
      console.error("Error saving grade:", error);
      const errorMsg = error instanceof Error
          ? error.message
        : "Failed to save grade. Please try again.";
      setMessage({ type: "error", text: errorMsg });
      showToast(errorMsg, "error");
    } finally {
      setSaving(false);
    }
  };

  const handleToggleLock = async () => {
    if (!submission) return;

    setTogglingLock(true);
    try {
      const result = await toggleSubmissionLock(submission.id, !submission.isLocked);
      if (result.error) {
        setMessage({ type: "error", text: result.error });
        showToast(result.error, "error");
        setTogglingLock(false);
        return;
      }
      const successMsg = `Submission ${!submission.isLocked ? "locked" : "unlocked"} successfully`;
      setMessage({ type: "success", text: successMsg });
      showToast(successMsg, "success");
      const updated = await getAssignmentSubmissions(assignmentid);
      const updatedSubmission = updated.find((s: any) => s.id === submissionid);
      setSubmission(updatedSubmission);
    } catch (error) {
      console.error("Error toggling lock:", error);
      const errorMsg = error instanceof Error
          ? error.message
        : "Failed to toggle submission lock. Please try again.";
      setMessage({ type: "error", text: errorMsg });
      showToast(errorMsg, "error");
    } finally {
      setTogglingLock(false);
    }
  };

  // Reusable helper for downloading files
  const downloadAndSaveFile = async (apiPath: string, fileName: string) => {
    const response = await fetch(apiPath);
    if (!response.ok) {
      const errorData = await response.json().catch(() => ({ error: "Unknown error" }));
      console.error("Download failed:", errorData);
      throw new Error(errorData.error || "Failed to download file");
    }
    const blob = await response.blob();
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = fileName;
    link.style.display = "none";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.URL.revokeObjectURL(url);
    setMessage({ type: "success", text: "File downloaded successfully" });
  };

  const handleDownloadFile = async (fileId: string, fileName: string) => {
    await downloadAndSaveFile(`/api/aws/s3/submissions/${fileId}`, fileName);
  };

  const handleAnnotatedFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setAnnotatedFile(file);
    }
    e.target.value = "";
  };

  const handleUploadAnnotatedFile = async () => {
    if (!annotatedFile || !submission) return;

    setUploadingAnnotatedFile(true);
    try {
      const formData = new FormData();
      formData.append("file", annotatedFile);
      formData.append("submissionId", submission.id);

      const response = await fetch("/api/aws/s3/submissions/annotated/upload", {
        method: "POST",
        body: formData,
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({ error: "Failed to upload file" }));
        throw new Error(errorData.error || "Failed to upload annotated file");
      }

      showToast("Annotated file uploaded successfully", "success");
      setAnnotatedFile(null);
      
      // Reload submission to get updated annotated files
      const updated = await getSubmissionById(submissionid);
      if (updated) {
        setSubmission(updated);
      }
    } catch (error) {
      console.error("Error uploading annotated file:", error);
      const errorMsg = error instanceof Error ? error.message : "Failed to upload annotated file";
      showToast(errorMsg, "error");
      setMessage({ type: "error", text: errorMsg });
    } finally {
      setUploadingAnnotatedFile(false);
    }
  };

  const handleDownloadAnnotatedFile = async (fileId: string, fileName: string) => {
    await downloadAndSaveFile(`/api/aws/s3/submissions/annotated/${fileId}`, fileName);
  };

  const formatFileSize = (bytes: number): string => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(2)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <div className="animate-pulse text-lg">Loading submission...</div>
        </div>
      </div>
    );
  }

  if (!assignment || !course || !submission) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-foreground mb-2">
            Submission Not Found
          </h1>
          <Button asChild className="mt-4">
            <Link
              href={`/teacher/courses/${courseid}/assignments/${assignmentid}/submissions`}
            >
              <ArrowLeft className="mr-2 h-4 w-4" />
              Back to Submissions
            </Link>
          </Button>
        </div>
      </div>
    );
  }

  const dueDate = assignment.dueDate ? new Date(assignment.dueDate) : null;
  const submittedDate = submission.submittedAt
    ? new Date(submission.submittedAt)
    : null;
  const isLate =
    dueDate && submittedDate && submittedDate > dueDate;

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <div className="border-b border-border bg-background/95 backdrop-blur">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <Button variant="ghost" size="sm" asChild>
                <Link
                  href={`/teacher/courses/${courseid}/assignments/${assignmentid}/submissions`}
                >
                  <ArrowLeft className="h-4 w-4 mr-2" />
                  Back
                </Link>
              </Button>
              <Separator orientation="vertical" className="h-6" />
              <div>
                <h1 className="text-2xl font-bold text-foreground">
                  Grade Submission
                </h1>
                <p className="text-sm text-muted-foreground">
                  {assignment.title} • {course.title}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                onClick={handleToggleLock}
                disabled={togglingLock}
              >
                {togglingLock ? (
                  <>
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    {submission.isLocked ? "Unlocking..." : "Locking..."}
                  </>
                ) : submission.isLocked ? (
                  <>
                    <Unlock className="h-4 w-4 mr-2" />
                    Unlock
                  </>
                ) : (
                  <>
                    <Lock className="h-4 w-4 mr-2" />
                    Lock
                  </>
                )}
              </Button>
              <Button
                onClick={handleSave}
                disabled={saving || submission.isLocked}
              >
                {saving ? (
                  <>
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    Saving...
                  </>
                ) : (
                  <>
                    <Save className="h-4 w-4 mr-2" />
                    Save Grade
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

        <div className="space-y-6">
          {/* Student Info */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <User className="h-5 w-5" />
                Student Information
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <div className="text-sm font-medium text-muted-foreground mb-1">
                    Student Name
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="w-8 h-8 bg-gradient-to-br from-blue-500 to-purple-600 rounded-full flex items-center justify-center text-white text-xs font-bold">
                      {submission.user.firstName?.charAt(0) ||
                        submission.user.email?.charAt(0) ||
                        "S"}
                    </div>
                    <span className="font-medium">
                      {submission.user.firstName || ""}{" "}
                      {submission.user.lastName || ""}
                    </span>
                  </div>
                </div>
                <div>
                  <div className="text-sm font-medium text-muted-foreground mb-1">
                    Email
                  </div>
                  <div>{submission.user.email}</div>
                </div>
                <div>
                  <div className="text-sm font-medium text-muted-foreground mb-1">
                    Submission Status
                  </div>
                  <div className="flex items-center gap-2">
                    {submission.status === "graded" ? (
                      <Badge variant="default" className="bg-purple-600">
                        <CheckCircle className="h-3 w-3 mr-1" />
                        Graded
                      </Badge>
                    ) : submission.status === "submitted" ? (
                      <Badge variant="default" className="bg-green-600">
                        <CheckCircle className="h-3 w-3 mr-1" />
                        Submitted
                      </Badge>
                    ) : isLate ? (
                      <Badge variant="secondary" className="bg-orange-600">
                        <AlertCircle className="h-3 w-3 mr-1" />
                        Late
                      </Badge>
                    ) : (
                      <Badge variant="outline">Draft</Badge>
                    )}
                    {submission.isLocked && (
                      <Badge variant="outline">
                        <Lock className="h-3 w-3 mr-1" />
                        Locked
                      </Badge>
                    )}
                  </div>
                </div>
                <div>
                  <div className="text-sm font-medium text-muted-foreground mb-1">
                    Submitted At
                  </div>
                  <div className="flex items-center gap-2">
                    <Calendar className="h-4 w-4 text-muted-foreground" />
                    {submittedDate
                      ? submittedDate.toLocaleString()
                      : "Not submitted"}
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Submission Content */}
          {submission.content && (
            <Card>
              <CardHeader>
                <CardTitle>Submission Content</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="prose max-w-none dark:prose-invert whitespace-pre-wrap p-4 bg-muted rounded-lg">
                  {submission.content}
                </div>
              </CardContent>
            </Card>
          )}

          {/* Submission Files - Show only latest file */}
          {submission.files && submission.files.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <File className="h-5 w-5" />
                  Submitted File
                  {submission.files.length > 1 && (
                    <span className="text-sm font-normal text-muted-foreground ml-2">
                      (Latest of {submission.files.length} files)
                    </span>
                  )}
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  {/* Show only the latest file (first in the ordered array) */}
                  {(() => {
                    const latestFile = submission.files[0];
                    return (
                      <div
                        key={latestFile.id}
                        className="flex items-center justify-between p-3 border rounded-lg bg-muted/30"
                      >
                        <div className="flex items-center gap-3">
                          <File className="h-5 w-5 text-muted-foreground" />
                          <div>
                            <p className="font-medium text-sm">{latestFile.name}</p>
                            <p className="text-xs text-muted-foreground">
                              {formatFileSize(latestFile.size)}
                            </p>
                          </div>
                        </div>
                        <DownloadButton
                          variant="outline"
                          size="sm"
                          onDownload={async () => {
                            try {
                              await handleDownloadFile(latestFile.id, latestFile.name);
                            } catch (error: any) {
                              console.error("Error downloading file:", error);
                              setMessage({ type: "error", text: error?.message || "Failed to download file" });
                              throw error;
                            }
                          }}
                        />
                      </div>
                    );
                  })()}
                </div>
              </CardContent>
            </Card>
          )}

          {/* Grading Section */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Award className="h-5 w-5" />
                Grading
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <Label htmlFor="grade">
                    Grade <span className="text-muted-foreground">(out of {assignment.maxPoints || 100})</span>
                  </Label>
                  <Input
                    id="grade"
                    type="text"
                    inputMode="decimal"
                    value={grade}
                    onChange={(e) => {
                      const value = sanitizeNumberInput(e.target.value, true, false);
                      setGrade(value);
                    }}
                    onBlur={(e) => {
                      const value = parseNumber(e.target.value, true);
                      const maxPoints = assignment.maxPoints || 100;
                      if (!isNaN(value) && value < 0) {
                        setGrade("0");
                      } else if (!isNaN(value) && value > maxPoints) {
                        setGrade(String(maxPoints));
                      }
                    }}
                    placeholder="Enter grade"
                    className="mt-2"
                    disabled={submission.isLocked}
                  />
                  {grade && (
                    <p className="text-xs text-muted-foreground mt-1">
                      {((parseFloat(grade) / (assignment.maxPoints || 100)) * 100).toFixed(1)}%
                    </p>
                  )}
                </div>
                <div>
                  <Label>Assignment Points</Label>
                  <div className="mt-2 p-3 bg-muted rounded-lg">
                    <div className="text-2xl font-bold">{assignment.maxPoints || 100}</div>
                    <div className="text-sm text-muted-foreground">Maximum points</div>
                  </div>
                </div>
              </div>

              <div>
                <Label htmlFor="feedback">Feedback</Label>
                <Textarea
                  id="feedback"
                  value={feedback}
                  onChange={(e) => setFeedback(e.target.value)}
                  placeholder="Enter feedback for the student..."
                  className="mt-2 min-h-[200px]"
                  disabled={submission.isLocked}
                />
                <p className="text-xs text-muted-foreground mt-1">
                  Provide constructive feedback to help the student improve.
                </p>
              </div>

              {/* Annotated/Graded Files Section */}
              <div>
                <Label>Annotated/Graded Files</Label>
                <p className="text-xs text-muted-foreground mb-2">
                  Upload annotated or graded versions of the student's submission (e.g., PDF with comments, highlights, or corrections).
                </p>
                
                {/* File Upload */}
                <div className="space-y-3">
                  <div className="border-2 border-dashed border-border rounded-lg p-4">
                    <div className="flex items-center gap-3">
                      <input
                        id="annotated-file-upload"
                        type="file"
                        accept="application/pdf,image/*,.doc,.docx"
                        onChange={handleAnnotatedFileSelect}
                        className="hidden"
                        disabled={submission.isLocked || uploadingAnnotatedFile}
                      />
                      <label
                        htmlFor="annotated-file-upload"
                        className={`flex-1 cursor-pointer ${submission.isLocked || uploadingAnnotatedFile ? "opacity-50 cursor-not-allowed" : ""}`}
                      >
                        <div className="flex items-center gap-2 text-sm">
                          <Upload className="h-4 w-4" />
                          <span>
                            {annotatedFile ? annotatedFile.name : "Choose annotated file to upload"}
                          </span>
                        </div>
                      </label>
                      {annotatedFile && (
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => setAnnotatedFile(null)}
                          disabled={uploadingAnnotatedFile}
                        >
                          <X className="h-4 w-4" />
                        </Button>
                      )}
                      {annotatedFile && (
                        <Button
                          onClick={handleUploadAnnotatedFile}
                          disabled={uploadingAnnotatedFile || submission.isLocked}
                          size="sm"
                        >
                          {uploadingAnnotatedFile ? (
                            <>
                              <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                              Uploading...
                            </>
                          ) : (
                            <>
                              <Upload className="h-4 w-4 mr-2" />
                              Upload
                            </>
                          )}
                        </Button>
                      )}
                    </div>
                  </div>

                  {/* Existing Annotated Files */}
                  {submission.annotatedFiles && submission.annotatedFiles.length > 0 && (
                    <div className="space-y-2">
                      <Label className="text-sm">Uploaded Annotated Files</Label>
                      {submission.annotatedFiles.map((file: any) => (
                        <div
                          key={file.id}
                          className="flex items-center justify-between p-3 border rounded-lg bg-muted/30"
                        >
                          <div className="flex items-center gap-3">
                            <File className="h-5 w-5 text-muted-foreground" />
                            <div>
                              <p className="font-medium text-sm">{file.name}</p>
                              <p className="text-xs text-muted-foreground">
                                {formatFileSize(file.size)} • {new Date(file.createdAt).toLocaleDateString()}
                              </p>
                            </div>
                          </div>
                          <DownloadButton
                            variant="outline"
                            size="sm"
                            onDownload={async () => {
                              try {
                                await handleDownloadAnnotatedFile(file.id, file.name);
                              } catch (error: any) {
                                console.error("Error downloading file:", error);
                                setMessage({ type: "error", text: error?.message || "Failed to download file" });
                                throw error;
                              }
                            }}
                          />
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {submission.isLocked && (
                <div className="p-4 bg-orange-50 dark:bg-orange-950 border border-orange-200 dark:border-orange-800 rounded-lg">
                  <div className="flex items-start gap-2">
                    <Lock className="h-5 w-5 text-orange-600 dark:text-orange-400 mt-0.5" />
                    <div>
                      <div className="font-medium text-orange-900 dark:text-orange-100">
                        Submission is Locked
                      </div>
                      <div className="text-sm text-orange-700 dark:text-orange-300 mt-1">
                        This submission has been locked. Unlock it to make changes.
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}

