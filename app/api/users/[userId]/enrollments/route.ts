import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { verifyAuth } from "@/lib/auth/middleware";

export async function GET(
  request: NextRequest,
  { params }: { params: { userId: string } }
) {
  try {
    const { userId } = await params;
    const auth = await verifyAuth(request);

    if (!auth || auth.userId !== userId) {
      return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
    }

    // Get the user's student record
    const user = await prisma.user.findUnique({
      where: { id: userId },
      include: {
        student: true,
      },
    });

    if (!user || !user.student) {
      return NextResponse.json(
        { message: "Student record not found" },
        { status: 404 }
      );
    }

    // Get all enrollments for the student
    const enrollments = await prisma.studentEnrollment.findMany({
      where: { studentId: user.student.id },
      include: {
        grade: true,
        gradeSection: {
          include: {
            gradeSubjects: {
              include: {
                subject: true,
              },
            },
          },
        },
        academicYear: true,
      },
      orderBy: {
        enrolledAt: "desc",
      },
    });

    // Transform enrollments to match mobile app's interface
    const result = enrollments.flatMap((enrollment) => {
      if (!enrollment.gradeSection) {
        return [];
      }

      return enrollment.gradeSection.gradeSubjects.map((gs) => ({
        id: `${enrollment.id}-${gs.id}`, // Composite ID
        userId: userId,
        subjectId: gs.subject.id,
        progressPercent: 0, // TODO: Calculate progress
        enrolledAt: enrollment.enrolledAt.toISOString(),
        lastAccessedAt: enrollment.updatedAt.toISOString(),
        subject: {
          id: gs.subject.id,
          title: gs.subject.name,
          fullname: gs.subject.name,
          shortname: gs.subject.code || gs.subject.name.substring(0, 3).toUpperCase(),
          subjectCode: gs.subject.code || null,
          academicYear: enrollment.academicYear.year,
          term: null,
          grade: enrollment.grade.name,
          department: null,
          description: null,
        },
      }));
    });

    return NextResponse.json(result);
  } catch (error) {
    console.error("Error fetching enrollments:", error);
    return NextResponse.json(
      { message: "Internal server error" },
      { status: 500 }
    );
  }
}


