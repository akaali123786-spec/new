"use server";

import { db } from "@/lib/db";
import { revalidatePath } from "next/cache";
import { getAuthOrRedirect } from "@/features/auth/queries/get-auth-or-redirect";

/**
 * Calculate the default admission year based on the enquiry date.
 * Logic: Admissions are typically for the NEXT academic year
 * - If enquiry is in Jan-Mar, admission is for currentYear-nextYear (e.g., Jan 2024 -> 2024-2025)
 * - If enquiry is in Apr-Dec, admission is for nextYear-yearAfter (e.g., Apr 2024 -> 2025-2026)
 */
function calculateDefaultAdmissionYear(enquiryDate: Date): string {
  const month = enquiryDate.getMonth() + 1; // getMonth() returns 0-11
  const year = enquiryDate.getFullYear();

  if (month >= 1 && month <= 3) {
    // Jan-Mar: admission for current year to next year
    return `${year}-${year + 1}`;
  } else {
    // Apr-Dec: admission for next year to year after
    return `${year + 1}-${year + 2}`;
  }
}

export interface CreateAdmissionLeadInput {
  studentName: string;
  dateOfBirth?: Date;
  gender?: string;
  previousSchool?: string;
  classAppliedFor: string;
  fatherName?: string;
  motherName?: string;
  mobileNumber: string;
  alternateMobile?: string;
  email?: string;
  address?: string;
  enquiryDate: Date;
  admissionYear?: string; // Optional - will be calculated if not provided
  source?: string;
  coordinatorId?: string;
  currentStepId?: string; // Optional - will use first step if not provided
}

export async function createAdmissionLead(input: CreateAdmissionLeadInput) {
  await getAuthOrRedirect();
  
  // Calculate admission year if not provided
  const admissionYear = input.admissionYear || calculateDefaultAdmissionYear(input.enquiryDate);

  // Get the first workflow step if not provided
  let currentStepId = input.currentStepId;
  if (!currentStepId) {
    const firstStep = await db.admissionProcessStep.findFirst({
      where: { isActive: true },
      orderBy: { order: "asc" },
      select: { id: true },
    });
    currentStepId = firstStep?.id;
  }

  const lead = await db.admissionLead.create({
    data: {
      studentName: input.studentName,
      dateOfBirth: input.dateOfBirth,
      gender: input.gender,
      previousSchool: input.previousSchool,
      classAppliedFor: input.classAppliedFor,
      fatherName: input.fatherName,
      motherName: input.motherName,
      mobileNumber: input.mobileNumber,
      alternateMobile: input.alternateMobile,
      email: input.email,
      address: input.address,
      enquiryDate: input.enquiryDate,
      admissionYear,
      source: input.source,
      coordinatorId: input.coordinatorId,
      currentStepId,
    },
    include: {
      currentStep: {
        select: {
          id: true,
          name: true,
          color: true,
          isTerminal: true,
          isPositive: true,
        },
      },
    },
  });

  revalidatePath("/admin/admissions");

  return lead;
}
