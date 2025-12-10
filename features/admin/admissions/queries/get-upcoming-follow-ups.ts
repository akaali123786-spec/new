"use server";

import { db } from "@/lib/db";
import { getAuthOrRedirect } from "@/features/auth/queries/get-auth-or-redirect";

export interface UpcomingFollowUp {
  id: string;
  followUpDate: Date;
  notes: string;
  lead: {
    id: string;
    studentName: string;
    mobileNumber: string;
    classAppliedFor: string;
    currentStep: {
      id: string;
      name: string;
      color: string;
      isTerminal: boolean;
      isPositive: boolean;
    } | null;
    coordinator: {
      id: string;
      name: string;
    } | null;
  };
}

export interface GetUpcomingFollowUpsParams {
  days?: number; // Number of days ahead to show (default: 7)
  admissionYear?: string;
}

export async function getUpcomingFollowUps(
  params: GetUpcomingFollowUpsParams = {}
): Promise<UpcomingFollowUp[]> {
  await getAuthOrRedirect();
  
  const { days = 7, admissionYear } = params;

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const endDate = new Date(today);
  endDate.setDate(endDate.getDate() + days);
  endDate.setHours(23, 59, 59, 999);

  const followUps = await db.admissionFollowUp.findMany({
    where: {
      followUpDate: {
        gte: today,
        lte: endDate,
      },
      ...(admissionYear && admissionYear !== "all" && {
        lead: { admissionYear },
      }),
    },
    include: {
      lead: {
        select: {
          id: true,
          studentName: true,
          mobileNumber: true,
          classAppliedFor: true,
          admissionYear: true,
          currentStep: {
            select: {
              id: true,
              name: true,
              color: true,
              isTerminal: true,
              isPositive: true,
            },
          },
          coordinator: {
            select: {
              id: true,
              name: true,
            },
          },
        },
      },
    },
    orderBy: {
      followUpDate: "asc",
    },
  });

  return followUps.map((followUp) => ({
    id: followUp.id,
    followUpDate: followUp.followUpDate,
    notes: followUp.notes,
    lead: {
      id: followUp.lead.id,
      studentName: followUp.lead.studentName,
      mobileNumber: followUp.lead.mobileNumber,
      classAppliedFor: followUp.lead.classAppliedFor,
      currentStep: followUp.lead.currentStep,
      coordinator: followUp.lead.coordinator,
    },
  }));
}
