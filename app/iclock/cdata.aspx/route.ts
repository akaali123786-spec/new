import { NextRequest, NextResponse } from "next/server";
import { db as prisma } from "@/lib/db";
import {
  ESSL_DEFAULT_LATE_THRESHOLD_HOUR,
  ESSL_DEFAULT_LATE_THRESHOLD_MINUTE,
} from "@/lib/school_constants";
import { logAuditEvent } from "@/lib/audit/log-audit-event";

// Configuration - can be overridden by environment variables or device config
const LATE_THRESHOLD_HOUR = parseInt(
  process.env.ESSL_LATE_THRESHOLD_HOUR || String(ESSL_DEFAULT_LATE_THRESHOLD_HOUR)
);
const LATE_THRESHOLD_MINUTE = parseInt(
  process.env.ESSL_LATE_THRESHOLD_MINUTE || String(ESSL_DEFAULT_LATE_THRESHOLD_MINUTE)
);

/**
 * ESSL/ZKTeco iClock Protocol Handler
 * 
 * This handles the standard ESSL PUSH protocol which uses /iclock/cdata.aspx
 * The device sends various requests here for:
 * - Initial handshake (options=all)
 * - Attendance data (Stamp field)
 * - Device info
 */

// Handle GET requests (initial connection, options requests)
export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const params = Object.fromEntries(searchParams.entries());
  
  const serialNumber = params.SN || params.sn || "UNKNOWN";
  
  // Check what type of request this is
  if (params.options === "all") {
    // Initial handshake - device is asking for configuration
    console.log("ESSL Device Handshake:", serialNumber);
    
    // Respond with server configuration
    // This tells the device what to send and how often
    return new NextResponse(
      `GET OPTION FROM: ${serialNumber}
ErrorDelay=60
Delay=30
TransTimes=00:00;14:05
TransInterval=1
TransFlag=TransData AttLog\tOpLog\tEnrollUser\tChgUser\tEnrollFP\tChgFP\tFACE\tUserPic
TimeZone=5
Realtime=1
Encrypt=0`,
      {
        status: 200,
        headers: {
          "Content-Type": "text/plain",
        },
      }
    );
  }
  
  // Handle other GET requests
  console.log("ESSL Device GET Request:", params);
  
  return new NextResponse("OK", {
    status: 200,
    headers: { "Content-Type": "text/plain" },
  });
}

