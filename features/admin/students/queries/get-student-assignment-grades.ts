"use server";

import { db } from "@/lib/db";
import { getAuthOrRedirect } from "@/features/auth/queries/get-auth-or-redirect";
import { getActiveAcademicYear } from "@/features/admin/academic-year/queries/get-active-academic-year";

export async function getStudentAssignmentGrades(studentId: string) {
  await getAuthOrRedirect();
  const academicYear = await getActiveAcademicYear();
  
  const grades = await db.assignmentGrade.findMany({
    where: {
      studentId,
      assignment: {
        academicYearId: academicYear.id,
      },
    },
    include: {
      assignment: {
        include: {
          gradeSubject: {
            include: {
              subject: {
                select: {
                  id: true,
                  name: true,
                },
              },
              gradeSection: {
                include: {
                  grade: {
                    select: {
                      id: true,
                      name: true,
                    },
                  },
                },
              },
            },
          },
        },
      },
    },
    orderBy: {
      createdAt: "desc",
    },
  });

  return grades.map((grade) => ({
    id: grade.id,
    assignmentId: grade.assignmentId,
    assignmentTitle: grade.assignment.title,
    assignmentType: grade.assignment.assignmentType,
    maxMarks: grade.assignment.maxMarks ? Number(grade.assignment.maxMarks) : null,
    marksObtained: grade.marksObtained ? Number(grade.marksObtained) : null,
    grade: grade.grade,
    remarks: grade.remarks,
    gradedAt: grade.gradedAt?.toISOString() || null,
    subject: grade.assignment.gradeSubject.subject.name,
    gradeName: grade.assignment.gradeSubject.gradeSection.grade.name,
    createdAt: grade.createdAt.toISOString(),
  }));
}

