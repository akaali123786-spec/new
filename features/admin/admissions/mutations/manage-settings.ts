"use server";

import { db } from "@/lib/db";
import { revalidatePath } from "next/cache";
import { getAuthOrRedirect } from "@/features/auth/queries/get-auth-or-redirect";

// ==========================================
// COORDINATORS
// ==========================================

export async function createCoordinator(name: string, email?: string, phone?: string) {
  await getAuthOrRedirect();
  
  const coordinator = await db.admissionCoordinator.create({
    data: { name, email, phone },
  });

  revalidatePath("/admin/admissions/settings");

  return coordinator;
}

export async function updateCoordinator(id: string, name: string) {
  await getAuthOrRedirect();
  
  const coordinator = await db.admissionCoordinator.update({
    where: { id },
    data: { name },
  });

  revalidatePath("/admin/admissions/settings");

  return coordinator;
}

export async function deleteCoordinator(id: string) {
  await getAuthOrRedirect();
  
  await db.admissionCoordinator.update({
    where: { id },
    data: { isActive: false },
  });

  revalidatePath("/admin/admissions/settings");
}

// ==========================================
// PROCESS STEPS (Workflow Steps)
// ==========================================

export interface ProcessStepInput {
  name: string;
  description?: string;
  color: string;
  order: number;
  isTerminal?: boolean;
  isPositive?: boolean;
}

export async function createProcessStep(input: ProcessStepInput) {
  await getAuthOrRedirect();
  
  const step = await db.admissionProcessStep.create({
    data: {
      name: input.name,
      description: input.description,
      color: input.color,
      order: input.order,
      isTerminal: input.isTerminal || false,
      isPositive: input.isPositive !== false, // Default to true
    },
  });

  revalidatePath("/admin/admissions/settings");
  revalidatePath("/admin/admissions");

  return step;
}

export async function updateProcessStep(id: string, input: Partial<ProcessStepInput>) {
  await getAuthOrRedirect();
  
  const step = await db.admissionProcessStep.update({
    where: { id },
    data: input,
  });

  revalidatePath("/admin/admissions/settings");
  revalidatePath("/admin/admissions");

  return step;
}

export async function deleteProcessStep(id: string) {
  await getAuthOrRedirect();
  
  await db.admissionProcessStep.update({
    where: { id },
    data: { isActive: false },
  });

  revalidatePath("/admin/admissions/settings");
}

export async function reorderProcessSteps(steps: { id: string; order: number }[]) {
  await getAuthOrRedirect();
  
  await db.$transaction(
    steps.map((step) =>
      db.admissionProcessStep.update({
        where: { id: step.id },
        data: { order: step.order },
      })
    )
  );

  revalidatePath("/admin/admissions/settings");
}

// ==========================================
// LEAD SOURCES
// ==========================================

export async function createLeadSource(name: string) {
  await getAuthOrRedirect();
  
  const source = await db.leadSource.create({
    data: { name },
  });

  revalidatePath("/admin/admissions/settings");

  return source;
}

export async function updateLeadSource(id: string, name: string) {
  await getAuthOrRedirect();
  
  const source = await db.leadSource.update({
    where: { id },
    data: { name },
  });

  revalidatePath("/admin/admissions/settings");

  return source;
}

export async function deleteLeadSource(id: string) {
  await getAuthOrRedirect();
  
  await db.leadSource.update({
    where: { id },
    data: { isActive: false },
  });

  revalidatePath("/admin/admissions/settings");
}

// ==========================================
// ADMISSION CLASSES
// ==========================================

export async function createAdmissionClass(name: string, order: number = 0) {
  await getAuthOrRedirect();
  
  const admissionClass = await db.admissionClass.create({
    data: { name, order },
  });

  revalidatePath("/admin/admissions/settings");

  return admissionClass;
}

export async function updateAdmissionClass(id: string, name: string) {
  await getAuthOrRedirect();
  
  const admissionClass = await db.admissionClass.update({
    where: { id },
    data: { name },
  });

  revalidatePath("/admin/admissions/settings");

  return admissionClass;
}

export async function deleteAdmissionClass(id: string) {
  await getAuthOrRedirect();
  
  await db.admissionClass.update({
    where: { id },
    data: { isActive: false },
  });

  revalidatePath("/admin/admissions/settings");
}
