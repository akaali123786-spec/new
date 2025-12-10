"use server";

import { db } from "@/lib/db";
import { getAuthOrRedirect } from "@/features/auth/queries/get-auth-or-redirect";

export interface AdmissionLeadListItem {
  id: string;
  studentName: string;
  fatherName: string | null;
  motherName: string | null;
  mobileNumber: string;
  classAppliedFor: string;
  enquiryDate: Date;
  admissionYear: string;
  coordinator: {
    id: string;
    name: string;
  } | null;
  currentStep: {
    id: string;
    name: string;
    color: string;
    isTerminal: boolean;
    isPositive: boolean;
  } | null;
  source: string | null;
}

export interface GetAdmissionLeadsParams {
  search?: string;
  classAppliedFor?: string;
  currentStepId?: string; // Filter by current workflow step
  coordinatorId?: string;
  dateRange?: "today" | "week" | "month" | "all";
  admissionYear?: string;
}

export async function getAdmissionLeads(
  params: GetAdmissionLeadsParams
): Promise<AdmissionLeadListItem[]> {
  await getAuthOrRedirect();
  
  const { search, classAppliedFor, currentStepId, coordinatorId, dateRange, admissionYear } = params;

  // Calculate date filter
  let dateFilter: { gte?: Date } = {};
  if (dateRange && dateRange !== "all") {
    const now = new Date();
    now.setHours(0, 0, 0, 0);

    switch (dateRange) {
      case "today":
        dateFilter = { gte: now };
        break;
      case "week":
        const weekAgo = new Date(now);
        weekAgo.setDate(weekAgo.getDate() - 7);
        dateFilter = { gte: weekAgo };
        break;
      case "month":
        const monthAgo = new Date(now);
        monthAgo.setMonth(monthAgo.getMonth() - 1);
        dateFilter = { gte: monthAgo };
        break;
    }
  }

  const leads = await db.admissionLead.findMany({
    where: {
      ...(search && {
        OR: [
          { studentName: { contains: search, mode: "insensitive" } },
          { mobileNumber: { contains: search } },
          { fatherName: { contains: search, mode: "insensitive" } },
          { motherName: { contains: search, mode: "insensitive" } },
        ],
      }),
      ...(classAppliedFor && classAppliedFor !== "all" && { classAppliedFor }),
      ...(currentStepId && currentStepId !== "all" && { currentStepId }),
      ...(coordinatorId && coordinatorId !== "all" && { coordinatorId }),
      ...(admissionYear && admissionYear !== "all" && { admissionYear }),
      ...(dateFilter.gte && { enquiryDate: dateFilter }),
    },
    include: {
      coordinator: {
        select: {
          id: true,
          name: true,
        },
      },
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
    orderBy: {
      enquiryDate: "desc",
    },
  });

  return leads.map((lead) => ({
    id: lead.id,
    studentName: lead.studentName,
    fatherName: lead.fatherName,
    motherName: lead.motherName,
    mobileNumber: lead.mobileNumber,
    classAppliedFor: lead.classAppliedFor,
    enquiryDate: lead.enquiryDate,
    admissionYear: lead.admissionYear,
    coordinator: lead.coordinator,
    currentStep: lead.currentStep,
    source: lead.source,
  }));
}

/**
 * Get list of distinct admission years for filtering
 */
export async function getAdmissionYears(): Promise<string[]> {
  await getAuthOrRedirect();
  
  const years = await db.admissionLead.findMany({
    select: {
      admissionYear: true,
    },
    distinct: ["admissionYear"],
    orderBy: {
      admissionYear: "desc",
    },
  });

  return years.map((y) => y.admissionYear);
}

// Step-wise funnel statistics
export interface StepStats {
  stepId: string;
  stepName: string;
  stepColor: string;
  stepOrder: number;
  isTerminal: boolean;
  isPositive: boolean;
  count: number;
}

export interface AdmissionStats {
  totalLeads: number;
  todayLeads: number;
  todayFollowUps: number;
  activeLeads: number; // Non-terminal leads
  confirmedLeads: number; // Terminal + positive leads
  lostLeads: number; // Terminal + negative leads
  stepStats: StepStats[]; // Funnel breakdown
}

export async function getAdmissionStats(admissionYear?: string): Promise<AdmissionStats> {
  await getAuthOrRedirect();
  
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const yearFilter = admissionYear && admissionYear !== "all" ? { admissionYear } : {};

  // Get all workflow steps
  const steps = await db.admissionProcessStep.findMany({
    where: { isActive: true },
    orderBy: { order: "asc" },
  });

  // Count leads per step
  const stepCounts = await db.admissionLead.groupBy({
    by: ["currentStepId"],
    where: yearFilter,
    _count: { id: true },
  });

  const stepCountMap = new Map(
    stepCounts.map((sc) => [sc.currentStepId, sc._count.id])
  );

  const stepStats: StepStats[] = steps.map((step) => ({
    stepId: step.id,
    stepName: step.name,
    stepColor: step.color,
    stepOrder: step.order,
    isTerminal: step.isTerminal,
    isPositive: step.isPositive,
    count: stepCountMap.get(step.id) || 0,
  }));

  // Calculate aggregate stats
  const [totalLeads, todayLeads, todayFollowUps] = await Promise.all([
    db.admissionLead.count({
      where: yearFilter,
    }),
    db.admissionLead.count({
      where: {
        ...yearFilter,
        enquiryDate: { gte: today },
      },
    }),
    db.admissionFollowUp.count({
      where: {
        followUpDate: { gte: today },
        ...(admissionYear && admissionYear !== "all" && {
          lead: { admissionYear },
        }),
      },
    }),
  ]);

  // Calculate derived stats from step stats
  const activeLeads = stepStats
    .filter((s) => !s.isTerminal)
    .reduce((sum, s) => sum + s.count, 0);
  
  const confirmedLeads = stepStats
    .filter((s) => s.isTerminal && s.isPositive)
    .reduce((sum, s) => sum + s.count, 0);
  
  const lostLeads = stepStats
    .filter((s) => s.isTerminal && !s.isPositive)
    .reduce((sum, s) => sum + s.count, 0);

  return {
    totalLeads,
    todayLeads,
    todayFollowUps,
    activeLeads,
    confirmedLeads,
    lostLeads,
    stepStats,
  };
}
