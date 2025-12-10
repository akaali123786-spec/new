import { Prose } from "@/components/reusable/Prose";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import {
  BookOpen,
  Users,
  FileText,
  Clock,
  CheckCircle2,
  AlertCircle,
  ArrowRight,
  GraduationCap,
  Calendar,
  MessageSquare,
  Sparkles,
} from "lucide-react";
import { getAuthOrRedirect } from "@/features/auth/queries/get-auth-or-redirect";
import { Suspense } from "react";
import Link from "next/link";
import { getTeacherDashboardStats } from "@/features/teacher/queries/get-teacher-dashboard-stats";
import { getUpcomingAssignments } from "@/features/teacher/queries/get-upcoming-assignments";
import { getStudentPerformanceOverview } from "@/features/teacher/queries/get-student-performance-overview";
import { getTeacherSchedule } from "@/features/teacher/queries/get-teacher-schedule";
import { getRecentlyAccessedCourses } from "@/features/teacher/queries/get-recently-accessed-courses";
import { ClickableTableRow } from "@/components/teacher/clickable-table-row";
import TeacherCourseCard from "@/components/teacher/teacher-course-card";
import { ScheduleTable } from "@/components/teacher/schedule-table";

function WelcomeDisplay({ user }: { user: { firstName?: string | null; username?: string | null } | null }) {
  const rawFirstName = user?.firstName || user?.username || "Teacher";
  const firstName = rawFirstName.charAt(0).toUpperCase() + rawFirstName.slice(1).toLowerCase();
  
  return (
    <div className="rounded-lg ml-4">
      <div className="space-y-1">
        <h1 className="text-3xl tracking-tight text-foreground" style={{ fontFamily: "var(--font-new-simple-2)" }}>
          Welcome back, <span className="text-foreground/90">{firstName}!</span>
        </h1>
      </div>
    </div>
  );
}

function StatCard({
  title,
  value,
  icon: Icon,
  trend,
  description,
}: {
  title: string;
  value: string | number;
  icon: React.ElementType;
  trend?: string;
  description?: string;
}) {
  return (
    <Card className="border-[0.5px] border-black dark:border-zinc-700">
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
        <CardTitle className="text-sm font-medium" style={{ fontFamily: "var(--font-3)" }}>
          {title}
        </CardTitle>
        <Icon className="h-4 w-4 text-muted-foreground" />
      </CardHeader>
      <CardContent>
        <div className="text-2xl font-bold" style={{ fontFamily: "var(--font-9)" }}>
          {value}
        </div>
        {trend && (
          <p className="text-xs text-muted-foreground mt-1" style={{ fontFamily: "var(--font-3)" }}>
            {trend}
          </p>
        )}
        {description && (
          <p className="text-xs text-muted-foreground mt-1" style={{ fontFamily: "var(--font-3)" }}>
            {description}
          </p>
        )}
      </CardContent>
    </Card>
  );
}

// Types
type UpcomingAssignment = Awaited<ReturnType<typeof getUpcomingAssignments>>[0];
type StudentPerformance = Awaited<ReturnType<typeof getStudentPerformanceOverview>>[0];
type ScheduleEvent = Awaited<ReturnType<typeof getTeacherSchedule>>[0];

