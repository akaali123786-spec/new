import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { verifyAuth } from "@/lib/auth/middleware";

export async function GET(
  request: NextRequest,
  { params }: { params: { subjectId: string; contentId: string } }
) {
  try {
    const auth = await verifyAuth(request);
    if (!auth) {
      return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
    }

    const { subjectId, contentId } = await params;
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

    // Check if contentId is a lesson or resource
    // If it starts with "lesson-", it's a lesson
    if (contentId.startsWith("lesson-")) {
      const lessonId = contentId.replace("lesson-", "");
      const lesson = await prisma.lesson.findUnique({
        where: { id: lessonId },
        include: {
          gradeSubject: {
            include: {
              subject: true,
            },
          },
          resources: {
            include: {
              attachments: true,
            },
          },
        },
      });

      if (!lesson) {
        return NextResponse.json(
          { message: "Content not found" },
          { status: 404 }
        );
      }

      // Verify lesson belongs to the subject
      if (lesson.gradeSubject.subjectId !== subjectId) {
        return NextResponse.json(
          { message: "Content does not belong to this subject" },
          { status: 403 }
        );
      }

      return NextResponse.json({
        id: `lesson-${lesson.id}`,
        title: lesson.title,
        type: "lesson",
        body: lesson.content || null,
        lessonDate: lesson.lessonDate.toISOString(),
        description: lesson.description || null,
        attachments: lesson.resources.flatMap((resource) =>
          resource.attachments.map((att) => ({
            id: att.id,
            name: att.name,
            url: att.url,
            size: att.fileSize,
            type: att.mimeType,
          }))
        ),
      });
    } else {
      // It's a resource
      const resource = await prisma.resource.findUnique({
        where: { id: contentId },
        include: {
          gradeSubject: {
            include: {
              subject: true,
            },
          },
          lesson: true,
          attachments: true,
        },
      });

      if (!resource) {
        return NextResponse.json(
          { message: "Content not found" },
          { status: 404 }
        );
      }

      // Verify resource belongs to the subject
      if (resource.gradeSubject.subjectId !== subjectId) {
        return NextResponse.json(
          { message: "Content does not belong to this subject" },
          { status: 403 }
        );
      }

      return NextResponse.json({
        id: resource.id,
        title: resource.title,
        type: resource.resourceType.toLowerCase(),
        url: resource.url || null,
        s3Key: resource.s3Key || null,
        description: resource.description || null,
        attachments: resource.attachments.map((att) => ({
          id: att.id,
          name: att.name,
          url: att.url,
          size: att.fileSize,
          type: att.mimeType,
        })),
      });
    }
  } catch (error) {
    console.error("Error fetching content:", error);
    return NextResponse.json(
      { message: "Internal server error" },
      { status: 500 }
    );
  }
}


