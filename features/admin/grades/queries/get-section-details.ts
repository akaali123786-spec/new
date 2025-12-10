"use server";

import { db } from "@/lib/db";
import { getAuthOrRedirect } from "@/features/auth/queries/get-auth-or-redirect";

export async function getSectionDetails(gradeSectionId: string) {
  await getAuthOrRedirect();
  
  const gradeSection = await db.gradeSection.findUnique({
    where: { id: gradeSectionId },
    include: {
      grade: {
        select: {
          id: true,
          name: true,
        },
      },
      classTeacher: {
        select: {
          id: true,
          name: true,
          email: true,
          phone: true,
          pictures3Key: true,
        },
      },
      studentEnrollments: {
        where: {
          student: {
            status: "ACTIVE",
          },
        },
        select: {
          id: true,
          student: {
            select: {
              id: true,
              firstName: true,
              lastName: true,
              primaryEmail: true,
            },
          },
          rollNumber: true,
        },
        orderBy: {
          rollNumber: "asc",
        },
      },
      gradeSubjects: {
        include: {
          subject: {
            select: {
              id: true,
              name: true,
              code: true,
            },
          },
        },
        orderBy: {
          subject: {
            name: "asc",
          },
        },
      },
      timetableEntries: {
        include: {
          subject: {
            select: {
              id: true,
              name: true,
            },
          },
          teacher: {
            select: {
              id: true,
              name: true,
              email: true,
            },
          },
        },
      },
    },
  });

  if (!gradeSection) {
    return null;
  }

  // Map subjects with their teachers from timetable
  const subjectTeacherMap: Record<string, { teacherId: string; teacherName: string } | null> = {};
  gradeSection.timetableEntries.forEach((entry) => {
    if (entry.subject && entry.teacher) {
      const subjectId = entry.subject.id;
      if (!subjectTeacherMap[subjectId]) {
        subjectTeacherMap[subjectId] = {
          teacherId: entry.teacher.id,
          teacherName: entry.teacher.name,
        };
      }
    }
  });

  const subjects = gradeSection.gradeSubjects.map((gs) => ({
    id: gs.subject.id,
    name: gs.subject.name,
    code: gs.subject.code,
    teacher: subjectTeacherMap[gs.subject.id] || null,
  }));

  return {
    id: gradeSection.id,
    gradeId: gradeSection.gradeId,
    gradeName: gradeSection.grade.name,
    section: gradeSection.section,
    classTeacher: gradeSection.classTeacher
      ? {
          id: gradeSection.classTeacher.id,
          name: gradeSection.classTeacher.name,
          email: gradeSection.classTeacher.email,
          phone: gradeSection.classTeacher.phone,
          picture: gradeSection.classTeacher.pictures3Key,
        }
      : null,
    students: gradeSection.studentEnrollments.map((enrollment) => ({
      id: enrollment.student.id,
      enrollmentId: enrollment.id,
      firstName: enrollment.student.firstName,
      lastName: enrollment.student.lastName,
      rollNumber: enrollment.rollNumber,
      primaryEmail: enrollment.student.primaryEmail,
    })),
    subjects,
    totalStudents: gradeSection.studentEnrollments.length,
  };
}

