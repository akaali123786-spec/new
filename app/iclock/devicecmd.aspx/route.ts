import { NextRequest, NextResponse } from "next/server";

/**
 * ESSL/ZKTeco iClock Protocol - Device Command Handler
 * 
 * Handles device command confirmations
 */

export async function GET(request: NextRequest) {
  return new NextResponse("OK", {
    status: 200,
    headers: { "Content-Type": "text/plain" },
  });
}

export async function POST(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const params = Object.fromEntries(searchParams.entries());
  
  console.log("=== ESSL DeviceCmd ===");
  console.log("Device:", params.SN || params.sn);
  console.log("======================");
  
  return new NextResponse("OK", {
    status: 200,
    headers: { "Content-Type": "text/plain" },
  });
}

