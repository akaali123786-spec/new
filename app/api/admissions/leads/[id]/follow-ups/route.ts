import { NextRequest, NextResponse } from "next/server";
import { createFollowUp, deleteFollowUp } from "@/features/admin/admissions/mutations/manage-follow-ups";

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: leadId } = await params;
    const body = await request.json();

    const followUp = await createFollowUp({
      leadId,
      followUpDate: new Date(body.followUpDate),
      notes: body.notes,
      coordinatorId: body.coordinatorId,
    });

    return NextResponse.json(followUp, { status: 201 });
  } catch (error) {
    console.error("Error creating follow-up:", error);
    return NextResponse.json(
      { error: "Failed to create follow-up" },
      { status: 500 }
    );
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: leadId } = await params;
    const searchParams = request.nextUrl.searchParams;
    const followUpId = searchParams.get("followUpId");

    if (!followUpId) {
      return NextResponse.json(
        { error: "followUpId is required" },
        { status: 400 }
      );
    }

    await deleteFollowUp(followUpId, leadId);

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Error deleting follow-up:", error);
    return NextResponse.json(
      { error: "Failed to delete follow-up" },
      { status: 500 }
    );
  }
}
