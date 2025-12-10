"use server";

import { db } from "@/lib/db";
import { getAuthOrRedirect } from "@/features/auth/queries/get-auth-or-redirect";

export interface AdmissionCoordinatorItem {
  id: string;
  name: string;
  email: string | null;
  phone: string | null;
  isActive: boolean;
}

export async function getAdmissionCoordinators(): Promise<AdmissionCoordinatorItem[]> {
  await getAuthOrRedirect();
  
  const coordinators = await db.admissionCoordinator.findMany({
    where: { isActive: true },
    orderBy: { name: "asc" },
  });

  return coordinators.map((c) => ({
    id: c.id,
    name: c.name,
    email: c.email,
    phone: c.phone,
    isActive: c.isActive,
  }));
}

export interface AdmissionProcessStepItem {
  id: string;
  name: string;
  description: string | null;
  color: string;
  order: number;
  isTerminal: boolean;
  isPositive: boolean;
  isActive: boolean;
}

export async function getAdmissionProcessSteps(): Promise<AdmissionProcessStepItem[]> {
  await getAuthOrRedirect();
  
  const steps = await db.admissionProcessStep.findMany({
    where: { isActive: true },
    orderBy: { order: "asc" },
  });

  return steps.map((s) => ({
    id: s.id,
    name: s.name,
    description: s.description,
    color: s.color,
    order: s.order,
    isTerminal: s.isTerminal,
    isPositive: s.isPositive,
    isActive: s.isActive,
  }));
}

/**
 * Get the default/first step for new leads
 */
export async function getDefaultAdmissionStep(): Promise<AdmissionProcessStepItem | null> {
  await getAuthOrRedirect();
  
  const step = await db.admissionProcessStep.findFirst({
    where: { isActive: true },
    orderBy: { order: "asc" },
  });

  if (!step) return null;

  return {
    id: step.id,
    name: step.name,
    description: step.description,
    color: step.color,
    order: step.order,
    isTerminal: step.isTerminal,
    isPositive: step.isPositive,
    isActive: step.isActive,
  };
}

export interface LeadSourceItem {
  id: string;
  name: string;
  isActive: boolean;
}

export async function getLeadSources(): Promise<LeadSourceItem[]> {
  await getAuthOrRedirect();
  
  const sources = await db.leadSource.findMany({
    where: { isActive: true },
    orderBy: { name: "asc" },
  });

  return sources.map((s) => ({
    id: s.id,
    name: s.name,
    isActive: s.isActive,
  }));
}

export interface AdmissionClassItem {
  id: string;
  name: string;
  order: number;
  isActive: boolean;
}

export async function getAdmissionClasses(): Promise<AdmissionClassItem[]> {
  await getAuthOrRedirect();
  
  const classes = await db.admissionClass.findMany({
    where: { isActive: true },
    orderBy: { order: "asc" },
  });

  return classes.map((c) => ({
    id: c.id,
    name: c.name,
    order: c.order,
    isActive: c.isActive,
  }));
}

/**
 * Get the current admission year setting
 */
export async function getCurrentAdmissionYear(): Promise<string> {
  await getAuthOrRedirect();
  
  const settings = await db.admissionSettings.findFirst();
  
  if (!settings) {
    // Calculate default if no settings exist
    const now = new Date();
    const month = now.getMonth() + 1;
    const year = now.getFullYear();
    
    if (month >= 1 && month <= 3) {
      return `${year}-${year + 1}`;
    } else {
      return `${year + 1}-${year + 2}`;
    }
  }
  
  return settings.currentAdmissionYear;
}

/**
 * Update the current admission year setting
 */
export async function updateCurrentAdmissionYear(year: string): Promise<string> {
  await getAuthOrRedirect();
  
  // Upsert - create if doesn't exist, update if it does
  const settings = await db.admissionSettings.upsert({
    where: { id: "default" },
    update: { currentAdmissionYear: year },
    create: { id: "default", currentAdmissionYear: year },
  });
  
  return settings.currentAdmissionYear;
}
