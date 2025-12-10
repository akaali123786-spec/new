import { NextRequest, NextResponse } from "next/server";
import { DeviceType } from "@prisma/client";
import { db as prisma } from "@/lib/db";
import {
  ESSL_DEFAULT_LATE_THRESHOLD_HOUR,
  ESSL_DEFAULT_LATE_THRESHOLD_MINUTE,
  ESSL_DEFAULT_DEVICE_TYPE,
} from "@/lib/school_constants";

/**
 * Get all biometric devices
 */
export async function GET() {
  try {
    const devices = await prisma.biometricDevice.findMany({
      orderBy: {
        createdAt: "desc",
      },
    });

    return NextResponse.json({
      success: true,
      devices,
    });
  } catch (error) {
    console.error("Error fetching devices:", error);
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : String(error),
      },
      { status: 500 }
    );
  }
}

/**
 * Update device configuration
 */
export async function PUT(request: NextRequest) {
  try {
    const body = await request.json();
    const {
      deviceSerialNo,
      deviceName,
      deviceModel,
      location,
      deviceType,
      lateThresholdHour,
      lateThresholdMinute,
      isActive,
    } = body;

    if (!deviceSerialNo) {
      return NextResponse.json(
        { success: false, error: "Device serial number is required" },
        { status: 400 }
      );
    }

    const device = await prisma.biometricDevice.upsert({
      where: { deviceSerialNo },
      update: {
        deviceName: deviceName || undefined,
        deviceModel: deviceModel || undefined,
        location: location || undefined,
        deviceType: (deviceType as DeviceType) || ESSL_DEFAULT_DEVICE_TYPE,
        lateThresholdHour: lateThresholdHour !== undefined ? lateThresholdHour : ESSL_DEFAULT_LATE_THRESHOLD_HOUR,
        lateThresholdMinute: lateThresholdMinute !== undefined ? lateThresholdMinute : ESSL_DEFAULT_LATE_THRESHOLD_MINUTE,
        isActive: isActive !== undefined ? isActive : true,
      },
      create: {
        deviceSerialNo,
        deviceName: deviceName || `Device ${deviceSerialNo}`,
        deviceModel: deviceModel || undefined,
        location: location || undefined,
        deviceType: (deviceType as DeviceType) || ESSL_DEFAULT_DEVICE_TYPE,
        lateThresholdHour: lateThresholdHour || ESSL_DEFAULT_LATE_THRESHOLD_HOUR,
        lateThresholdMinute: lateThresholdMinute || ESSL_DEFAULT_LATE_THRESHOLD_MINUTE,
        isActive: isActive !== undefined ? isActive : true,
      },
    });

    return NextResponse.json({
      success: true,
      device,
    });
  } catch (error) {
    console.error("Error updating device:", error);
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : String(error),
      },
      { status: 500 }
    );
  }
}

