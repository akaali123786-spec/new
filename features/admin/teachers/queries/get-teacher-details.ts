"use server";

import { db } from "@/lib/db";
import { getAuthOrRedirect } from "@/features/auth/queries/get-auth-or-redirect";
import { getActiveAcademicYear } from "@/features/admin/academic-year/queries/get-active-academic-year";

export async function getTeacherDetails(teacherId: string) {
  await getAuthOrRedirect();

  const academicYear = await getActiveAcademicYear();

  const teacher = await db.staff.findUnique({
    where: { id: teacherId },
    include: {
      classTeacherSections: {
        where: {
          academicYearId: academicYear.id,
        },
        include: {
          grade: {
            select: {
              id: true,
              name: true,
            },
          },
          _count: {
            select: {
              studentEnrollments: true,
            },
          },
        },
      },
      timetableEntries: {
        where: {
          teacherId: teacherId,
          gradeSection: {
            academicYearId: academicYear.id,
          },
        },
        include: {
          subject: {
            select: {
              id: true,
              name: true,
              code: true,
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
        orderBy: [
          { dayOfWeek: "asc" },
          { period: "asc" },
        ],
      },
    },
  });

  if (!teacher) {
    return null;
  }

  // Get unique subjects taught by this teacher
  const subjectsMap = new Map<string, {
    id: string;
    name: string;
    code: string | null;
    sections: Array<{
      gradeId: string;
      gradeName: string;
      sectionId: string;
      section: string;
    }>;
  }>();

  teacher.timetableEntries.forEach((entry) => {
    if (entry.subject) {
      const subjectId = entry.subject.id;
      if (!subjectsMap.has(subjectId)) {
        subjectsMap.set(subjectId, {
          id: entry.subject.id,
          name: entry.subject.name,
          code: entry.subject.code,
          sections: [],
        });
      }
      const subject = subjectsMap.get(subjectId)!;
      const sectionId = entry.gradeSection.id;
      const section = entry.gradeSection.section;
      const gradeId = entry.gradeSection.grade.id;
      const gradeName = entry.gradeSection.grade.name;
      
      // Check if this section is already added
      if (!subject.sections.some(s => s.sectionId === sectionId)) {
        subject.sections.push({
          gradeId,
          gradeName,
          sectionId,
          section,
        });
      }
    }
  });

  // Format timetable entries for schedule
  const scheduleEvents = teacher.timetableEntries.map((entry) => {
    // dayOfWeek: 1 = Monday, 7 = Sunday
    const dayNames = ["", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
    const dayName = dayNames[entry.dayOfWeek] || "Unknown";
    
    // Format time
    const formatTime = (time: string) => {
      const [hours, minutes] = time.split(":");
      const hour = parseInt(hours, 10);
      const ampm = hour >= 12 ? "PM" : "AM";
      const displayHour = hour % 12 || 12;
      return `${displayHour}:${minutes} ${ampm}`;
    };

    return {
      id: entry.id,
      title: entry.subject?.name || "Unknown Subject",
      type: "lecture",
      time: `${formatTime(entry.startTime)} - ${formatTime(entry.endTime)}`,
      date: dayName,
      location: entry.room || "TBA",
      courseCode: entry.subject?.code || null,
      courseColor: null,
      students: null,
      gradeName: entry.gradeSection.grade.name,
      section: entry.gradeSection.section,
      dayOfWeek: entry.dayOfWeek,
      period: entry.period,
    };
  });

  return {
    id: teacher.id,
    name: teacher.name,
    email: teacher.email,
    phone: teacher.phone,
    picture: teacher.pictures3Key || "",
    status: teacher.status,
    joinDate: teacher.joinDate.toISOString().split("T")[0],
    address: teacher.address,
    classTeacherSections: teacher.classTeacherSections.map((section) => ({
      id: section.id,
      gradeId: section.grade.id,
      gradeName: section.grade.name,
      section: section.section,
      studentCount: section._count.studentEnrollments,
    })),
    subjects: Array.from(subjectsMap.values()),
    schedule: scheduleEvents,
  };
}

