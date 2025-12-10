import { NextRequest, NextResponse } from "next/server";

/**
 * ESSL/ZKTeco iClock Protocol - Get Request Handler
 * 
 * The device periodically calls this endpoint to check for commands from the server.
 * We respond with empty "OK" since we don't need to send commands to the device.
 */

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const params = Object.fromEntries(searchParams.entries());
  
  console.log("=== ESSL GetRequest ===");
  console.log("Device:", params.SN || params.sn);
  console.log("=======================");
  
  // Return empty response - no commands to send
  return new NextResponse("OK", {
    status: 200,
    headers: { "Content-Type": "text/plain" },
  });
}

export async function POST(request: NextRequest) {
  // Some devices use POST for this endpoint too
  return GET(request);
}