// Upcoming assignment row component - Desktop
function UpcomingAssignmentRow({ assignment }: { assignment: UpcomingAssignment }) {
  const submissionRate = assignment.totalStudents > 0 
    ? Math.round((assignment.submittedCount / assignment.totalStudents) * 100)
    : 0;
  
  const href = `/teacher/courses/${assignment.gradeSubjectId}/assignments/${assignment.id}`;
  
  const formatDate = (date: Date) => {
    return new Intl.DateTimeFormat('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    }).format(date);
  };

  return (
    <ClickableTableRow href={href} className="group hover:bg-muted/30">
      <TableCell className="min-w-0 px-4 py-3">
        <div className="flex items-center gap-2 mb-1">
          <h4 className="text-sm font-medium truncate" style={{ fontFamily: "var(--font-5)" }}>
            {assignment.title}
          </h4>
          <Badge variant="outline" className="text-xs ml-1">
            {assignment.assignmentType}
          </Badge>
        </div>
        <p className="text-xs text-muted-foreground truncate" style={{ fontFamily: "var(--font-3)" }}>
          {assignment.courseName}
        </p>
      </TableCell>
      <TableCell className="px-4 py-3">
        <div className="text-sm" style={{ fontFamily: "var(--font-3)" }}>
          <div className="flex items-center gap-2">
            <span className="text-muted-foreground">
              {assignment.submittedCount}/{assignment.totalStudents}
            </span>
            <Progress value={submissionRate} className="h-1.5 w-16" />
          </div>
        </div>
      </TableCell>
      <TableCell className="text-xs px-4 py-3">
        <div className="flex flex-col gap-1">
          <span className="text-muted-foreground" style={{ fontFamily: "var(--font-3)" }}>
            {formatDate(assignment.dueDate)}
          </span>
          {assignment.daysUntilDue === 0 ? (
            <Badge variant="outline" className="bg-orange-50 text-orange-800 border-orange-200 dark:bg-orange-900/30 dark:text-orange-300 dark:border-orange-800/30 w-fit">
              Due today
            </Badge>
          ) : assignment.daysUntilDue === 1 ? (
            <Badge variant="outline" className="bg-yellow-50 text-yellow-800 border-yellow-200 dark:bg-yellow-900/30 dark:text-yellow-300 dark:border-yellow-800/30 w-fit">
              Due tomorrow
          </Badge>
        ) : (
            <span className="text-muted-foreground" style={{ fontFamily: "var(--font-3)" }}>
              {assignment.daysUntilDue} days left
            </span>
          )}
        </div>
      </TableCell>
      <TableCell className="px-4 py-3">
        <div className="opacity-0 group-hover:opacity-100 transition-opacity">
          <ArrowRight className="h-4 w-4 text-muted-foreground" />
        </div>
      </TableCell>
    </ClickableTableRow>
  );
}

// Upcoming assignment row component - Mobile
function UpcomingAssignmentRowMobile({ assignment }: { assignment: UpcomingAssignment }) {
  const href = `/teacher/courses/${assignment.gradeSubjectId}/assignments/${assignment.id}`;
  
  const formatDate = (date: Date) => {
    return new Intl.DateTimeFormat('en-US', {
      month: 'short',
      day: 'numeric',
    }).format(date);
  };

  return (
    <Link href={href}>
    <div className="p-4 border-b border-border last:border-0 hover:bg-muted/30 transition-colors cursor-pointer">
      <div className="flex items-start justify-between gap-3 mb-2">
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 mb-1">
              <h4 className="text-sm font-medium" style={{ fontFamily: "var(--font-5)" }}>
                {assignment.title}
              </h4>
              <Badge variant="outline" className="text-xs">
                {assignment.assignmentType}
              </Badge>
            </div>
            <p className="text-xs text-muted-foreground" style={{ fontFamily: "var(--font-3)" }}>
              {assignment.courseName}
            </p>
          </div>
          {assignment.daysUntilDue === 0 ? (
            <Badge variant="outline" className="bg-orange-50 text-orange-800 border-orange-200 dark:bg-orange-900/30 dark:text-orange-300 dark:border-orange-800/30 text-xs flex-shrink-0">
              Due today
            </Badge>
          ) : assignment.daysUntilDue === 1 ? (
            <Badge variant="outline" className="bg-yellow-50 text-yellow-800 border-yellow-200 dark:bg-yellow-900/30 dark:text-yellow-300 dark:border-yellow-800/30 text-xs flex-shrink-0">
              Due tomorrow
          </Badge>
          ) : null}
      </div>
      <div className="grid grid-cols-2 gap-3 mt-3 text-xs">
        <div>
          <span className="text-muted-foreground" style={{ fontFamily: "var(--font-3)" }}>
              Submissions:{" "}
          </span>
          <span className="font-medium" style={{ fontFamily: "var(--font-5)" }}>
              {assignment.submittedCount}/{assignment.totalStudents}
          </span>
        </div>
          <div>
            <span className="text-muted-foreground" style={{ fontFamily: "var(--font-3)" }}>
              Due:{" "}
          </span>
          <span className="font-medium" style={{ fontFamily: "var(--font-5)" }}>
              {formatDate(assignment.dueDate)}
          </span>
        </div>
      </div>
    </div>
    </Link>
  );
}

// Performance card component
function PerformanceCard({ performance }: { performance: StudentPerformance }) {
  return (
    <Card className="border-[0.5px] border-black dark:border-zinc-700 flex flex-col h-full">
      <CardHeader className="pb-3 flex-shrink-0">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div
              className="w-3 h-3 rounded-full"
              style={{ backgroundColor: performance.courseColor }}
            />
            <CardTitle className="text-sm" style={{ fontFamily: "var(--font-9)" }}>
              {performance.courseCode}
            </CardTitle>
          </div>
          <Badge
            variant="outline"
            className="text-xs bg-green-50 text-green-800 border-green-200 dark:bg-green-900/30 dark:text-green-300 dark:border-green-800/30"
          >
            {performance.trend}
          </Badge>
        </div>
        <CardDescription className="text-xs mt-1 min-h-[2.5rem]" style={{ fontFamily: "var(--font-3)" }}>
          {performance.courseName}
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-3 flex flex-col flex-grow">
        <div className="flex items-center justify-between flex-shrink-0">
          <span className="text-xs text-muted-foreground" style={{ fontFamily: "var(--font-3)" }}>
            Average Grade
          </span>
          <span className="text-lg font-bold" style={{ fontFamily: "var(--font-9)" }}>
            {performance.averageGrade}%
          </span>
        </div>
        <div className="grid grid-cols-3 gap-2 pt-2 border-t border-border mt-auto">
          <div className="flex flex-col">
            <div className="text-xs text-muted-foreground mb-1 h-4 flex items-center" style={{ fontFamily: "var(--font-3)" }}>
              Students
            </div>
            <div className="text-sm font-medium h-5 flex items-center" style={{ fontFamily: "var(--font-5)" }}>
              {performance.totalStudents}
            </div>
          </div>
          <div className="flex flex-col">
            <div className="text-xs text-muted-foreground mb-1 h-4 flex items-center" style={{ fontFamily: "var(--font-3)" }}>
              At Risk
            </div>
            <div className="text-sm font-medium text-red-600 dark:text-red-400 h-5 flex items-center" style={{ fontFamily: "var(--font-5)" }}>
              {performance.studentsAtRisk}
            </div>
          </div>
          <div className="flex flex-col">
            <div className="text-xs text-muted-foreground mb-1 h-4 flex items-center" style={{ fontFamily: "var(--font-3)" }}>
              Top Performers
            </div>
            <div className="text-sm font-medium text-green-600 dark:text-green-400 h-5 flex items-center" style={{ fontFamily: "var(--font-5)" }}>
              {performance.topPerformers}
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}


async function DashboardContent() {
  const auth = await getAuthOrRedirect(true);

  // Fetch all dashboard data in parallel
  const [stats, upcomingAssignments, studentPerformance, schedule, recentlyAccessedCourses] = await Promise.all([
    getTeacherDashboardStats(),
    getUpcomingAssignments(5),
    getStudentPerformanceOverview(),
    getTeacherSchedule(),
    getRecentlyAccessedCourses(3),
  ]);

  return (
      <div className="flex flex-col gap-8  max-w-5xl mx-auto">
        <WelcomeDisplay user={auth.user} />

        {/* Stats Grid */}
        <section className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          <StatCard
            title="Total Courses"
            value={stats.totalCourses}
            icon={BookOpen}
          />
          <StatCard
            title="Total Students"
            value={stats.totalStudents}
            icon={Users}
          />
          <StatCard
            title="Pending Grading"
            value={stats.pendingAssignments}
            icon={FileText}
            description={stats.pendingAssignments > 0 ? "Requires attention" : undefined}
          />
        </section>

        {/* Recently Accessed Courses */}
        {recentlyAccessedCourses.length > 0 && (
          <section>
            <Card className="border-[0.5px] border-black dark:border-zinc-700 bg-background">
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle style={{ fontFamily: "var(--font-9)" }}>Recently Accessed Courses</CardTitle>
                    <CardDescription className="mt-1" style={{ fontFamily: "var(--font-3)" }}>
                      Quick access to your most recently viewed courses
                    </CardDescription>
                  </div>
                  <Link 
                    href="/teacher/courses"
                    className="text-xs text-muted-foreground hover:text-foreground transition-colors flex items-center gap-1"
                  >
                    View all
                    <ArrowRight className="h-3 w-3" />
                  </Link>
                </div>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
                  {recentlyAccessedCourses.map((course) => (
                    
                    <TeacherCourseCard
                      key={course.id}
                      id={course.id}
                      title={course.title}
                      courseCode={course.courseCode}
                      category={course.category}
                      instructor={course.instructor}
                      duration={course.duration}
                      progress={course.progress}
                      progressStatus={course.progressStatus}
                    />
                  ))}
                </div>
              </CardContent>
            </Card>
          </section>
        )}

        {/* Upcoming Assignments */}
        {/* <section>
          <Card className="border-[0.5px] border-black dark:border-zinc-700 bg-background">
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle style={{ fontFamily: "var(--font-9)" }}>Upcoming Assignments</CardTitle>
                  <CardDescription className="mt-1" style={{ fontFamily: "var(--font-3)" }}>
                    {upcomingAssignments.length === 0
                      ? "No upcoming assignments in the next 7 days"
                      : `${upcomingAssignments.length} assignment${upcomingAssignments.length === 1 ? "" : "s"} due in the next week`}
                  </CardDescription>
                </div>
                <Link 
                  href="/teacher/courses"
                  className="text-xs text-muted-foreground hover:text-foreground transition-colors flex items-center gap-1"
                >
                  View all
                  <ArrowRight className="h-3 w-3" />
                </Link>
              </div>
            </CardHeader>
            <CardContent className="p-0">
              {upcomingAssignments.length === 0 ? (
                <div className="p-8 text-center text-muted-foreground" style={{ fontFamily: "var(--font-3)" }}>
                  No upcoming assignments in the next 7 days
                </div>
              ) : (
                <>
                 
                  <div className="hidden md:block">
                    <Table>
                      <TableHeader>
                        <TableRow className="bg-muted/30 border-b border-border hover:bg-muted/30">
                          <TableHead className="text-xs font-medium text-muted-foreground uppercase tracking-wide px-4 py-2" style={{ fontFamily: "var(--font-3)" }}>
                            Assignment
                          </TableHead>
                          <TableHead className="text-xs font-medium text-muted-foreground uppercase tracking-wide px-4 py-2" style={{ fontFamily: "var(--font-3)" }}>
                            Submissions
                          </TableHead>
                          <TableHead className="text-xs font-medium text-muted-foreground uppercase tracking-wide px-4 py-2 w-[180px]" style={{ fontFamily: "var(--font-3)" }}>
                            Due Date
                          </TableHead>
                          <TableHead className="w-auto px-4 py-2"></TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {upcomingAssignments.map((assignment) => (
                          <UpcomingAssignmentRow 
                            key={assignment.id} 
                            assignment={assignment} 
                          />
                        ))}
                      </TableBody>
                    </Table>
                  </div>

                  <div className="md:hidden">
                    {upcomingAssignments.map((assignment) => (
                      <UpcomingAssignmentRowMobile 
                        key={assignment.id} 
                        assignment={assignment} 
                      />
                    ))}
                  </div>
                </>
              )}
            </CardContent>
          </Card>
        </section> */}

        {/* Student Performance Overview */}
        <section>
          <Card className="border-[0.5px] border-black dark:border-zinc-700 bg-background">
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle style={{ fontFamily: "var(--font-9)" }}>Student Performance Overview</CardTitle>
                  <CardDescription className="mt-1" style={{ fontFamily: "var(--font-3)" }}>
                    Track performance across all your courses
                  </CardDescription>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              {studentPerformance.length === 0 ? (
                <div className="p-8 text-center text-muted-foreground" style={{ fontFamily: "var(--font-3)" }}>
                  No performance data available yet
                </div>
              ) : (
                <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
                  {studentPerformance.map((performance) => (
                    <PerformanceCard key={performance.courseId} performance={performance} />
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </section>

        {/* Teaching Schedule */}
        <section>
          <Card className="border-[0.5px] border-black dark:border-zinc-700 bg-background">
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle style={{ fontFamily: "var(--font-9)" }}>Teaching Schedule</CardTitle>
                  <CardDescription className="mt-1" style={{ fontFamily: "var(--font-3)" }}>
                    Your classes for the next 3 days
                  </CardDescription>
                </div>
                <Link 
                  href="/teacher/calendar"
                  className="text-xs text-muted-foreground hover:text-foreground transition-colors flex items-center gap-1"
                >
                  View calendar
                  <Calendar className="h-3 w-3" />
                </Link>
              </div>
            </CardHeader>
            <CardContent className="p-0">
              <ScheduleTable events={schedule} />
            </CardContent>
          </Card>
        </section>
      </div>

  );
}

export default function Page() {
  return (
    <Suspense
      fallback={
        <div className="flex items-center justify-center min-h-screen">
          <div className="text-muted-foreground">Loading...</div>
        </div>
      }
    >
      <DashboardContent />
    </Suspense>
  );
}

