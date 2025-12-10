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
    const { searchParams } = new URL(request.url);
    const userId = searchParams.get("userId") || auth.userId;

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
              where: {
                subjectId: subjectId,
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

    // Check if user is enrolled in this subject
    const gradeSubject = enrollment.gradeSection.gradeSubjects.find(
      (gs) => gs.subjectId === subjectId
    );

    if (!gradeSubject) {
      return NextResponse.json(
        { message: "Not enrolled in this subject" },
        { status: 403 }
      );
    }

    // Fetch lessons (which serve as modules) for this GradeSubject
    const lessons = await prisma.lesson.findMany({
      where: {
        gradeSubjectId: gradeSubject.id,
        academicYearId: activeAcademicYear.id,
      },
      include: {
        resources: {
          orderBy: {
            createdAt: "asc",
          },
        },
        assignments: {
          orderBy: {
            assignedDate: "asc",
          },
        },
      },
      orderBy: {
        order: "asc",
      },
    });

    // Transform lessons to match mobile app's module/content structure
    const modules = lessons.map((lesson) => ({
      id: lesson.id,
      name: lesson.title,
      description: lesson.description || null,
      order: lesson.order,
      contents: [
        // Lesson content itself
        {
          id: `lesson-${lesson.id}`,
          title: lesson.title,
          type: "lesson",
          order: lesson.order,
          body: lesson.content || null,
          lessonDate: lesson.lessonDate.toISOString(),
        },
        // Resources as content items
        ...lesson.resources.map((resource, idx) => ({
          id: resource.id,
          title: resource.title,
          type: resource.resourceType.toLowerCase(), // e.g., "pdf", "video", "link"
          order: lesson.order * 1000 + idx + 1, // Order within lesson
          url: resource.url || null,
          s3Key: resource.s3Key || null,
          description: resource.description || null,
        })),
      ],
    }));

    return NextResponse.json({
      modules,
    });
  } catch (error) {
    console.error("Error fetching content:", error);
    return NextResponse.json(
      { message: "Internal server error" },
      { status: 500 }
    );
  }
}


