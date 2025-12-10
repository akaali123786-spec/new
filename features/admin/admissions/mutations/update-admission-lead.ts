"use server";

import { db } from "@/lib/db";
import { revalidatePath } from "next/cache";
import { getAuthOrRedirect } from "@/features/auth/queries/get-auth-or-redirect";

export interface UpdateAdmissionLeadInput {
  id: string;
  studentName?: string;
  dateOfBirth?: Date | null;
  gender?: string | null;
  previousSchool?: string | null;
  classAppliedFor?: string;
  fatherName?: string | null;
  motherName?: string | null;
  mobileNumber?: string;
  alternateMobile?: string | null;
  email?: string | null;
  address?: string | null;
  admissionYear?: string;
  source?: string | null;
  coordinatorId?: string | null;
  currentStepId?: string | null;
}

export async function updateAdmissionLead(input: UpdateAdmissionLeadInput) {
  await getAuthOrRedirect();
  
  const { id, ...data } = input;

  const lead = await db.admissionLead.update({
    where: { id },
    data,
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
  revalidatePath(`/admin/admissions/${id}`);

  return lead;
}

/**
 * Move lead to a new workflow step
 */
export async function updateLeadStep(id: string, stepId: string) {
  await getAuthOrRedirect();
  
  const lead = await db.admissionLead.update({
    where: { id },
    data: { currentStepId: stepId },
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
  revalidatePath(`/admin/admissions/${id}`);

  return lead;
}

export async function deleteAdmissionLead(id: string) {
  await getAuthOrRedirect();
  
  await db.admissionLead.delete({
    where: { id },
  });

  revalidatePath("/admin/admissions");
}
