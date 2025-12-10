"use client";

import { useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import {
  ArrowLeft,
  Megaphone,
  Send,
  Save,
  Pin,
  Eye,
  Settings,
} from "lucide-react";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { createAnnouncement } from "@/features/courses/actions/create-announcement";
import { getCourseDetails } from "@/features/courses/queries/get-course-details";
import { useEffect } from "react";
import { toastSuccess, toastError } from "@/lib/toast-helpers";

export default function CreateAnnouncementPage() {
  const router = useRouter();
  const params = useParams();
  const courseId = params.courseid as string;

  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [isPinned, setIsPinned] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [courseTitle, setCourseTitle] = useState("Course");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  useEffect(() => {
    const loadCourse = async () => {
      try {
        const course = await getCourseDetails(courseId);
        if (course) {
          setCourseTitle(course.title);
        }
      } catch (error) {
        console.error("Error loading course:", error);
      } finally {
        setLoading(false);
      }
    };

    if (courseId) {
      loadCourse();
    }
  }, [courseId]);

  const handlePost = async () => {
    setError(null);
    setSuccess(false);

    if (!title.trim() || !content.trim()) {
      const errorMsg = "Title and content cannot be empty.";
      setError(errorMsg);
      toastError(errorMsg);
      return;
    }

    if (!courseId || typeof courseId !== "string" || courseId.trim().length === 0) {
      const errorMsg = "Invalid course ID. Please try accessing the page again.";
      setError(errorMsg);
      toastError(errorMsg);
      return;
    }

    setIsSubmitting(true);

    try {
      const result = await createAnnouncement(courseId, {
        title: title.trim(),
        content: content.trim(),
        isPinned,
      });

      if (result.error) {
        setError(result.error);
        toastError(result.error);
        setIsSubmitting(false);
        return;
      }

      toastSuccess("Announcement created successfully");
      setSuccess(true);
      setTimeout(() => {
        router.push(`/teacher/courses/${courseId}#main`);
      }, 1500);
    } catch (err) {
      console.error("Error creating announcement:", err);
      let errorMessage = "Failed to create announcement. Please try again.";

      if (err instanceof Error) {
        if (err.message.includes("permission") || err.message.includes("unauthorized")) {
          errorMessage = "You don't have permission to create announcements for this course.";
        } else if (err.message.includes("course") && err.message.includes("not found")) {
          errorMessage = "Course not found. Please check if the course exists.";
        } else if (err.message.trim()) {
          errorMessage = `Failed to create announcement: ${err.message}`;
        }
      }

      setError(errorMessage);
      toastError(errorMessage);
    } finally {
      setIsSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-muted-foreground">Loading...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        {/* Header */}
        <div className="mb-8">
          <Link
            href={`/teacher/courses/${courseId}#main`}
            className="flex items-center text-sm text-muted-foreground hover:text-foreground transition-colors mb-4"
          >
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back to {courseTitle}
          </Link>
          <div className="flex items-center gap-4">
            <div className="flex-shrink-0 w-12 h-12 bg-primary/10 text-primary rounded-lg flex items-center justify-center">
              <Megaphone className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-2xl md:text-3xl font-bold tracking-tight">
                Create New Announcement
              </h1>
              <p className="text-muted-foreground">
                Draft and publish an important update for your students.
              </p>
            </div>
          </div>
        </div>

        {/* Error/Success Messages */}
        {error && (
          <div className="mb-6 p-4 border border-destructive/50 bg-destructive/10 rounded-lg">
            <p className="text-sm text-destructive">{error}</p>
          </div>
        )}
        {success && (
          <div className="mb-6 p-4 border border-green-500/50 bg-green-500/10 rounded-lg">
            <p className="text-sm text-green-600 dark:text-green-400">
              Announcement posted successfully! Redirecting...
            </p>
          </div>
        )}

        {/* Main Content Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Main Form - Left Column */}
          <div className="lg:col-span-2 space-y-6">
            <div>
              <Label htmlFor="title" className="text-base font-medium">
                Title
              </Label>
              <Input
                id="title"
                placeholder="E.g., Midterm Exam Schedule Update"
                value={title}
                onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                  setTitle(e.target.value)
                }
                className="mt-2 text-base py-6"
              />
            </div>
            <div>
              <Label htmlFor="content" className="text-base font-medium">
                Content
              </Label>
              <Textarea
                id="content"
                value={content}
                onChange={(e: React.ChangeEvent<HTMLTextAreaElement>) =>
                  setContent(e.target.value)
                }
                placeholder="Write your announcement here. You can use plain text formatting."
                className="mt-2 min-h-[400px]"
                rows={15}
              />
            </div>
          </div>

          {/* Options Sidebar - Right Column */}
          <div className="lg:col-span-1 space-y-6">
            <Card className="bg-background border-border rounded-xl shadow-sm">
              <CardHeader className="bg-background">
                <CardTitle className="flex items-center gap-2 text-xl">
                  <Settings className="h-5 w-5 text-primary" />
                  Settings
                </CardTitle>
                <CardDescription>
                  Configure announcement options.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-6 bg-background">
                {/* Priority Section */}
                <div className="space-y-4">
                  <h3 className="text-sm font-semibold text-muted-foreground flex items-center gap-2">
                    <Pin className="h-4 w-4" />
                    PRIORITY
                  </h3>
                  <div className="flex items-center justify-between p-3 rounded-lg bg-muted border border-border">
                    <Label
                      htmlFor="isPinned"
                      className="font-medium cursor-pointer flex items-center gap-2"
                    >
                      <Pin className="h-4 w-4 text-muted-foreground" />
                      Pin to Top
                    </Label>
                    <Checkbox
                      id="isPinned"
                      checked={isPinned}
                      onCheckedChange={(checked) => setIsPinned(checked === true)}
                    />
                  </div>
                  <p className="text-xs text-muted-foreground">
                    Pinned announcements appear at the top of the list.
                  </p>
                </div>
              </CardContent>
            </Card>

            <Card className="bg-background border-border rounded-xl shadow-sm">
              <CardHeader className="bg-background">
                <CardTitle className="flex items-center gap-2 text-xl">
                  <Eye className="h-5 w-5 text-primary" />
                  Preview
                </CardTitle>
              </CardHeader>
              <CardContent className="bg-background">
                <div className="p-4 bg-muted rounded-lg border border-dashed border-border">
                  <h3 className="text-base font-semibold mb-2 truncate">
                    {title || "Your Announcement Title"}
                  </h3>
                  <p className="text-sm text-muted-foreground line-clamp-4 whitespace-pre-wrap">
                    {content ||
                      "Your announcement content will appear here once you start typing..."}
                  </p>
                  <div className="flex flex-wrap items-center gap-2 mt-4 text-xs">
                    {isPinned && (
                      <span className="bg-primary/10 text-primary px-2 py-1 rounded-full flex items-center gap-1.5 font-medium">
                        <Pin className="h-3 w-3" /> Pinned
                      </span>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="mt-8 flex justify-end gap-3 pt-5 border-t border-border">
          <Button
            asChild
            variant="ghost"
            disabled={isSubmitting}
            className="px-6"
          >
            <Link href={`/teacher/courses/${courseId}#main`}>Cancel</Link>
          </Button>
          <Button
            variant="outline"
            disabled={isSubmitting}
            className="px-6"
            onClick={() => {
              // Draft functionality can be implemented later
              setError(null);
              setSuccess(false);
            }}
          >
            <Save className="h-4 w-4 mr-2" />
            Save Draft
          </Button>
          <Button
            onClick={handlePost}
            disabled={isSubmitting}
            className="px-6 bg-primary hover:bg-primary/90 text-primary-foreground"
          >
            {isSubmitting ? (
              <div className="flex items-center">
                <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-current mr-2"></div>
                Posting...
              </div>
            ) : (
              <>
                <Send className="h-4 w-4 mr-2" />
                Publish Announcement
              </>
            )}
          </Button>
        </div>
      </div>
    </div>
  );
}

