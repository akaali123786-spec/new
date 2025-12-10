"use server";

import { db } from "@/lib/db";
import { getAuthOrRedirect } from "@/features/auth/queries/get-auth-or-redirect";
import { getActiveAcademicYear } from "@/features/admin/academic-year/queries/get-active-academic-year";
import { logSuccess, logFailure } from "@/lib/audit/log-audit-event";

type CreateResourceInput = {
  lessonId: string; // Required - resource must belong to a lesson
  title: string;
  description?: string;
  resourceType: string;
  url?: string;
  s3Key?: string;
};

export async function createResource(input: CreateResourceInput) {
  await getAuthOrRedirect();
  
  // Get lesson to get gradeSubjectId and academicYearId
  const lesson = await db.lesson.findUnique({
    where: { id: input.lessonId },
    select: { gradeSubjectId: true, academicYearId: true },
  });

  if (!lesson) {
    throw new Error("Lesson not found");
  }

  try {
    const auth = await getAuthOrRedirect();
    const resource = await db.resource.create({
      data: {
        gradeSubjectId: lesson.gradeSubjectId,
        academicYearId: lesson.academicYearId,
        lessonId: input.lessonId,
        title: input.title,
        description: input.description,
        resourceType: input.resourceType,
        url: input.url,
        s3Key: input.s3Key,
      },
      include: {
        gradeSubject: {
          include: {
            gradeSection: {
              include: {
                grade: true,
              },
            },
            subject: true,
          },
        },
        lesson: {
          select: {
            id: true,
            title: true,
          },
        },
      },
    });

    await logSuccess("CREATE", "Resource", {
      userId: auth.user.id,
      userEmail: auth.user.email,
      details: `Created ${resource.resourceType.toLowerCase()} resource "${resource.title}" for grade section "${resource.gradeSubject.gradeSection.grade.name}-${resource.gradeSubject.gradeSection.section || ""}" in subject "${resource.gradeSubject.subject.name}" (Lesson: ${resource.lesson.title})`,
      metadata: {
        resourceId: resource.id,
        title: resource.title,
        resourceType: resource.resourceType,
        lessonId: input.lessonId,
        lessonTitle: resource.lesson.title,
        gradeName: resource.gradeSubject.gradeSection.grade.name,
        section: resource.gradeSubject.gradeSection.section,
        subjectName: resource.gradeSubject.subject.name,
        url: resource.url,
      },
    });

    return resource;
  } catch (error) {
    const auth = await getAuthOrRedirect();
    await logFailure("CREATE", "Resource", {
      userId: auth.user.id,
      userEmail: auth.user.email,
      details: `Failed to create resource: ${error instanceof Error ? error.message : "Unknown error"}`,
    });
    throw error;
  }
}

