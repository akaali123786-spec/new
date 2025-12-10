"use client";

import { useRouter } from "next/navigation";
import CourseCard, { CourseCardProps } from "@/components/reusable/CourseCard";

export default function TeacherCourseCard(props: CourseCardProps) {
  const router = useRouter();

  return (
    <CourseCard
      {...props}
      onClick={() => {
        router.push(`/teacher/courses/${props.id}`);
      }}
    />
  );
}

