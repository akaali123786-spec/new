import { NextRequest, NextResponse } from "next/server";
import { getAdmissionLeadById } from "@/features/admin/admissions/queries/get-admission-lead-by-id";
import { updateAdmissionLead, deleteAdmissionLead } from "@/features/admin/admissions/mutations/update-admission-lead";
import { AdmissionLeadStatus } from "@prisma/client";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const lead = await getAdmissionLeadById(id);

    if (!lead) {
      return NextResponse.json(
        { error: "Admission lead not found" },
        { status: 404 }
      );
    }

    return NextResponse.json(lead);
  } catch (error) {
    console.error("Error fetching admission lead:", error);
    return NextResponse.json(
      { error: "Failed to fetch admission lead" },
      { status: 500 }
    );
  }
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const body = await request.json();

    const lead = await updateAdmissionLead({
      id,
      studentName: body.studentName,
      dateOfBirth: body.dateOfBirth ? new Date(body.dateOfBirth) : undefined,
      gender: body.gender,
      previousSchool: body.previousSchool,
      classAppliedFor: body.classAppliedFor,
      fatherName: body.fatherName,
      motherName: body.motherName,
      mobileNumber: body.mobileNumber,
      alternateMobile: body.alternateMobile,
      email: body.email,
      address: body.address,
      source: body.source,
      status: body.status as AdmissionLeadStatus,
      coordinatorId: body.coordinatorId,
      currentStepId: body.currentStepId,
    });

    return NextResponse.json(lead);
  } catch (error) {
    console.error("Error updating admission lead:", error);
    return NextResponse.json(
      { error: "Failed to update admission lead" },
      { status: 500 }
    );
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    await deleteAdmissionLead(id);

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Error deleting admission lead:", error);
    return NextResponse.json(
      { error: "Failed to delete admission lead" },
      { status: 500 }
    );
  }
}
