"use server";

import { db } from "@/lib/db";
import { revalidatePath } from "next/cache";
import { getAuthOrRedirect } from "@/features/auth/queries/get-auth-or-redirect";

export interface CreateFollowUpInput {
  leadId: string;
  followUpDate: Date;
  notes: string;
  coordinatorId?: string;
}

export async function createFollowUp(input: CreateFollowUpInput) {
  await getAuthOrRedirect();
  
  const followUp = await db.admissionFollowUp.create({
    data: {
      leadId: input.leadId,
      followUpDate: input.followUpDate,
      notes: input.notes,
      coordinatorId: input.coordinatorId,
    },
  });

  revalidatePath(`/admin/admissions/${input.leadId}`);

  return followUp;
}

export async function deleteFollowUp(id: string, leadId: string) {
  await getAuthOrRedirect();
  
  await db.admissionFollowUp.delete({
    where: { id },
  });

  revalidatePath(`/admin/admissions/${leadId}`);
}
