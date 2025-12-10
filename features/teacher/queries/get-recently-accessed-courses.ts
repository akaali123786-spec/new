"use server";

import { getTeacherCourses } from "@/features/courses/queries/get-teacher-courses";

export async function getRecentlyAccessedCourses(limit: number) {
  const courses = await getTeacherCourses();
  // Return the first N courses (can be enhanced with actual "recently accessed" tracking)
  return courses.slice(0, limit);
}

