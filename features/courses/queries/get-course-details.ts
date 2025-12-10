"use server";

import { db } from "@/lib/db";
import { getAuthOrRedirect } from "@/features/auth/queries/get-auth-or-redirect";
import { getActiveAcademicYear } from "@/features/admin/academic-year/queries/get-active-academic-year";
import { getAnnouncementsByGradeSubject } from "@/features/admin/lms/queries/get-announcements-by-grade-subject";

export async function getCourseDetails(courseId: string) {
  await getAuthOrRedirect();
  const activeAcademicYear = await getActiveAcademicYear();

  // Get the grade subject (course)
  const gradeSubject = await db.gradeSubject.findUnique({
    where: { id: courseId },
    include: {
      gradeSection: {
        include: {
          grade: true,
          academicYear: true,
        },
      },
      subject: true,
    },
  });

  if (!gradeSubject) {
    // Log for debugging
    console.error(`GradeSubject not found for ID: ${courseId}`);
    throw new Error(`Course not found. Please check if the course ID is correct: ${courseId}`);
  }

  // Get lessons (these will be used as modules for now)
  const lessons = await db.lesson.findMany({
    where: {
      gradeSubjectId: courseId,
      academicYearId: activeAcademicYear.id,
    },
    include: {
      resources: {
        orderBy: { createdAt: "asc" },
      },
      assignments: {
        include: {
          grades: {
            select: {
              id: true,
              studentId: true,
              marksObtained: true,
            },
          },
        },
        orderBy: { assignedDate: "asc" },
      },
    },
    orderBy: { order: "asc" },
  });

  // Get announcements
  const announcements = await getAnnouncementsByGradeSubject(courseId, activeAcademicYear.id);

  // Transform lessons into modules
  const modules = lessons.map((lesson) => {
    const contents: any[] = [];

    // Add resources as content
    lesson.resources.forEach((resource) => {
      contents.push({
        id: resource.id,
        title: resource.title,
        contentType: resource.resourceType === "VIDEO" ? "video" : 
                     resource.resourceType === "DOCUMENT" ? "resource" :
                     resource.resourceType === "LINK" ? "resource" : "resource",
        description: resource.description || "",
        isPublished: true,
        createdAt: resource.createdAt.toISOString(),
        url: resource.url,
        s3Key: resource.s3Key,
        module: {
          id: lesson.id,
        },
      });
    });

    // Add assignments as content
    lesson.assignments.forEach((assignment) => {
      const submittedCount = assignment.grades.filter(g => g.marksObtained !== null).length;
      contents.push({
        id: assignment.id,
        title: assignment.title,
        contentType: "assignment",
        description: assignment.description || "",
        isPublished: true,
        isGradeable: true,
        maxPoints: assignment.maxMarks ? Number(assignment.maxMarks) : 100,
        dueDate: assignment.dueDate ? assignment.dueDate.toISOString() : null,
        createdAt: assignment.createdAt.toISOString(),
        assignmentType: assignment.assignmentType,
        submittedCount,
        totalStudents: 0, // Will be calculated from enrollments if needed
        module: {
          id: lesson.id,
        },
      });
    });

    return {
      id: lesson.id,
      title: lesson.title,
      order: lesson.order,
      description: lesson.description || "",
      contentItems: contents,
      contents: contents, // Also include for backward compatibility
      createdAt: lesson.createdAt.toISOString(),
    };
  });

  // Note: In the current schema, all resources and assignments must belong to a lesson
  // So there are no standalone content items - they're all in modules (lessons)
  const standaloneContent: any[] = [];

  // Transform announcements
  const formattedAnnouncements = announcements.map((announcement) => ({
    id: announcement.id,
    title: announcement.title,
    content: announcement.content,
    createdAt: announcement.createdAt.toISOString(),
    isPinned: announcement.isPinned,
  }));

  // Get academic year from grade section
  const academicYearValue = gradeSubject.gradeSection.academicYear.year;

  return {
    id: gradeSubject.id,
    title: `${gradeSubject.subject.name} - ${gradeSubject.gradeSection.grade.name} Section ${gradeSubject.gradeSection.section}`,
    courseCode: gradeSubject.subject.code || gradeSubject.subject.name.substring(0, 3).toUpperCase(),
    academicYear: academicYearValue,
    announcements: formattedAnnouncements,
    modules,
    standaloneContent,
    gradeSubjectId: gradeSubject.id,
    subjectId: gradeSubject.subjectId,
    gradeSectionId: gradeSubject.gradeSectionId,
  };
}
