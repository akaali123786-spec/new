import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { verifyAuth } from "@/lib/auth/middleware";

export async function GET(
  request: NextRequest,
  { params }: { params: { userId: string } }
) {
  try {
    const { userId } = await params;
    const { searchParams } = new URL(request.url);
    const subjectId = searchParams.get("subjectId");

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
              include: {
                subject: true,
              },
            },
          },
        },
      },
    });

    if (!enrollment || !enrollment.gradeSection) {
      return NextResponse.json(
        { message: "Student not enrolled" },
        { status: 404 }
      );
    }

    // Get GradeSubject IDs that the student is enrolled in
    const enrolledGradeSubjectIds = enrollment.gradeSection.gradeSubjects
      .filter((gs) => !subjectId || gs.subject.id === subjectId)
      .map((gs) => gs.id);

    if (enrolledGradeSubjectIds.length === 0) {
      return NextResponse.json([]);
    }

    // Build where clause for assignments
    const assignmentWhere: any = {
      gradeSubjectId: {
        in: enrolledGradeSubjectIds,
      },
      academicYearId: activeAcademicYear.id,
      dueDate: {
        gte: new Date(), // Only future tasks
      },
    };

    // Fetch assignments
    const assignments = await prisma.assignment.findMany({
      where: assignmentWhere,
      include: {
        gradeSubject: {
          include: {
            subject: true,
          },
        },
        lesson: true,
      },
      orderBy: {
        dueDate: "asc",
      },
    });

    // Transform assignments to match mobile app's Task interface
    const assignmentTasks = assignments.map((assignment) => ({
      id: assignment.id,
      title: assignment.title,
      description: assignment.description || null,
      contentType: "assignment",
      dueDate: assignment.dueDate?.toISOString() || null,
      maxPoints: assignment.maxMarks ? Number(assignment.maxMarks) : null,
      subject: {
        id: assignment.gradeSubject.subject.id,
        title: assignment.gradeSubject.subject.name,
        fullname: assignment.gradeSubject.subject.name,
        shortname:
          assignment.gradeSubject.subject.code ||
          assignment.gradeSubject.subject.name.substring(0, 3).toUpperCase(),
      },
    }));

    // Note: There's no Quiz model in the schema, so we only return assignments
    // If quizzes are added later, they can be included here

    return NextResponse.json(assignmentTasks);
  } catch (error) {
    console.error("Error fetching tasks:", error);
    return NextResponse.json(
      { message: "Internal server error" },
      { status: 500 }
    );
  }
}


