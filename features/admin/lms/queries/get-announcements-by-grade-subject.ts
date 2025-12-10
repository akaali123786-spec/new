"use server";

import { db } from "@/lib/db";
import { getAuthOrRedirect } from "@/features/auth/queries/get-auth-or-redirect";

export async function getAnnouncementsByGradeSubject(gradeSubjectId: string, academicYearId: string) {
  await getAuthOrRedirect();
  
  const announcements = await db.announcement.findMany({
    where: {
      gradeSubjectId,
      academicYearId,
    },
    orderBy: [
      { isPinned: "desc" }, // Pinned announcements first
      { createdAt: "desc" }, // Then by newest first
    ],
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
    },
  });

  return announcements;
}










