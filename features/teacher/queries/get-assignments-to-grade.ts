"use server";

export async function getAssignmentsToGrade() {
  return [
    {
      id: "assign-1",
      courseId: "1",
      courseName: "Introduction to Computer Science",
      courseColor: "#3b82f6",
      assignmentName: "Week 3: Data Structures Assignment",
      submissions: 12,
      totalStudents: 25,
      daysOverdue: 0,
      avgTimeToGrade: "5 min",
    },
    {
      id: "assign-2",
      courseId: "2",
      courseName: "Advanced Mathematics",
      courseColor: "#8b5cf6",
      assignmentName: "Calculus Problem Set 2",
      submissions: 8,
      totalStudents: 20,
      daysOverdue: 2,
      avgTimeToGrade: "8 min",
    },
    {
      id: "assign-3",
      courseId: "3",
      courseName: "Web Development Fundamentals",
      courseColor: "#10b981",
      assignmentName: "React Component Project",
      submissions: 15,
      totalStudents: 18,
      daysOverdue: 0,
      avgTimeToGrade: "10 min",
    },
  ];
}

