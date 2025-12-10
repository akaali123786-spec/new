import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { generateToken } from "@/lib/auth/jwt";

export async function POST(request: NextRequest) {
  try {
    const { email, password } = await request.json();

    // Validate input
    if (!email || !password) {
      return NextResponse.json(
        { message: "Email and password are required" },
        { status: 400 }
      );
    }

    // Find user by email
    const user = await prisma.user.findUnique({
      where: { email: email.toLowerCase().trim() },
      include: {
        student: {
          include: {
            grade: true,
            gradeSection: true,
            enrollments: {
              include: {
                grade: true,
                gradeSection: true,
                academicYear: true,
              },
              orderBy: {
                enrolledAt: "desc",
              },
            },
          },
        },
        staff: true,
        family: true,
      },
    });

    if (!user || !user.password) {
      return NextResponse.json(
        { message: "Invalid credentials" },
        { status: 401 }
      );
    }

    // Verify password
    // NOTE: Currently passwords are stored as plain text in the database
    // For production, you should migrate to hashed passwords using @node-rs/argon2 or bcrypt
    const validPassword = user.password === password;
    if (!validPassword) {
      return NextResponse.json(
        { message: "Invalid credentials" },
        { status: 401 }
      );
    }

    // Update last login timestamp
    await prisma.user.update({
      where: { id: user.id },
      data: { lastLogin: new Date() },
    });

    // Generate JWT token
    const token = generateToken({
      userId: user.id,
      email: user.email!,
      role: user.role || undefined,
    });

    // Get grade and section from current enrollment or direct student fields
    let grade: string | null = null;
    let section: string | null = null;

    if (user.student) {
      // First, try to get from active academic year enrollment
      const activeAcademicYear = await prisma.academicYear.findFirst({
        where: { isActive: true },
      });

      if (activeAcademicYear) {
        const currentEnrollment = user.student.enrollments.find(
          (e) => e.academicYearId === activeAcademicYear.id
        );
        if (currentEnrollment) {
          grade = currentEnrollment.grade?.name || null;
          section = currentEnrollment.gradeSection?.section || currentEnrollment.section || null;
        }
      }

      // Fallback to direct student grade/section if enrollment not found
      if (!grade) {
        grade = user.student.grade?.name || null;
      }
      if (!section) {
        section = user.student.gradeSection?.section || null;
      }
    }

    // Return user data and token
    return NextResponse.json({
      token, // JWT bearer token
      user: {
        id: user.id,
        email: user.email,
        name: user.firstName && user.lastName 
          ? `${user.firstName} ${user.lastName}`.trim()
          : user.email,
        firstName: user.firstName,
        lastName: user.lastName,
        studentId: user.student?.id,
        role: user.role,
        grade,
        section,
      },
    });
  } catch (error) {
    console.error("Login error:", error);
    return NextResponse.json(
      { message: "Internal server error" },
      { status: 500 }
    );
  }
}


