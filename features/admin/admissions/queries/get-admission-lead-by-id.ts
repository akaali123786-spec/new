"use server";

import { db } from "@/lib/db";
import { getAuthOrRedirect } from "@/features/auth/queries/get-auth-or-redirect";

export interface AdmissionLeadDetails {
  id: string;
  studentName: string;
  dateOfBirth: Date | null;
  gender: string | null;
  previousSchool: string | null;
  classAppliedFor: string;
  fatherName: string | null;
  motherName: string | null;
  mobileNumber: string;
  alternateMobile: string | null;
  email: string | null;
  address: string | null;
  enquiryDate: Date;
  source: string | null;
  coordinator: {
    id: string;
    name: string;
  } | null;
  currentStep: {
    id: string;
    name: string;
    color: string;
    order: number;
    isTerminal: boolean;
    isPositive: boolean;
  } | null;
  followUps: {
    id: string;
    followUpDate: Date;
    notes: string;
    coordinator: {
      id: string;
      name: string;
    } | null;
    createdAt: Date;
  }[];
  testMarks: {
    id: string;
    testDate: Date;
    subjectName: string;
    maxMarks: number;
    obtainedMarks: number | null;
  }[];
  convertedAt: Date | null;
  studentId: string | null;
  createdAt: Date;
}

export async function getAdmissionLeadById(id: string): Promise<AdmissionLeadDetails | null> {
  await getAuthOrRedirect();
  
  const lead = await db.admissionLead.findUnique({
    where: { id },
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
          order: true,
          isTerminal: true,
          isPositive: true,
        },
      },
      followUps: {
        include: {
          coordinator: {
            select: {
              id: true,
              name: true,
            },
          },
        },
        orderBy: {
          followUpDate: "desc",
        },
      },
      testMarks: {
        orderBy: {
          subjectName: "asc",
        },
      },
    },
  });

  if (!lead) return null;

  return {
    id: lead.id,
    studentName: lead.studentName,
    dateOfBirth: lead.dateOfBirth,
    gender: lead.gender,
    previousSchool: lead.previousSchool,
    classAppliedFor: lead.classAppliedFor,
    fatherName: lead.fatherName,
    motherName: lead.motherName,
    mobileNumber: lead.mobileNumber,
    alternateMobile: lead.alternateMobile,
    email: lead.email,
    address: lead.address,
    enquiryDate: lead.enquiryDate,
    source: lead.source,
    coordinator: lead.coordinator,
    currentStep: lead.currentStep,
    followUps: lead.followUps.map((f) => ({
      id: f.id,
      followUpDate: f.followUpDate,
      notes: f.notes,
      coordinator: f.coordinator,
      createdAt: f.createdAt,
    })),
    testMarks: lead.testMarks.map((t) => ({
      id: t.id,
      testDate: t.testDate,
      subjectName: t.subjectName,
      maxMarks: Number(t.maxMarks),
      obtainedMarks: t.obtainedMarks ? Number(t.obtainedMarks) : null,
    })),
    convertedAt: lead.convertedAt,
    studentId: lead.studentId,
    createdAt: lead.createdAt,
  };
}
