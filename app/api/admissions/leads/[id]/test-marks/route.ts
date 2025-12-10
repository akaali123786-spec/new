import { NextRequest, NextResponse } from "next/server";
import { saveTestMarks, updateTestDate } from "@/features/admin/admissions/mutations/manage-test-marks";

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: leadId } = await params;
    const body = await request.json();

    await saveTestMarks({
      leadId,
      testDate: new Date(body.testDate),
      subjects: body.subjects,
    });

    return NextResponse.json({ success: true }, { status: 201 });
  } catch (error) {
    console.error("Error saving test marks:", error);
    return NextResponse.json(
      { error: "Failed to save test marks" },
      { status: 500 }
    );
  }
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: leadId } = await params;
    const body = await request.json();

    if (body.testDate) {
      await updateTestDate(leadId, new Date(body.testDate));
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Error updating test date:", error);
    return NextResponse.json(
      { error: "Failed to update test date" },
      { status: 500 }
    );
  }
}
