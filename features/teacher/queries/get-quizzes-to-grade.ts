"use server";

export async function getQuizzesToGrade() {
  return [
    {
      id: "quiz-1",
      courseId: "1",
      courseName: "Introduction to Computer Science",
      courseColor: "#3b82f6",
      quizName: "Midterm Exam",
      attempts: 20,
      totalStudents: 25,
      totalUngradedAnswers: 45,
      daysOverdue: 0,
      avgTimeToGrade: "3 min",
    },
  ];
}

