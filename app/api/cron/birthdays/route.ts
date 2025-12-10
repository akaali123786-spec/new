import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";

/**
 * POST /api/cron/birthdays
 * Generate birthday greetings for students with birthdays today.
 * Protected by CRON_SECRET environment variable.
 *
 * Trigger options:
 * - Vercel Cron: Add to vercel.json
 * - VPS: System cron calling `curl -X POST https://app/api/cron/birthdays -H "x-cron-secret: xxx"`
 * - External: cron-job.org or similar service
 */
export async function POST(request: NextRequest) {
  try {
    // Verify cron secret
    const secret = request.headers.get("x-cron-secret");
    const expectedSecret = process.env.CRON_SECRET;

    if (!expectedSecret) {
      console.error("CRON_SECRET environment variable is not set");
      return NextResponse.json(
        { error: "Server configuration error" },
        { status: 500 }
      );
    }

    if (secret !== expectedSecret) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // Get active academic year
    const academicYear = await db.academicYear.findFirst({
      where: { isActive: true },
    });

    if (!academicYear) {
      return NextResponse.json(
        { error: "No active academic year found" },
        { status: 400 }
      );
    }

    // Get today's date components
    const today = new Date();
    const month = today.getMonth() + 1; // JavaScript months are 0-indexed
    const day = today.getDate();

    // Find students with birthday today (match month and day)
    // Using raw query to extract month and day from date field
    const studentsWithBirthdayToday = await db.student.findMany({
      where: {
        status: "ACTIVE",
        // Use Prisma's date filtering with raw SQL for month/day extraction
        AND: [
          {
            dateOfBirth: {
              not: null,
            },
          },
        ],
      },
      select: {
        id: true,
        firstName: true,
        lastName: true,
        dateOfBirth: true,
      },
    });

    // Filter students whose birthday matches today (month and day)
    const birthdayStudents = studentsWithBirthdayToday.filter((student) => {
      const dob = new Date(student.dateOfBirth);
      return dob.getMonth() + 1 === month && dob.getDate() === day;
    });

    // Check which students already have greetings for this academic year
    const existingGreetings = await db.birthdayGreeting.findMany({
      where: {
        academicYearId: academicYear.id,
        studentId: {
          in: birthdayStudents.map((s) => s.id),
        },
      },
      select: {
        studentId: true,
      },
    });

    const existingStudentIds = new Set(existingGreetings.map((g) => g.studentId));

    // Filter out students who already have greetings
    const studentsNeedingGreetings = birthdayStudents.filter(
      (student) => !existingStudentIds.has(student.id)
    );

    // Create birthday greetings for students who don't have one yet
    if (studentsNeedingGreetings.length > 0) {
      await db.birthdayGreeting.createMany({
        data: studentsNeedingGreetings.map((student) => ({
          studentId: student.id,
          academicYearId: academicYear.id,
          message: "Happy Birthday!",
        })),
        skipDuplicates: true, // Extra safety
      });
    }

    return NextResponse.json({
      success: true,
      date: today.toISOString().split("T")[0],
      academicYear: academicYear.year,
      birthdaysFound: birthdayStudents.length,
      greetingsCreated: studentsNeedingGreetings.length,
      alreadyGreeted: existingStudentIds.size,
      students: studentsNeedingGreetings.map((s) => ({
        id: s.id,
        name: `${s.firstName} ${s.lastName}`,
      })),
    });
  } catch (error) {
    console.error("Error in birthday cron job:", error);
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : "Internal server error",
      },
      { status: 500 }
    );
  }
}

/**
 * GET /api/cron/birthdays
 * Check today's birthdays without creating greetings (for testing/preview)
 */
export async function GET(request: NextRequest) {
  try {
    // Verify cron secret
    const secret = request.headers.get("x-cron-secret");
    const expectedSecret = process.env.CRON_SECRET;

    if (!expectedSecret || secret !== expectedSecret) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // Get today's date components
    const today = new Date();
    const month = today.getMonth() + 1;
    const day = today.getDate();

    // Find students with birthday today
    const studentsWithBirthdayToday = await db.student.findMany({
      where: {
        status: "ACTIVE",
      },
      select: {
        id: true,
        firstName: true,
        lastName: true,
        dateOfBirth: true,
        grade: {
          select: {
            name: true,
          },
        },
        gradeSection: {
          select: {
            section: true,
          },
        },
      },
    });

    // Filter students whose birthday matches today
    const birthdayStudents = studentsWithBirthdayToday.filter((student) => {
      const dob = new Date(student.dateOfBirth);
      return dob.getMonth() + 1 === month && dob.getDate() === day;
    });

    return NextResponse.json({
      success: true,
      date: today.toISOString().split("T")[0],
      birthdaysToday: birthdayStudents.length,
      students: birthdayStudents.map((s) => ({
        id: s.id,
        name: `${s.firstName} ${s.lastName}`,
        grade: s.grade?.name,
        section: s.gradeSection?.section,
        dateOfBirth: s.dateOfBirth,
      })),
    });
  } catch (error) {
    console.error("Error checking birthdays:", error);
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : "Internal server error",
      },
      { status: 500 }
    );
  }
}
