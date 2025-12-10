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
  Star,
  Search,
  X,
  MoreVertical,
  Download,
  Lock,
  Unlock,
  Award,
  Loader2,
  CalendarPlus,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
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
import { Textarea } from "@/components/ui/textarea";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { getContentById } from "@/features/courses/queries/get-content-by-id";
import { getCourseDetails } from "@/features/courses/queries/get-course-details";
import { getAssignmentSubmissions } from "@/features/submissions/queries/get-assignment-submissions";
import { toggleSubmissionLock } from "@/features/submissions/actions/toggle-submission-lock";
import { grantExtension, revokeExtension } from "@/features/submissions/actions/grant-extension";
import { useToast } from "@/components/ui/toast";
import {
  Breadcrumb,
  BreadcrumbList,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";

type SubmissionStatus = "draft" | "submitted" | "late" | "graded";

function getStatusBadge(status: SubmissionStatus, isLocked: boolean) {
  const badges: Record<SubmissionStatus, React.ReactElement> = {
    draft: <Badge variant="outline">Draft</Badge>,
    submitted: (
      <Badge variant="default" className="bg-green-600">
        <CheckCircle className="h-3 w-3 mr-1" />
        Submitted
      </Badge>
    ),
    late: (
      <Badge variant="secondary" className="bg-orange-600">
        <Clock className="h-3 w-3 mr-1" />
        Late
      </Badge>
    ),
    graded: (
      <Badge variant="default" className="bg-purple-600">
        <Award className="h-3 w-3 mr-1" />
        Graded
      </Badge>
    ),
  };

  return (
    <div className="flex items-center gap-2">
      {badges[status]}
      {isLocked && (
        <Badge variant="outline" className="text-xs">
          <Lock className="h-3 w-3 mr-1" />
          Locked
        </Badge>
      )}
    </div>
  );
}

function calculateStatus(
  submission: any,
  dueDate: Date | null,
  extension: any
): SubmissionStatus {
  if (submission.status === "graded") return "graded";
  if (submission.status === "draft") return "draft";

  // Use extension due date if available, otherwise use original due date
  const effectiveDueDate = extension?.extendedDueDate 
    ? new Date(extension.extendedDueDate) 
    : dueDate;

  if (effectiveDueDate && submission.submittedAt) {
    const submittedDate = new Date(submission.submittedAt);
    if (submittedDate > effectiveDueDate) {
      return "late";
    }
  }

  return submission.status === "submitted" ? "submitted" : "draft";
}

export default function AssignmentSubmissionsPage() {
  const { showToast } = useToast();
  const params = useParams();
  const router = useRouter();
  const { courseid, assignmentid } = params as {
    courseid: string;
    assignmentid: string;
  };

  const [assignment, setAssignment] = useState<any>(null);
  const [course, setCourse] = useState<any>(null);
  const [submissions, setSubmissions] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [latestOnly, setLatestOnly] = useState<boolean>(true);
  const [selectedSubmissions, setSelectedSubmissions] = useState<string[]>([]);
  const [message, setMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);
  const [extensionDialogOpen, setExtensionDialogOpen] = useState(false);
  const [selectedStudent, setSelectedStudent] = useState<{ id: string; name: string; hasExtension: boolean } | null>(null);
  const [extensionDate, setExtensionDate] = useState<string>("");
  const [extensionReason, setExtensionReason] = useState<string>("");
  const [isGrantingExtension, setIsGrantingExtension] = useState(false);

  useEffect(() => {
    async function loadData() {
      setLoading(true);
      try {
        const [assignmentData, courseData, submissionsData] = await Promise.all([
          getContentById(assignmentid),
          getCourseDetails(courseid),
          getAssignmentSubmissions(assignmentid).catch(() => []),
        ]);

        if (assignmentData?.contentType !== "assignment") {
          setMessage({ type: "error", text: "This content is not an assignment" });
          router.push(`/teacher/courses/${courseid}`);
          return;
        }

        setAssignment(assignmentData);
        setCourse(courseData);
        setSubmissions(submissionsData);
      } catch (error) {
        console.error("Error loading data:", error);
        setMessage({ type: "error", text: "Failed to load submissions" });
      } finally {
        setLoading(false);
      }
    }

    if (assignmentid && courseid) {
      loadData();
    }
  }, [assignmentid, courseid, router]);

  const filteredSubmissions = useMemo(() => {
    let filtered = submissions;

    // Filter by latest only if enabled
    if (latestOnly) {
      // Group submissions by user and get the latest one for each user
      const userLatestSubmissions = new Map<string, any>();
      filtered.forEach((submission) => {
        const userId = submission.userId;
        const existing = userLatestSubmissions.get(userId);
        
        if (!existing) {
          userLatestSubmissions.set(userId, submission);
        } else {
          // Compare by isLatest flag first, then by submittedAt date
          // Priority: isLatest flag takes precedence
          let isNewer = false;
          
          if (submission.isLatest && !existing.isLatest) {
            // Submission is latest, existing is not => replace
            isNewer = true;
          } else if (existing.isLatest && !submission.isLatest) {
            // Existing is latest, submission is not => keep existing (do not replace)
            isNewer = false;
          } else {
            // Both have same isLatest status, compare by submittedAt timestamps
            // Treat missing dates as older
            const submissionDate = submission.submittedAt ? new Date(submission.submittedAt) : null;
            const existingDate = existing.submittedAt ? new Date(existing.submittedAt) : null;
            
            if (submissionDate && existingDate) {
              isNewer = submissionDate > existingDate;
            } else if (submissionDate && !existingDate) {
              isNewer = true;
            } else {
              isNewer = false;
            }
          }
          
          if (isNewer) {
            userLatestSubmissions.set(userId, submission);
          }
        }
      });
      filtered = Array.from(userLatestSubmissions.values());
    }

    // Apply search and status filters
    return filtered.filter((submission) => {
      const matchesSearch =
        searchTerm === "" ||
        submission.user.firstName?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        submission.user.lastName?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        submission.user.email?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        submission.content?.toLowerCase().includes(searchTerm.toLowerCase());

      const status = calculateStatus(
        submission,
        assignment?.dueDate ? new Date(assignment.dueDate) : null,
        submission.extension
      );
      const matchesStatus =
        statusFilter === "all" || statusFilter === status;

      return matchesSearch && matchesStatus;
    });
  }, [submissions, searchTerm, statusFilter, latestOnly, assignment]);

  const handleSelectAll = (checked: boolean) => {
    if (checked) {
      setSelectedSubmissions(filteredSubmissions.map((s) => s.id));
    } else {
      setSelectedSubmissions([]);
    }
  };

  const handleSelectSubmission = (submissionId: string, checked: boolean) => {
    if (checked) {
      setSelectedSubmissions((prev) => [...prev, submissionId]);
    } else {
      setSelectedSubmissions((prev) => prev.filter((id) => id !== submissionId));
    }
  };

  const handleToggleLock = async (submissionId: string, currentLocked: boolean) => {
    try {
      const result = await toggleSubmissionLock(submissionId, !currentLocked);
      if (result.error) {
        setMessage({ type: "error", text: result.error });
        showToast(result.error, "error");
        return;
      }
      const successMsg = `Submission ${!currentLocked ? "locked" : "unlocked"} successfully`;
      setMessage({ type: "success", text: successMsg });
      showToast(successMsg, "success");
      const updated = await getAssignmentSubmissions(assignmentid);
      setSubmissions(updated);
    } catch (error) {
      console.error("Error toggling lock:", error);
      const errorMsg = error instanceof Error
          ? error.message
        : "Failed to toggle submission lock. Please try again.";
      setMessage({ type: "error", text: errorMsg });
      showToast(errorMsg, "error");
    }
  };

  const handleBulkLock = async (locked: boolean) => {
    if (selectedSubmissions.length === 0) {
      const errorMsg = "Please select submissions first";
      setMessage({ type: "error", text: errorMsg });
      showToast(errorMsg, "error");
      return;
    }

    try {
      const promises = selectedSubmissions.map((id) => {
        const submission = submissions.find((s) => s.id === id);
        if (submission && submission.isLocked !== locked) {
          return toggleSubmissionLock(id, locked);
        }
        return Promise.resolve();
      });

      await Promise.all(promises);
      const successMsg = `Successfully ${locked ? "locked" : "unlocked"} ${selectedSubmissions.length} submission(s)`;
      setMessage({ type: "success", text: successMsg });
      showToast(successMsg, "success");
      setSelectedSubmissions([]);
      const updated = await getAssignmentSubmissions(assignmentid);
      setSubmissions(updated);
    } catch (error) {
      console.error("Error bulk locking:", error);
      const errorMsg = "Failed to update some submissions. Please try again.";
      setMessage({ type: "error", text: errorMsg });
      showToast(errorMsg, "error");
    }
  };

  const handleOpenExtensionDialog = (submission: any) => {
    const studentName = `${submission.user.firstName || ""} ${submission.user.lastName || ""}`.trim() || submission.user.email || "Student";
    setSelectedStudent({ 
      id: submission.userId, 
      name: studentName,
      hasExtension: !!submission.extension
    });
    
    // Pre-fill with existing extension if available
    if (submission.extension) {
      const extDate = new Date(submission.extension.extendedDueDate);
      setExtensionDate(extDate.toISOString().slice(0, 16)); // Format for datetime-local input
      setExtensionReason(submission.extension.reason || "");
    } else {
      // Default to 7 days from now if no extension exists
      const defaultDate = new Date();
      defaultDate.setDate(defaultDate.getDate() + 7);
      setExtensionDate(defaultDate.toISOString().slice(0, 16));
      setExtensionReason("");
    }
    
    setExtensionDialogOpen(true);
  };

  const handleGrantExtension = async () => {
    if (!selectedStudent || !extensionDate) {
      showToast("Please select a date for the extension", "error");
      return;
    }

    setIsGrantingExtension(true);
    try {
      const result = await grantExtension(
        assignmentid,
        selectedStudent.id,
        new Date(extensionDate),
        extensionReason || undefined
      );

      if (result.error) {
        showToast(result.error, "error");
        setMessage({ type: "error", text: result.error });
      } else {
        showToast("Extension granted successfully", "success");
        setMessage({ type: "success", text: "Extension granted successfully" });
        setExtensionDialogOpen(false);
        const updated = await getAssignmentSubmissions(assignmentid);
        setSubmissions(updated);
      }
    } catch (error) {
      console.error("Error granting extension:", error);
      const errorMsg = "Failed to grant extension. Please try again.";
      showToast(errorMsg, "error");
      setMessage({ type: "error", text: errorMsg });
    } finally {
      setIsGrantingExtension(false);
    }
  };

  const handleRevokeExtension = async (userId: string) => {
    try {
      const result = await revokeExtension(assignmentid, userId);
      if (result.error) {
        showToast(result.error, "error");
        setMessage({ type: "error", text: result.error });
      } else {
        showToast("Extension revoked successfully", "success");
        setMessage({ type: "success", text: "Extension revoked successfully" });
        const updated = await getAssignmentSubmissions(assignmentid);
        setSubmissions(updated);
      }
    } catch (error) {
      console.error("Error revoking extension:", error);
      const errorMsg = "Failed to revoke extension. Please try again.";
      showToast(errorMsg, "error");
      setMessage({ type: "error", text: errorMsg });
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <div className="animate-pulse text-lg">Loading submissions...</div>
        </div>
      </div>
    );
  }

  if (!assignment || !course) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-foreground mb-2">
            Assignment Not Found
          </h1>
          <Button asChild className="mt-4">
            <Link href={`/teacher/courses/${courseid}`}>
              <ArrowLeft className="mr-2 h-4 w-4" />
              Back to Course
            </Link>
          </Button>
        </div>
      </div>
    );
  }

  const dueDate = assignment.dueDate ? new Date(assignment.dueDate) : null;

  return (
    <div className="min-h-screen bg-background p-4 lg:p-8">
      <div className="max-w-full mx-auto">
        {/* Header */}
        <div className="mb-8">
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
                <BreadcrumbLink href={`/teacher/courses/${courseid}/content/${assignmentid}`}>
                  {assignment.title}
                </BreadcrumbLink>
              </BreadcrumbItem>
              <BreadcrumbSeparator />
              <BreadcrumbItem>
                <BreadcrumbPage>Submissions</BreadcrumbPage>
              </BreadcrumbItem>
            </BreadcrumbList>
          </Breadcrumb>

          <div className="flex items-start justify-between">
            <div>
              <h1 className="text-3xl font-bold text-foreground mb-2">
                {assignment.title}
              </h1>
              <p className="text-muted-foreground">Submissions</p>
            </div>

            <div className="text-right">
              <div className="text-2xl font-bold text-foreground">
                {filteredSubmissions.length}
              </div>
              <div className="text-sm text-muted-foreground">
                {latestOnly ? "Latest Submissions" : "Showing"}
                {latestOnly && submissions.length !== filteredSubmissions.length && (
                  <span className="block text-xs mt-1">
                    ({submissions.length} total)
                  </span>
                )}
              </div>
            </div>
          </div>
        </div>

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

        {/* Assignment Info Card */}
        <Card className="mb-8">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <FileText className="h-5 w-5" />
              Assignment Details
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {dueDate && (
                <div>
                  <div className="text-sm font-medium text-muted-foreground mb-1">
                    Due Date
                  </div>
                  <div className="flex items-center gap-2">
                    <Calendar className="h-4 w-4 text-muted-foreground" />
                    <span>{dueDate.toLocaleString()}</span>
                  </div>
                </div>
              )}
              {assignment.maxPoints && (
                <div>
                  <div className="text-sm font-medium text-muted-foreground mb-1">
                    Max Points
                  </div>
                  <div className="flex items-center gap-2">
                    <Star className="h-4 w-4 text-muted-foreground" />
                    <span>{assignment.maxPoints} points</span>
                  </div>
                </div>
              )}
              <div>
                <div className="text-sm font-medium text-muted-foreground mb-1">
                  Submitted
                </div>
                <div className="flex items-center gap-2">
                  <CheckCircle className="h-4 w-4 text-muted-foreground" />
                  <span>
                    {
                      submissions.filter((s) => s.status !== "draft").length
                    }{" "}
                    / {submissions.length}
                  </span>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Filters */}
        <Card className="mb-6">
          <CardContent className="pt-6">
            <div className="flex flex-col lg:flex-row items-start lg:items-center gap-4">
              <div className="relative flex-1 w-full lg:w-64">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  type="search"
                  placeholder="Search by student name or email..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10"
                />
              </div>

              <Select value={statusFilter} onValueChange={setStatusFilter}>
                <SelectTrigger className="w-40">
                  <SelectValue placeholder="Filter by status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Status</SelectItem>
                  <SelectItem value="submitted">Submitted</SelectItem>
                  <SelectItem value="late">Late</SelectItem>
                  <SelectItem value="draft">Draft</SelectItem>
                  <SelectItem value="graded">Graded</SelectItem>
                </SelectContent>
              </Select>

              <div className="flex items-center gap-2">
                <Checkbox
                  id="latest-only"
                  checked={latestOnly}
                  onCheckedChange={(checked) => setLatestOnly(checked as boolean)}
                />
                <Label
                  htmlFor="latest-only"
                  className="text-sm font-normal cursor-pointer"
                >
                  Latest Only
                </Label>
              </div>

              {selectedSubmissions.length > 0 && (
                <div className="flex items-center gap-2">
                  <span className="text-sm text-muted-foreground">
                    {selectedSubmissions.length} selected
                  </span>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handleBulkLock(true)}
                  >
                    <Lock className="h-4 w-4 mr-2" />
                    Lock Selected
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handleBulkLock(false)}
                  >
                    <Unlock className="h-4 w-4 mr-2" />
                    Unlock Selected
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setSelectedSubmissions([])}
                  >
                    <X className="h-4 w-4" />
                  </Button>
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Submissions Table */}
        {submissions.length === 0 ? (
          <Card>
            <CardContent className="p-8 text-center">
              <FileText className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
              <h3 className="text-lg font-medium mb-2">No Submissions Yet</h3>
              <p className="text-muted-foreground">
                Students haven't submitted any work for this assignment yet.
              </p>
            </CardContent>
          </Card>
        ) : filteredSubmissions.length === 0 ? (
          <Card>
            <CardContent className="p-8 text-center">
              <Search className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
              <h3 className="text-lg font-medium mb-2">No Matching Submissions</h3>
              <p className="text-muted-foreground">
                Try adjusting your search or filter criteria.
              </p>
            </CardContent>
          </Card>
        ) : (
          <Card>
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-12">
                      <Checkbox
                        checked={
                          filteredSubmissions.length > 0 &&
                          selectedSubmissions.length === filteredSubmissions.length
                        }
                        onCheckedChange={handleSelectAll}
                      />
                    </TableHead>
                    <TableHead>Student</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Grade</TableHead>
                    <TableHead>Submitted</TableHead>
                    <TableHead>Files</TableHead>
                    <TableHead className="w-32">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredSubmissions.map((submission) => {
                    const status = calculateStatus(submission, dueDate, submission.extension);
                    const isSelected = selectedSubmissions.includes(submission.id);

                    return (
                      <TableRow key={submission.id} className={isSelected ? "bg-muted/50" : ""}>
                        <TableCell>
                          <Checkbox
                            checked={isSelected}
                            onCheckedChange={(checked) =>
                              handleSelectSubmission(submission.id, checked as boolean)
                            }
                          />
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-2">
                            <div className="w-8 h-8 bg-gradient-to-br from-blue-500 to-purple-600 rounded-full flex items-center justify-center text-white text-xs font-bold">
                              {submission.user.firstName?.charAt(0) ||
                                submission.user.email?.charAt(0) ||
                                "S"}
                            </div>
                            <div>
                              <div className="font-medium text-sm">
                                {submission.user.firstName || ""}{" "}
                                {submission.user.lastName || ""}
                              </div>
                              <div className="text-xs text-muted-foreground">
                                {submission.user.email}
                              </div>
                            </div>
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="flex flex-col gap-1">
                            {getStatusBadge(status, submission.isLocked)}
                            {submission.extension && (
                              <Badge variant="outline" className="text-xs text-blue-600 border-blue-300">
                                <CalendarPlus className="h-3 w-3 mr-1" />
                                Extended to {new Date(submission.extension.extendedDueDate).toLocaleDateString()}
                              </Badge>
                            )}
                          </div>
                        </TableCell>
                        <TableCell>
                          {submission.grade !== null && submission.grade !== undefined ? (
                            <div className="flex items-center gap-2">
                              <span className="font-medium">
                                {submission.grade} / {assignment.maxPoints || 100}
                              </span>
                            </div>
                          ) : (
                            <Badge variant="outline" className="text-orange-600">
                              Not Graded
                            </Badge>
                          )}
                        </TableCell>
                        <TableCell>
                          {submission.submittedAt ? (
                            <span className="text-sm">
                              {new Date(submission.submittedAt).toLocaleString()}
                            </span>
                          ) : (
                            <span className="text-sm text-muted-foreground">Not submitted</span>
                          )}
                        </TableCell>
                        <TableCell>
                          {submission.files && submission.files.length > 0 ? (
                            <Badge variant="outline">
                              <FileText className="h-3 w-3 mr-1" />
                              {submission.files.length} file(s)
                            </Badge>
                          ) : (
                            <span className="text-sm text-muted-foreground">No files</span>
                          )}
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-2">
                            <Button
                              variant="outline"
                              size="sm"
                              asChild
                            >
                              <Link
                                href={`/teacher/courses/${courseid}/assignments/${assignmentid}/grade/${submission.id}`}
                              >
                                <Eye className="h-3 w-3 mr-1" />
                                View
                              </Link>
                            </Button>
                            <DropdownMenu>
                              <DropdownMenuTrigger asChild>
                                <Button variant="ghost" size="sm" className="h-8 w-8 p-0">
                                  <MoreVertical className="h-4 w-4" />
                                </Button>
                              </DropdownMenuTrigger>
                              <DropdownMenuContent align="end">
                                <DropdownMenuItem
                                  onClick={() =>
                                    handleToggleLock(submission.id, submission.isLocked)
                                  }
                                >
                                  {submission.isLocked ? (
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
                                </DropdownMenuItem>
                                <DropdownMenuItem
                                  onClick={() => handleOpenExtensionDialog(submission)}
                                >
                                  <CalendarPlus className="h-4 w-4 mr-2" />
                                  {submission.extension ? "Edit Extension" : "Grant Extension"}
                                </DropdownMenuItem>
                                {submission.extension && (
                                  <DropdownMenuItem
                                    onClick={() => handleRevokeExtension(submission.userId)}
                                    className="text-destructive"
                                  >
                                    <X className="h-4 w-4 mr-2" />
                                    Revoke Extension
                                  </DropdownMenuItem>
                                )}
                              </DropdownMenuContent>
                            </DropdownMenu>
                          </div>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </div>
          </Card>
        )}

        {/* Extension Dialog */}
        <Dialog open={extensionDialogOpen} onOpenChange={setExtensionDialogOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>
                {selectedStudent?.hasExtension ? "Edit Extension" : "Grant Extension"}
              </DialogTitle>
              <DialogDescription>
                {selectedStudent && (
                  <>Grant an extension for {selectedStudent.name}</>
                )}
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <Label htmlFor="extension-date">Extended Due Date</Label>
                <Input
                  id="extension-date"
                  type="datetime-local"
                  value={extensionDate}
                  onChange={(e) => setExtensionDate(e.target.value)}
                  min={assignment?.dueDate ? new Date(assignment.dueDate).toISOString().slice(0, 16) : undefined}
                />
                {assignment?.dueDate && (
                  <p className="text-xs text-muted-foreground">
                    Original due date: {new Date(assignment.dueDate).toLocaleString()}
                  </p>
                )}
              </div>
              <div className="space-y-2">
                <Label htmlFor="extension-reason">Reason (Optional)</Label>
                <Textarea
                  id="extension-reason"
                  placeholder="Enter reason for extension..."
                  value={extensionReason}
                  onChange={(e) => setExtensionReason(e.target.value)}
                  rows={3}
                />
              </div>
            </div>
            <DialogFooter>
              <Button
                variant="outline"
                onClick={() => setExtensionDialogOpen(false)}
                disabled={isGrantingExtension}
              >
                Cancel
              </Button>
              <Button
                onClick={handleGrantExtension}
                disabled={isGrantingExtension || !extensionDate}
              >
                {isGrantingExtension ? (
                  <>
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    Granting...
                  </>
                ) : (
                  <>
                    <CalendarPlus className="h-4 w-4 mr-2" />
                    {selectedStudent?.hasExtension ? "Update Extension" : "Grant Extension"}
                  </>
                )}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </div>
  );
}