// Handle POST requests (attendance data, user data, etc.)
export async function POST(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const params = Object.fromEntries(searchParams.entries());
  
  const serialNumber = params.SN || params.sn || "UNKNOWN";
  const table = params.table || "ATTLOG"; // Type of data being sent
  
  try {
    // Get the raw body
    const rawBody = await request.text();
    
    // Parse attendance data
    // Format is typically: userId \t timestamp \t status \t verify \t workcode \t reserved
    const lines = rawBody.split("\n").filter((line) => line.trim());
    const parsedRecords: any[] = [];
    
    for (const line of lines) {
      const parts = line.split("\t");
      
      if (table === "ATTLOG" || parts.length >= 2) {
        // Parse attendance log
        // Format: PIN\tTime\tStatus\tVerify\tWorkCode\tReserved1\tReserved2
        const record = {
          biometricId: parts[0]?.trim(),
          timestamp: parts[1]?.trim(),
          status: parts[2]?.trim() || "0",  // 0=Check-in, 1=Check-out
          verifyType: parts[3]?.trim() || "1", // 1=Fingerprint
          workCode: parts[4]?.trim() || "",
          reserved1: parts[5]?.trim() || "",
          reserved2: parts[6]?.trim() || "",
        };
        
        if (record.biometricId && record.timestamp) {
          parsedRecords.push(record);
        }
      }
    }
    
    // Get or create device configuration
    let deviceConfig = await prisma.biometricDevice.findUnique({
      where: { deviceSerialNo: serialNumber },
    });
    
    if (!deviceConfig) {
      // Auto-create device with default settings from school constants
      deviceConfig = await prisma.biometricDevice.create({
        data: {
          deviceSerialNo: serialNumber,
          deviceName: `Device ${serialNumber}`,
          deviceType: "AUTO", // Auto-detect from status field
          lateThresholdHour: ESSL_DEFAULT_LATE_THRESHOLD_HOUR,
          lateThresholdMinute: ESSL_DEFAULT_LATE_THRESHOLD_MINUTE,
        },
      });
    }
    
    // Use device-specific settings or fallback to environment/defaults
    const deviceLateHour = deviceConfig.lateThresholdHour || LATE_THRESHOLD_HOUR;
    const deviceLateMinute = deviceConfig.lateThresholdMinute || LATE_THRESHOLD_MINUTE;
    
    // Process and save attendance records to database
    const savedRecords: any[] = [];
    const errors: any[] = [];
    
    for (const record of parsedRecords) {
      try {
        // Find staff by biometric ID
        const staff = await prisma.staff.findFirst({
          where: {
            biometricId: record.biometricId,
          },
        });
        
        if (!staff) {
          errors.push({
            biometricId: record.biometricId,
            error: "Staff not found with this biometric ID",
          });
          continue;
        }
        
        // Parse timestamp (format: YYYY-MM-DD HH:MM:SS)
        const timestampParts = record.timestamp.split(" ");
        const datePart = timestampParts[0]; // YYYY-MM-DD
        const timePart = timestampParts[1] || "00:00:00"; // HH:MM:SS
        
        const [year, month, day] = datePart.split("-").map(Number);
        const [hour, minute, second] = timePart.split(":").map(Number);
        
        const scanDateTime = new Date(year, month - 1, day, hour, minute, second);
        const attendanceDate = new Date(year, month - 1, day);
        attendanceDate.setHours(0, 0, 0, 0);
        
        // Determine if check-in or check-out based on status field from ESSL device
        // ESSL devices typically use: "0" = Check-in, "1" = Check-out
        // Some devices might use other values, so we log everything
        const statusValue = record.status?.trim() || "0";
        const isCheckIn = statusValue === "0" || statusValue === "";
        const isCheckOut = statusValue === "1";
        
        // Log the scan
        console.log(`\n🔹 ESSL: ${staff.name} - ${isCheckIn ? "CHECK-IN" : "CHECK-OUT"} at ${record.timestamp}`);
        
        // Get today's attendance record
        let attendance = await prisma.staffAttendance.findUnique({
          where: {
            staffId_attendanceDate: {
              staffId: staff.id,
              attendanceDate: attendanceDate,
            },
          },
        });
        
        if (!attendance) {
          // Create new attendance record
          // Calculate late status using device-specific threshold
          const thresholdTime = new Date(scanDateTime);
          thresholdTime.setHours(deviceLateHour, deviceLateMinute, 0, 0);
          
          const isLate = isCheckIn && scanDateTime >= thresholdTime;
          const lateMinutes = isLate
            ? Math.floor((scanDateTime.getTime() - thresholdTime.getTime()) / 60000)
            : null;
          
          attendance = await prisma.staffAttendance.create({
            data: {
              staffId: staff.id,
              attendanceDate: attendanceDate,
              checkInTime: isCheckIn ? scanDateTime : null,
              checkOutTime: isCheckOut ? scanDateTime : null,
              status: isCheckIn ? (isLate ? "Late" : "Present") : "Present",
              isLate: isLate || false,
              lateMinutes: lateMinutes,
              deviceSerialNo: serialNumber,
              verifyType: record.verifyType === "1" ? "Fingerprint" : record.verifyType,
            },
          });
          
          console.log(`   ✅ Created: ${isCheckIn ? `Check-In (${attendance.status})` : "Check-Out"}`);
          
          // Log to audit logs
          if (isCheckIn) {
            await logAuditEvent({
              action: "CHECK_IN",
              resource: "Staff Attendance",
              details: `Staff check-in: ${staff.name} at ${scanDateTime.toLocaleString()}`,
              metadata: {
                staffId: staff.id,
                staffName: staff.name,
                checkInTime: scanDateTime.toISOString(),
                status: attendance.status,
                isLate: isLate,
                lateMinutes: lateMinutes,
                deviceSerialNo: serialNumber,
                verifyType: record.verifyType === "1" ? "Fingerprint" : record.verifyType,
                biometricId: record.biometricId,
              },
              request: request,
            });
          } else if (isCheckOut) {
            await logAuditEvent({
              action: "CHECK_OUT",
              resource: "Staff Attendance",
              details: `Staff check-out: ${staff.name} at ${scanDateTime.toLocaleString()}`,
              metadata: {
                staffId: staff.id,
                staffName: staff.name,
                checkOutTime: scanDateTime.toISOString(),
                deviceSerialNo: serialNumber,
                verifyType: record.verifyType === "1" ? "Fingerprint" : record.verifyType,
                biometricId: record.biometricId,
              },
              request: request,
            });
          }
        } else {
          // Update existing attendance record
          const updates: any = {
            deviceSerialNo: serialNumber,
            verifyType: record.verifyType === "1" ? "Fingerprint" : record.verifyType,
          };
          
          if (isCheckIn) {
            // Check-in: Keep the EARLIEST time (first arrival of the day)
            if (!attendance.checkInTime || scanDateTime < attendance.checkInTime) {
              updates.checkInTime = scanDateTime;
              
              // Recalculate late status
              const thresholdTime = new Date(scanDateTime);
              thresholdTime.setHours(deviceLateHour, deviceLateMinute, 0, 0);
              
              const isLate = scanDateTime >= thresholdTime;
              updates.isLate = isLate;
              updates.lateMinutes = isLate
                ? Math.floor((scanDateTime.getTime() - thresholdTime.getTime()) / 60000)
                : null;
              updates.status = isLate ? "Late" : "Present";
              
              console.log(`   ✅ Check-In updated (earliest: ${scanDateTime.toLocaleTimeString()})`);
              
              // Log to audit logs
              await logAuditEvent({
                action: "CHECK_IN",
                resource: "Staff Attendance",
                details: `Staff check-in: ${staff.name} at ${scanDateTime.toLocaleString()}${!attendance.checkInTime ? " (first check-in)" : " (updated to earliest)"}`,
                metadata: {
                  staffId: staff.id,
                  staffName: staff.name,
                  checkInTime: scanDateTime.toISOString(),
                  status: updates.status,
                  isLate: isLate,
                  lateMinutes: updates.lateMinutes,
                  deviceSerialNo: serialNumber,
                  verifyType: record.verifyType === "1" ? "Fingerprint" : record.verifyType,
                  biometricId: record.biometricId,
                  previousCheckInTime: attendance.checkInTime?.toISOString() || null,
                },
                request: request,
              });
            } else {
              console.log(`   ℹ️ Keeping earlier check-in: ${attendance.checkInTime.toLocaleTimeString()}`);
            }
          }
          
          if (isCheckOut) {
            // Check-out: Always update to the LATEST time (final departure)
            const previousCheckOutTime = attendance.checkOutTime;
            updates.checkOutTime = scanDateTime;
            
            // Calculate work hours if we have a check-in
            if (attendance.checkInTime) {
              const workMs = scanDateTime.getTime() - attendance.checkInTime.getTime();
              updates.workHours = Number((workMs / (1000 * 60 * 60)).toFixed(2));
            }
            
            // Update status if absent
            if (attendance.status === "Absent") {
              updates.status = "Present";
            }
            
            console.log(`   ✅ Check-Out updated (latest: ${scanDateTime.toLocaleTimeString()})${updates.workHours ? `, Work: ${updates.workHours}h` : ''}`);
            
            // Log to audit logs
            await logAuditEvent({
              action: "CHECK_OUT",
              resource: "Staff Attendance",
              details: `Staff check-out: ${staff.name} at ${scanDateTime.toLocaleString()}${updates.workHours ? ` (Work hours: ${updates.workHours}h)` : ""}`,
              metadata: {
                staffId: staff.id,
                staffName: staff.name,
                checkOutTime: scanDateTime.toISOString(),
                workHours: updates.workHours || null,
                deviceSerialNo: serialNumber,
                verifyType: record.verifyType === "1" ? "Fingerprint" : record.verifyType,
                biometricId: record.biometricId,
                previousCheckOutTime: previousCheckOutTime?.toISOString() || null,
                checkInTime: attendance.checkInTime?.toISOString() || null,
              },
              request: request,
            });
          }
          
          attendance = await prisma.staffAttendance.update({
            where: {
              id: attendance.id,
            },
            data: updates,
          });
        }
        
        savedRecords.push({
          biometricId: record.biometricId,
          staffName: staff.name,
          timestamp: record.timestamp,
          type: isCheckIn ? "Check-In" : "Check-Out",
          saved: true,
        });
        
      } catch (error) {
        console.error(`Error processing record for ${record.biometricId}:`, error);
        errors.push({
          biometricId: record.biometricId,
          error: error instanceof Error ? error.message : String(error),
        });
      }
    }
    
    // Log the results
    console.log(`ESSL Attendance: ${savedRecords.length} saved, ${errors.length} errors`);
    
    // Respond with OK to acknowledge receipt
    return new NextResponse(`OK: ${savedRecords.length}`, {
      status: 200,
      headers: { "Content-Type": "text/plain" },
    });
    
  } catch (error) {
    console.error("Error processing ESSL POST:", error);
    
    return new NextResponse("OK", {
      status: 200,
      headers: { "Content-Type": "text/plain" },
    });
  }
}

