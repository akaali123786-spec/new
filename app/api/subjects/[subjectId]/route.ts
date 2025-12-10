import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { verifyAuth } from "@/lib/auth/middleware";

export async function GET(
  request: NextRequest,
  { params }: { params: { subjectId: string } }
) {
  try {
    const auth = await verifyAuth(request);
    if (!auth) {
      return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
    }

    const { subjectId } = await params;

    // Get the user's student record
    const user = await prisma.user.findUnique({
      where: { id: auth.userId },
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

    // Get student's enrollment
    const enrollment = await prisma.studentEnrollment.findFirst({
      where: {
        studentId: user.student.id,
        academicYearId: activeAcademicYear.id,
      },
      include: {
        gradeSection: {
          include: {
            gradeSubjects: {
              where: {
                subjectId: subjectId,
              },
              include: {
                subject: true,
              },
            },
          },
        },
        grade: true,
      },
    });

    if (!enrollment || !enrollment.gradeSection) {
      return NextResponse.json(
        { message: "Student not enrolled" },
        { status: 404 }
      );
    }

    // Check if user is enrolled in this subject
    const gradeSubject = enrollment.gradeSection.gradeSubjects.find(
      (gs) => gs.subject.id === subjectId
    );

    if (!gradeSubject) {
      return NextResponse.json(
        { message: "Not enrolled in this subject" },
        { status: 403 }
      );
    }

    const subject = gradeSubject.subject;

    return NextResponse.json({
      id: subject.id,
      title: subject.name,
      fullname: subject.name,
      shortname: subject.code || subject.name.substring(0, 3).toUpperCase(),
      description: null, // Not in schema
      department: null, // Not in schema
      progress: 0, // TODO: Calculate progress
    });
  } catch (error) {
    console.error("Error fetching subject:", error);
    return NextResponse.json(
      { message: "Internal server error" },
      { status: 500 }
    );
  }
}


