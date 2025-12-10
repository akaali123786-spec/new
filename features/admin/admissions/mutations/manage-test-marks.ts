"use server";

import { db } from "@/lib/db";
import { revalidatePath } from "next/cache";
import { getAuthOrRedirect } from "@/features/auth/queries/get-auth-or-redirect";

export interface TestMarkInput {
  subjectName: string;
  maxMarks: number;
  obtainedMarks?: number | null;
}

export interface SaveTestMarksInput {
  leadId: string;
  testDate: Date;
  subjects: TestMarkInput[];
}

export async function saveTestMarks(input: SaveTestMarksInput) {
  await getAuthOrRedirect();
  
  const { leadId, testDate, subjects } = input;

  // Use a transaction to update all test marks
  await db.$transaction(async (tx) => {
    // Delete existing test marks for this lead
    await tx.admissionTestMark.deleteMany({
      where: { leadId },
    });

    // Create new test marks
    await tx.admissionTestMark.createMany({
      data: subjects.map((subject) => ({
        leadId,
        testDate,
        subjectName: subject.subjectName,
        maxMarks: subject.maxMarks,
        obtainedMarks: subject.obtainedMarks,
      })),
    });
  });

  revalidatePath(`/admin/admissions/${leadId}`);
}

export async function updateTestDate(leadId: string, testDate: Date) {
  await getAuthOrRedirect();
  
  await db.admissionTestMark.updateMany({
    where: { leadId },
    data: { testDate },
  });

  revalidatePath(`/admin/admissions/${leadId}`);
}
