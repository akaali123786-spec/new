"use client";

import React, { useState, useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import {
  ArrowLeft,
  Edit,
  Eye,
  Calendar,
  Clock,
  Users,
  File,
  Download,
  Upload,
  Trash2,
  Save,
  X,
  Loader2,
  FileText,
  CheckCircle,
  Award,
  Star,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Prose } from "@/components/reusable/Prose";
import { getContentIcon, getContentColor } from "@/lib/contentIcons";
import { getContentById } from "@/features/courses/queries/get-content-by-id";
import { getCourseDetails } from "@/features/courses/queries/get-course-details";
import { updateContent } from "@/features/courses/actions/update-content";
import { deleteContent } from "@/features/courses/actions/delete-content";
import { toastSuccess, toastError } from "@/lib/toast-helpers";
import { DownloadButton } from "@/components/ui/download-button";
import {
  Breadcrumb,
  BreadcrumbList,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";

const getContentTypeLabel = (contentType: string): string => {
  switch (contentType) {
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

export default function ContentViewPage() {
  const params = useParams();
  const router = useRouter();
  const { courseid, contentid } = params as { courseid: string; contentid: string };

  const [content, setContent] = useState<any>(null);
  const [courseData, setCourseData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [isEditingTitle, setIsEditingTitle] = useState(false);
  const [editingTitle, setEditingTitle] = useState("");
  const [isUpdating, setIsUpdating] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const [errorDialog, setErrorDialog] = useState<{ open: boolean; message: string }>({
    open: false,
    message: "",
  });

  useEffect(() => {
    async function loadData() {
      setLoading(true);
      try {
        const [contentData, course] = await Promise.all([
          getContentById(contentid),
          getCourseDetails(courseid),
        ]);

        if (!contentData) {
          setContent(null);
          setLoading(false);
          return;
        }

        setContent(contentData);
        setCourseData(course);

      } catch (error) {
        console.error("Error loading content data:", error);
      } finally {
        setLoading(false);
      }
    }

    if (contentid && courseid) {
      loadData();
    }
  }, [contentid, courseid]);

  const handleTitleEdit = () => {
    setEditingTitle(content?.title || "");
    setIsEditingTitle(true);
  };

  const handleTitleSave = async () => {
    if (!content || !editingTitle.trim() || isUpdating) return;

    setIsUpdating(true);
    try {
      await updateContent(content.id, { title: editingTitle.trim() });
      const updated = await getContentById(contentid);
      setContent(updated);
      setIsEditingTitle(false);
    } catch (error) {
      console.error("Error updating title:", error);
      setErrorDialog({ open: true, message: "Failed to update title. Please try again." });
    } finally {
      setIsUpdating(false);
    }
  };

  const handleTitleCancel = () => {
    setIsEditingTitle(false);
    setEditingTitle("");
  };

  const handleEdit = () => {
    // Route assignments to assignment edit page
    if (content?.contentType === "assignment") {
      router.push(`/teacher/courses/${courseid}/assignments/${contentid}/edit`);
    } else {
    router.push(`/teacher/courses/${courseid}/content/${contentid}/edit`);
    }
  };

  const handleDeleteClick = () => {
    setShowDeleteDialog(true);
  };

  const handleDeleteConfirm = async () => {
    if (!content || isDeleting) return;

    setIsDeleting(true);
    setShowDeleteDialog(false);
    try {
      await deleteContent(content.id);
      toastSuccess("Content deleted successfully");
      router.push(`/teacher/courses/${courseid}`);
    } catch (error) {
      console.error("Error deleting content:", error);
      const errorMsg = "Failed to delete content. Please try again.";
      setErrorDialog({ open: true, message: errorMsg });
      toastError(errorMsg);
      setIsDeleting(false);
    }
  };

  const handleTogglePublish = async () => {
    if (!content || isUpdating) return;

    setIsUpdating(true);
    try {
      await updateContent(content.id, { isPublished: !content.isPublished });
      const updated = await getContentById(contentid);
      if (updated) {
      setContent(updated);
        toastSuccess(
          updated.isPublished ? "Content published successfully" : "Content unpublished successfully"
      );
      }
    } catch (error) {
      console.error("Error toggling publish status:", error);
      const errorMsg = "Failed to update publish status. Please try again.";
      setErrorDialog({ open: true, message: errorMsg });
      toastError(errorMsg);
    } finally {
      setIsUpdating(false);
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
          <div className="text-center">
            <h1 className="text-2xl font-bold text-foreground mb-2">Content Not Found</h1>
            <p className="text-muted-foreground mb-4">
              The content you're looking for doesn't exist or has been removed.
            </p>
            <Button onClick={() => router.push(`/teacher/courses/${courseid}`)}>
              <ArrowLeft className="mr-2 h-4 w-4" />
              Back to Course
            </Button>
          </div>
        </div>
      </Prose>
    );
  }

  const ContentIcon = getContentIcon(content.contentType);

  return (
      <div className="max-w-[68rem] mx-auto bg-background">
        {/* Header */}
        <div className="border-b border-border">
          <div className="max-w-screen-xl mx-auto px-4 py-4">
            {/* Breadcrumb */}
            <Breadcrumb className="mb-4">
              <BreadcrumbList>
                <BreadcrumbItem>
                  <BreadcrumbLink href="/teacher/courses">Courses</BreadcrumbLink>
                </BreadcrumbItem>
                <BreadcrumbSeparator />
                <BreadcrumbItem>
                  <BreadcrumbLink href={`/teacher/courses/${courseid}`}>
                    {courseData?.title || "Course"}
                  </BreadcrumbLink>
                </BreadcrumbItem>
                <BreadcrumbSeparator />
                <BreadcrumbItem>
                  <BreadcrumbPage>{content.title}</BreadcrumbPage>
                </BreadcrumbItem>
              </BreadcrumbList>
            </Breadcrumb>
            
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-4">
                <div className="flex items-center gap-3">
                  <ContentIcon
                    className={`h-6 w-6 ${getContentColor(content.contentType)}`}
                  />
                  <div>
                    {isEditingTitle ? (
                      <div className="flex items-center gap-2">
                        <Input
                          value={editingTitle}
                          onChange={(e) => setEditingTitle(e.target.value)}
                          className="text-xl font-semibold h-8 px-2"
                          autoFocus
                          disabled={isUpdating}
                          onKeyDown={(e) => {
                            if (e.key === "Enter") {
                              handleTitleSave();
                            } else if (e.key === "Escape") {
                              handleTitleCancel();
                            }
                          }}
                        />
                        <Button
                          size="sm"
                          onClick={handleTitleSave}
                          className="h-8 px-2"
                        >
                          {isUpdating ? (
                            <Loader2 className="h-4 w-4 animate-spin" />
                          ) : (
                            <Save className="h-4 w-4" />
                          )}
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={handleTitleCancel}
                          className="h-8 px-2"
                        >
                          <X className="h-4 w-4" />
                        </Button>
                      </div>
                    ) : (
                      <h1
                        className="text-xl font-semibold text-foreground cursor-pointer hover:text-primary transition-colors"
                        onClick={handleTitleEdit}
                        title="Click to edit title"
                      >
                        {content.title}
                      </h1>
                    )}
                    <p className="text-sm text-muted-foreground">
                      {courseData?.title || "Course"} • {content.contentType}
                    </p>
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <Badge variant={content.isPublished ? "default" : "secondary"}>
                  {content.isPublished ? "Published" : "Draft"}
                </Badge>
                <Button variant="outline" size="sm" onClick={handleEdit}>
                  <Edit className="mr-2 h-4 w-4" />
                  Edit
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleTogglePublish}
                >
                  {isUpdating ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      {content.isPublished ? "Unpublishing..." : "Publishing..."}
                    </>
                  ) : content.isPublished ? (
                    <>
                      <Eye className="mr-2 h-4 w-4" />
                      Unpublish
                    </>
                  ) : (
                    <>
                      <Upload className="mr-2 h-4 w-4" />
                      Publish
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
              {/* Content Details */}
              <Card>
                <CardHeader>
                  <CardTitle>Content Details</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div>
                    <h3 className="text-sm font-medium text-muted-foreground mb-2">
                      Description
                    </h3>
                    <p className="text-foreground">
                      {content.description || "No description provided."}
                    </p>
                  </div>

                  {content.url && (
                    <div>
                      <h3 className="text-sm font-medium text-muted-foreground mb-2">
                        URL
                      </h3>
                      <a
                        href={content.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-primary hover:underline flex items-center gap-2"
                      >
                        {content.url}
                        <File className="h-4 w-4" />
                      </a>
                    </div>
                  )}

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <h3 className="text-sm font-medium text-muted-foreground mb-2">
                        Module
                      </h3>
                      <p className="text-foreground">
                        {content.module?.name || "No module assigned"}
                      </p>
                    </div>
                    <div>
                      <h3 className="text-sm font-medium text-muted-foreground mb-2">
                        Content Type
                      </h3>
                      <p className="text-foreground capitalize">
                        {content.contentType || "Unknown"}
                      </p>
                    </div>
                  </div>

                  {content.isGradeable && (
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <h3 className="text-sm font-medium text-muted-foreground mb-2">
                          Points
                        </h3>
                        <p className="text-foreground">{content.maxPoints || 0}</p>
                      </div>
                      {content.dueDate && (
                        <div>
                          <h3 className="text-sm font-medium text-muted-foreground mb-2">
                            Due Date
                          </h3>
                          <p className="text-foreground">
                            {new Date(content.dueDate).toLocaleDateString()}
                          </p>
                        </div>
                      )}
                    </div>
                  )}
                </CardContent>
              </Card>

              {/* File Attachments */}
              {content.attachments && content.attachments.length > 0 && (
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <File className="h-5 w-5" />
                      Attachments
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-2">
                      {content.attachments.map((attachment: any) => (
                        <div
                          key={attachment.id}
                          className="flex items-center justify-between p-3 border border-border rounded-lg"
                        >
                          <div className="flex items-center gap-3">
                            <File className="h-4 w-4 text-muted-foreground" />
                            <div>
                              <p className="font-medium text-sm">{attachment.name}</p>
                            </div>
                          </div>
                          <DownloadButton
                            variant="outline"
                            size="sm"
                            attachmentId={attachment.id}
                            filename={attachment.name}
                          />
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              )}

            </div>

            {/* Sidebar */}
            <div className="space-y-6">
              {/* Quick Actions */}
              <Card>
                <CardHeader>
                  <CardTitle>Quick Actions</CardTitle>
                </CardHeader>
                <CardContent className="space-y-2">
                  <Button
                    variant="outline"
                    className="w-full justify-start"
                    onClick={handleEdit}
                  >
                    <Edit className="mr-2 h-4 w-4" />
                    Edit Content
                  </Button>
                  <Separator />
                  <Button
                    variant="destructive"
                    className="w-full justify-start"
                    onClick={handleDeleteClick}
                    disabled={isDeleting}
                  >
                    {isDeleting ? (
                      <>
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        Deleting...
                      </>
                    ) : (
                      <>
                        <Trash2 className="mr-2 h-4 w-4" />
                        Delete Content
                      </>
                    )}
                  </Button>
                </CardContent>
              </Card>

              {/* Assignment Statistics */}
              {content.contentType === "assignment" && (
                <Card>
                  <CardHeader>
                    <CardTitle>Assignment Details</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    {content.maxPoints && (
                      <div className="flex items-center justify-between text-sm">
                        <span className="text-muted-foreground">Max Points</span>
                        <span className="font-medium flex items-center gap-1">
                          <Star className="h-4 w-4" />
                          {content.maxPoints}
                        </span>
                      </div>
                    )}
                    {content.dueDate && (
                      <div className="flex items-center justify-between text-sm">
                        <span className="text-muted-foreground">Due Date</span>
                        <span className="font-medium flex items-center gap-1">
                          <Calendar className="h-4 w-4" />
                          {new Date(content.dueDate).toLocaleDateString()}
                        </span>
                      </div>
                    )}
                  </CardContent>
                </Card>
              )}

              {/* Content Info */}
              <Card>
                <CardHeader>
                  <CardTitle>Content Information</CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div className="flex items-center gap-2 text-sm">
                    <Calendar className="h-4 w-4 text-muted-foreground" />
                    <span className="text-muted-foreground">Created:</span>
                    <span>
                      {new Date(content.createdAt).toLocaleDateString()}
                    </span>
                  </div>
                  <div className="flex items-center gap-2 text-sm">
                    <Clock className="h-4 w-4 text-muted-foreground" />
                    <span className="text-muted-foreground">Modified:</span>
                    <span>
                      {new Date(content.updatedAt).toLocaleDateString()}
                    </span>
                  </div>
                  <div className="flex items-center gap-2 text-sm">
                    <Users className="h-4 w-4 text-muted-foreground" />
                    <span className="text-muted-foreground">Status:</span>
                    <Badge variant={content.isPublished ? "default" : "secondary"}>
                      {content.isPublished ? "Published" : "Draft"}
                    </Badge>
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>
        </div>

        {/* Delete Confirmation Dialog */}
        <Dialog open={showDeleteDialog} onOpenChange={setShowDeleteDialog}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Delete Content</DialogTitle>
              <DialogDescription>
                Are you sure you want to delete "{content?.title}"? This action cannot be undone.
              </DialogDescription>
            </DialogHeader>
            <DialogFooter>
              <Button
                variant="outline"
                onClick={() => setShowDeleteDialog(false)}
                disabled={isDeleting}
              >
                Cancel
              </Button>
              <Button
                variant="destructive"
                onClick={handleDeleteConfirm}
                disabled={isDeleting}
              >
                {isDeleting ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Deleting...
                  </>
                ) : (
                  "Delete"
                )}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Error Dialog */}
        <Dialog open={errorDialog.open} onOpenChange={(open) => setErrorDialog({ open, message: "" })}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Error</DialogTitle>
              <DialogDescription>{errorDialog.message}</DialogDescription>
            </DialogHeader>
            <DialogFooter>
              <Button onClick={() => setErrorDialog({ open: false, message: "" })}>
                OK
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
  );
}

