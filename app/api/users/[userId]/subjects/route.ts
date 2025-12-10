import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { verifyAuth } from "@/lib/auth/middleware";

export async function GET(
  request: NextRequest,
  { params }: { params: { userId: string } }
) {
  try {
    const { userId } = await params;

    // Verify authentication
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

    // Get active academic year
    const activeAcademicYear = await prisma.academicYear.findFirst({
      where: { isActive: true },
    });

    if (!activeAcademicYear) {
      return NextResponse.json(
        { message: "No active academic year found" },
        { status: 404 }
      );
    }

    // Get student's enrollment for the active academic year
    const enrollment = await prisma.studentEnrollment.findFirst({
      where: {
        studentId: user.student.id,
        academicYearId: activeAcademicYear.id,
      },
      include: {
        gradeSection: {
          include: {
            gradeSubjects: {
              include: {
                subject: true,
              },
            },
          },
        },
        grade: true,
        academicYear: true,
      },
    });

    if (!enrollment || !enrollment.gradeSection) {
      return NextResponse.json(
        { message: "Student not enrolled in any grade section" },
        { status: 404 }
      );
    }

    // Transform GradeSubjects to match mobile app's Subject interface
    const subjects = enrollment.gradeSection.gradeSubjects.map((gs) => ({
      id: gs.subject.id,
      title: gs.subject.name,
      fullname: gs.subject.name,
      shortname: gs.subject.code || gs.subject.name.substring(0, 3).toUpperCase(),
      subjectCode: gs.subject.code || null,
      progress: 0, // TODO: Calculate progress based on completed lessons/assignments
      academicYear: enrollment.academicYear.year,
      term: null, // Not in schema, can be added if needed
      grade: enrollment.grade.name,
      department: null, // Not in schema, can be added if needed
      description: null, // Not in schema, can be added if needed
    }));

    return NextResponse.json(subjects);
  } catch (error) {
    console.error("Error fetching subjects:", error);
    return NextResponse.json(
      { message: "Internal server error" },
      { status: 500 }
    );
  }
}


