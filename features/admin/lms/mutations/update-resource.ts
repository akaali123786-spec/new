"use server";

import { db } from "@/lib/db";
import { getAuthOrRedirect } from "@/features/auth/queries/get-auth-or-redirect";
import { logSuccess, logFailure } from "@/lib/audit/log-audit-event";

type UpdateResourceInput = {
  id: string;
  title?: string;
  description?: string;
  resourceType?: string;
  url?: string;
  s3Key?: string;
  // lessonId cannot be changed - resource must stay with its lesson
};

export async function updateResource(input: UpdateResourceInput) {
  const auth = await getAuthOrRedirect();

  try {
    const resource = await db.resource.update({
      where: {
        id: input.id,
      },
      data: {
        ...(input.title !== undefined && { title: input.title }),
        ...(input.description !== undefined && { description: input.description }),
        ...(input.resourceType !== undefined && { resourceType: input.resourceType }),
        ...(input.url !== undefined && { url: input.url }),
        ...(input.s3Key !== undefined && { s3Key: input.s3Key }),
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

    await logSuccess("UPDATE", "Resource", {
      userId: auth.user.id,
      userEmail: auth.user.email,
      details: `Updated ${resource.resourceType.toLowerCase()} resource "${resource.title}" for grade section "${resource.gradeSubject.gradeSection.grade.name}-${resource.gradeSubject.gradeSection.section || ""}" in subject "${resource.gradeSubject.subject.name}" (Lesson: ${resource.lesson.title})`,
      metadata: {
        resourceId: resource.id,
        title: resource.title,
        resourceType: resource.resourceType,
        gradeName: resource.gradeSubject.gradeSection.grade.name,
        section: resource.gradeSubject.gradeSection.section,
        subjectName: resource.gradeSubject.subject.name,
        lessonTitle: resource.lesson.title,
        changes: Object.keys(input).filter(key => key !== 'id'),
      },
    });

    return resource;
  } catch (error) {
    await logFailure("UPDATE", "Resource", {
      userId: auth.user.id,
      userEmail: auth.user.email,
      details: `Failed to update resource (ID: ${input.id}): ${error instanceof Error ? error.message : "Unknown error"}`,
    });
    throw error;
  }
}

