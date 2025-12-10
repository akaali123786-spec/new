# ESSL Fingerprint Scanner - Complete Integration Guide 📚

**Everything you need to know about the ESSL fingerprint scanner integration in one place.**

---

## 📑 Table of Contents

1. [Overview](#overview)
2. [How Fingerprint Detection Works](#how-fingerprint-detection-works)
3. [Database Schema](#database-schema)
4. [API Routes & Code Explanation](#api-routes--code-explanation)
5. [Pages & Components](#pages--components)
6. [Configuration](#configuration)
7. [Setup Guide](#setup-guide)
8. [Features & How They Work](#features--how-they-work)
9. [Troubleshooting](#troubleshooting)
10. [File Structure](#file-structure)

---

## Overview

### What This Integration Does

Your ESSL fingerprint scanner automatically:

- ✅ Captures staff fingerprints
- ✅ Sends attendance data to your server
- ✅ Records check-in/check-out times
- ✅ Calculates late status
- ✅ Prevents duplicate scans
- ✅ Displays attendance on Staff page

### Key Features

- **Automatic Attendance Tracking** - No manual entry needed
- **Duplicate Prevention** - Ignores accidental double scans
- **Configurable Late Threshold** - Set your own late time
- **Check-In/Check-Out Support** - Works with status field or separate devices
- **Real-Time Logs** - See all scans as they happen
- **Device Configuration** - Per-device settings

---

## How Fingerprint Detection Works

### The Complete Flow

```
┌─────────────────────┐
│  Staff places       │
│  finger on scanner  │
└──────────┬──────────┘
           │
           ▼
┌─────────────────────┐
│  ESSL Device:        │
│  1. Scans fingerprint│
│  2. Matches to User  │
│  3. Records timestamp│
│  4. Determines status│
└──────────┬──────────┘
           │
           ▼
┌─────────────────────┐
│  Device sends HTTP   │
│  POST to server      │
│  /iclock/cdata.aspx  │
└──────────┬──────────┘
           │
           ▼
┌─────────────────────┐
│  Server:             │
│  1. Parses data      │
│  2. Finds staff      │
│  3. Checks duplicates│
│  4. Determines in/out│
│  5. Calculates late  │
│  6. Saves to DB      │
└──────────┬──────────┘
           │
           ▼
┌─────────────────────┐
│  Staff Page:         │
│  Shows attendance    │
│  with check-in time  │
└─────────────────────┘
```

### Step-by-Step Breakdown

#### **Step 1: Fingerprint Scan on Device**

When staff places finger on ESSL scanner:

1. **Hardware captures** fingerprint image
2. **Device matches** to stored fingerprint template
3. **Device finds User ID** (e.g., "1", "2", "3") - This is the biometric ID
4. **Device records timestamp** (e.g., "2025-12-08 14:12:52")
5. **Device determines status**:
   - Status "0" = Check-in
   - Status "1" = Check-out

**Important:** The actual fingerprint image is NEVER sent to your server. Only the User ID and timestamp are transmitted for security.

#### **Step 2: Device Sends Data**

ESSL device uses **ZKTeco/ESSL iClock PUSH protocol**:

**Request:**

```
POST /iclock/cdata.aspx?SN=NFZ8253301032&table=ATTLOG&Stamp=9999
```

**Body (tab-separated):**

```
1	2025-12-08 14:12:52	0	1	0
```

**Format:**

```
UserID \t Timestamp \t Status \t VerifyType \t WorkCode
1      \t 2025-12-08 14:12:52 \t 0 \t 1 \t 0
```

Where:

- `1` = Biometric User ID
- `2025-12-08 14:12:52` = Scan timestamp
- `0` = Status (0=Check-in, 1=Check-out)
- `1` = Verify type (1=Fingerprint)

#### **Step 3: Server Receives & Parses**

**File:** `app/iclock/cdata.aspx/route.ts`

```typescript
// 1. Get raw body text
const rawBody = await request.text();
// "1\t2025-12-08 14:12:52\t0\t1\t0"

// 2. Split by lines (device can send multiple records)
const lines = rawBody.split("\n").filter((line) => line.trim());

// 3. Parse each line (tab-separated)
for (const line of lines) {
  const parts = line.split("\t");

  const record = {
    biometricId: parts[0]?.trim(), // "1"
    timestamp: parts[1]?.trim(), // "2025-12-08 14:12:52"
    status: parts[2]?.trim() || "0", // "0" = Check-in
    verifyType: parts[3]?.trim() || "1", // "1" = Fingerprint
  };
}
```

#### **Step 4: Find Staff by Biometric ID**

```typescript
// Look up staff member
const staff = await prisma.staff.findFirst({
  where: {
    biometricId: record.biometricId, // e.g., "1"
  },
});
```

**Why this works:**

- Staff member "John Doe" has `biometricId: "1"` in database
- ESSL device sends User ID "1"
- System matches them together

#### **Step 5: Check for Duplicate Scans**

```typescript
// Check if same user scanned within time window (default 3 minutes)
const duplicateWindowStart = new Date(scanDateTime.getTime() - 3 * 60 * 1000);
const duplicateWindowEnd = new Date(scanDateTime.getTime() + 3 * 60 * 1000);

const recentAttendance = await prisma.staffAttendance.findFirst({
  where: {
    staffId: staff.id,
    attendanceDate: attendanceDate,
    OR: [
      { checkInTime: { gte: duplicateWindowStart, lte: duplicateWindowEnd } },
      { checkOutTime: { gte: duplicateWindowStart, lte: duplicateWindowEnd } },
    ],
  },
});

if (recentAttendance && timeDiff < 3 minutes) {
  // Skip this scan - it's a duplicate!
  skippedDuplicates.push({ ... });
  continue; // Don't process
}
```

**Why:** Prevents accidental double scans (e.g., scanning twice by mistake).

#### **Step 6: Determine Check-In vs Check-Out**

Three methods (in priority order):

**Method 1: Device Configuration** (For separate devices)

```typescript
if (deviceConfig.deviceType === "CHECK_IN") {
  isCheckIn = true; // This device only does check-in
  isCheckOut = false;
} else if (deviceConfig.deviceType === "CHECK_OUT") {
  isCheckIn = false;
  isCheckOut = true; // This device only does check-out
}
```

**Method 2: Status Field** (Auto-detect mode - current setup)

```typescript
else {
  // Use status field from device
  isCheckIn = record.status === "0" || record.status === "";
  isCheckOut = record.status === "1";
}
```

**Status meanings:**

- `"0"` or `""` = Check-in
- `"1"` = Check-out

#### **Step 7: Calculate Late Status**

```typescript
// Get late threshold from device config (default 9:00 AM)
const thresholdTime = new Date(scanDateTime);
thresholdTime.setHours(deviceLateHour, deviceLateMinute, 0, 0);

const isLate = isCheckIn && scanDateTime >= thresholdTime;
const lateMinutes = isLate
  ? Math.floor((scanDateTime.getTime() - thresholdTime.getTime()) / 60000)
  : null;
```

**Example:**

- Threshold: 9:00 AM
- Scan time: 9:15 AM
- Result: `isLate = true`, `lateMinutes = 15`

#### **Step 8: Save to Database**

```typescript
// Find or create attendance record for today
let attendance = await prisma.staffAttendance.findUnique({
  where: {
    staffId_attendanceDate: {
      staffId: staff.id,
      attendanceDate: today, // 2025-12-08 00:00:00
    },
  },
});

if (!attendance) {
  // Create new record
  attendance = await prisma.staffAttendance.create({
    data: {
      staffId: staff.id,
      attendanceDate: today,
      checkInTime: isCheckIn ? scanDateTime : null,
      checkOutTime: isCheckOut ? scanDateTime : null,
      status: isLate ? "Late" : "Present",
      isLate: isLate,
      lateMinutes: lateMinutes,
      deviceSerialNo: serialNumber,
      verifyType: "Fingerprint",
    },
  });
} else {
  // Update existing record
  if (
    isCheckIn &&
    (!attendance.checkInTime || scanDateTime < attendance.checkInTime)
  ) {
    updates.checkInTime = scanDateTime; // Update if earlier
  }

  if (
    isCheckOut &&
    attendance.checkInTime &&
    (!attendance.checkOutTime || scanDateTime > attendance.checkOutTime)
  ) {
    updates.checkOutTime = scanDateTime;

    // Calculate work hours
    const workMs = scanDateTime.getTime() - attendance.checkInTime.getTime();
    updates.workHours = Number((workMs / (1000 * 60 * 60)).toFixed(2));
  }

  attendance = await prisma.staffAttendance.update({
    where: { id: attendance.id },
    data: updates,
  });
}
```

---

## Database Schema

### Schema Changes

#### **1. Added to `Staff` Model**

**File:** `prisma/schema.prisma` (line ~257)

```prisma
model Staff {
  // ... existing fields ...
  biometricId String? @map("biometric_id") @db.VarChar(50) // ID used in ESSL device

  attendance StaffAttendance[]

  @@index([biometricId], map: "staff_biometric_id_idx")
}
```

**What it does:**

- Maps staff to their ESSL device User ID/PIN
- Example: Staff "John Doe" has `biometricId: "1"` → matches device User ID "1"

#### **2. New `BiometricDevice` Model**

**File:** `prisma/schema.prisma` (lines 1199-1217)

```prisma
model BiometricDevice {
  id                     String     @id @default(cuid())
  deviceSerialNo         String     @unique @map("device_serial_no")
  deviceName             String?    @map("device_name")
  deviceModel            String?    @map("device_model")
  location               String?
  deviceType             DeviceType @default(AUTO) @map("device_type")
  lateThresholdHour      Int        @default(9) @map("late_threshold_hour")
  lateThresholdMinute    Int        @default(0) @map("late_threshold_minute")
  isActive               Boolean    @default(true) @map("is_active")
  createdAt              DateTime   @default(now()) @map("created_at")
  updatedAt              DateTime   @default(now()) @updatedAt @map("updated_at")

  @@index([deviceSerialNo], map: "biometric_devices_serial_no_idx")
  @@index([isActive], map: "biometric_devices_is_active_idx")
  @@map("biometric_devices")
}

enum DeviceType {
  AUTO      // Auto-detect from status field
  CHECK_IN  // This device is only for check-in
  CHECK_OUT // This device is only for check-out

  @@map("device_type")
}
```

**What it stores:**

- Device serial number (unique identifier)
- Device name and location
- Device type (AUTO/CHECK_IN/CHECK_OUT)
- Late threshold settings (per device)
- Duplicate window settings (per device)
- Active status

**Auto-creation:**

- When first scan received, device is automatically created with defaults
- Can be configured later via Device Config dialog

#### **3. New `StaffAttendance` Model**

**File:** `prisma/schema.prisma` (lines 1227-1250)

```prisma
model StaffAttendance {
  id             String    @id @default(cuid())
  staffId        String    @map("staff_id")
  attendanceDate DateTime  @map("attendance_date") @db.Date
  checkInTime    DateTime? @map("check_in_time")
  checkOutTime   DateTime? @map("check_out_time")
  status         String    @default("Present") // Present, Absent, Late, Half-Day
  isLate         Boolean   @default(false) @map("is_late")
  lateMinutes    Int?      @map("late_minutes")
  workHours      Decimal?  @map("work_hours") @db.Decimal(5, 2)
  deviceSerialNo String?   @map("device_serial_no")
  verifyType     String?   @map("verify_type")
  createdAt      DateTime  @default(now()) @map("created_at")
  updatedAt      DateTime  @default(now()) @updatedAt @map("updated_at")

  staff Staff @relation(fields: [staffId], references: [id], onDelete: Cascade)

  @@unique([staffId, attendanceDate], map: "staff_attendance_unique_staff_date")
  @@index([staffId], map: "staff_attendance_staff_id_idx")
  @@index([attendanceDate], map: "staff_attendance_date_idx")
  @@index([status], map: "staff_attendance_status_idx")
  @@map("staff_attendance")
}
```

**What it stores:**

- One record per staff member per day
- Check-in time (first scan of day)
- Check-out time (last scan of day)
- Status (Present/Late/Absent/Half-Day)
- Late calculation (isLate, lateMinutes)
- Work hours (calculated from check-in to check-out)
- Device that recorded it
- Verification type (Fingerprint/Card/Face)

**Unique constraint:**

- `staffId + attendanceDate` = One record per staff per day
- Prevents duplicate daily records

### Migration

**Run this to apply schema changes:**

```bash
npx prisma migrate dev --name add_essl_biometric_attendance
npx prisma generate
```

---

## API Routes & Code Explanation

### **1. Main Webhook Handler**

**File:** `app/iclock/cdata.aspx/route.ts`

**Purpose:** Receives attendance data from ESSL devices

#### **GET Handler (Handshake)**

```typescript
export async function GET(request: NextRequest) {
  const params = Object.fromEntries(searchParams.entries());
  const serialNumber = params.SN || params.sn || "UNKNOWN";

  if (params.options === "all") {
    // Device is asking: "What should I send you?"

    // Respond with configuration
    return new NextResponse(
      `GET OPTION FROM: ${serialNumber}
ErrorDelay=60
Delay=30
TransTimes=00:00;14:05
TransInterval=1
TransFlag=TransData AttLog\tOpLog\tEnrollUser\tChgUser\tEnrollFP\tChgFP\tFACE\tUserPic
TimeZone=5
Realtime=1
Encrypt=0`
    );
  }
}
```

**What this does:**

- Device connects and asks for configuration
- Server responds: "Send me attendance logs (AttLog) in real-time"
- Device now knows to send data whenever someone scans

#### **POST Handler (Attendance Data)**

**Complete flow in code:**

```typescript
export async function POST(request: NextRequest) {
  // 1. Extract device info
  const serialNumber = params.SN || params.sn || "UNKNOWN";
  const table = params.table || "ATTLOG";

  // 2. Get raw body (tab-separated format)
  const rawBody = await request.text();
  // "1\t2025-12-08 14:12:52\t0\t1\t0"

  // 3. Parse attendance records
  const lines = rawBody.split("\n").filter((line) => line.trim());
  const parsedRecords = [];

  for (const line of lines) {
    const parts = line.split("\t");
    const record = {
      biometricId: parts[0]?.trim(), // "1"
      timestamp: parts[1]?.trim(), // "2025-12-08 14:12:52"
      status: parts[2]?.trim() || "0", // "0" = Check-in
      verifyType: parts[3]?.trim() || "1", // "1" = Fingerprint
    };
    parsedRecords.push(record);
  }

  // 4. Get or create device configuration
  let deviceConfig = await prisma.biometricDevice.findUnique({
    where: { deviceSerialNo: serialNumber },
  });

  if (!deviceConfig) {
    // Auto-create with defaults from school_constants.ts
    deviceConfig = await prisma.biometricDevice.create({
      data: {
        deviceSerialNo: serialNumber,
        deviceName: `Device ${serialNumber}`,
        deviceType: "AUTO",
        lateThresholdHour: ESSL_DEFAULT_LATE_THRESHOLD_HOUR,
        lateThresholdMinute: ESSL_DEFAULT_LATE_THRESHOLD_MINUTE,
      },
    });
  }

  // 5. Process each attendance record
  for (const record of parsedRecords) {
    // Find staff by biometric ID
    const staff = await prisma.staff.findFirst({
      where: { biometricId: record.biometricId },
    });

    // Check for duplicates
    // ... (see duplicate prevention code above)

    // Determine check-in/out
    // ... (see check-in/out detection code above)

    // Calculate late status
    // ... (see late calculation code above)

    // Save to database
    // ... (see save code above)
  }

  // 6. Respond to device
  return new NextResponse(`OK: ${savedRecords.length}`, {
    status: 200,
    headers: { "Content-Type": "text/plain" },
  });
}
```

**Key functions:**

1. **`addLog()`** - Logs all requests to in-memory array (for test page)
2. **Parse tab-separated data** - Converts device format to JavaScript objects
3. **Find staff** - Matches biometric ID to staff member
4. **Check duplicates** - Prevents double scans
5. **Determine in/out** - Uses device config or status field
6. **Calculate late** - Compares to threshold
7. **Save to DB** - Creates or updates attendance record

### **2. Device Configuration API**

**File:** `app/api/essl/devices/route.ts`

**GET - List all devices:**

```typescript
export async function GET() {
  const devices = await prisma.biometricDevice.findMany({
    orderBy: { createdAt: "desc" },
  });
  return NextResponse.json({ success: true, devices });
}
```

**PUT - Update device config:**

```typescript
export async function PUT(request: NextRequest) {
  const body = await request.json();
  const device = await prisma.biometricDevice.upsert({
    where: { deviceSerialNo: body.deviceSerialNo },
    update: {
      /* update fields */
    },
    create: {
      /* create with defaults */
    },
  });
  return NextResponse.json({ success: true, device });
}
```

### **3. Logs API**

**File:** `app/api/essl/logs/route.ts`

**GET - Retrieve logs:**

```typescript
export async function GET() {
  return NextResponse.json({
    success: true,
    count: logs.length,
    logs: logs.map((log) => ({
      ...log,
      timestamp: log.timestamp.toISOString(),
    })),
  });
}
```

**DELETE - Clear logs:**

```typescript
export async function DELETE() {
  logs.length = 0;
  return NextResponse.json({ success: true, message: "All logs cleared" });
}
```

### **4. Additional Endpoints**

**File:** `app/iclock/getrequest.aspx/route.ts`

- Device polls this to check for commands from server
- Currently returns empty "OK" (no commands sent)

**File:** `app/iclock/devicecmd.aspx/route.ts`

- Handles device command confirmations
- Currently returns "OK"

---

## Pages & Components

### **1. ESSL Test Page**

**File:** `app/(protected)/admin/essl-test/page.tsx`

**Purpose:** Test interface to view incoming data and configure devices

**Features:**

- **Real-time logs** - Shows all webhook requests
- **Auto-refresh** - Updates every 3 seconds
- **Stats cards** - Total requests, attendance scans, duplicates, etc.
- **Device configuration dialog** - Configure device settings
- **Skipped duplicates display** - Shows ignored scans
- **Copy functionality** - Copy webhook URL or log data
- **Clear logs** - Start fresh

**Key Components:**

```typescript
// State management
const [logs, setLogs] = useState<WebhookLog[]>([]);
const [devices, setDevices] = useState<DeviceConfig[]>([]);
const [isConfigOpen, setIsConfigOpen] = useState(false);

// Fetch logs every 3 seconds
useEffect(() => {
  if (autoRefresh) {
    const interval = setInterval(fetchLogs, 3000);
    return () => clearInterval(interval);
  }
}, [autoRefresh]);

// Device configuration
const saveDeviceConfig = async () => {
  const response = await fetch("/api/essl/devices", {
    method: "PUT",
    body: JSON.stringify(editingDevice),
  });
  // ... save logic
};
```

**UI Sections:**

1. **Header** - Title, Device Config button, Refresh controls
2. **Setup Instructions** - Quick guide with IP address info
3. **Stats Cards** - Total requests, scans, duplicates, etc.
4. **Device Status** - Shows configured devices
5. **Webhook Logs** - Live display of all incoming data
   - Attendance records (green highlight)
   - Skipped duplicates (amber highlight)
   - Handshakes (blue highlight)

### **2. Staff Management Page**

**File:** `app/(protected)/admin/staff/page.tsx`

**Updates:**

- **Attendance badge** - Shows today's status with check-in time
- **Biometric ID field** - In Add/Edit staff forms
- **Check-in time display** - Shows exact time staff checked in

**Attendance Display Component:**

```typescript
const AttendanceDot = ({ status, checkInTime }) => {
  return (
    <Badge variant="outline" className={badgeStyles[status]}>
      <CheckCircle className="h-3 w-3" />
      <span>{status}</span>
      {checkInTime && (
        <>
          <span>•</span>
          <Clock className="h-3 w-3" />
          <span className="font-mono">{checkInTime}</span>
        </>
      )}
    </Badge>
  );
};
```

**Example display:**

```
✅ Present • 🕐 08:45 AM
⚠️ Late • 🕐 09:15 AM
```

**Staff Query Update:**

**File:** `features/admin/staff/queries/get-all-staff.ts`

```typescript
export async function getAllStaff() {
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const staff = await db.staff.findMany({
    include: {
      attendance: {
        where: { attendanceDate: today },
        take: 1,
      },
    },
  });

  return staff.map((member) => {
    const todayAttendance = member.attendance[0];

    let attendanceStatus = "Absent";
    let checkInTime = null;

    if (todayAttendance?.checkInTime) {
      checkInTime = todayAttendance.checkInTime.toLocaleTimeString(...);
      attendanceStatus = todayAttendance.status === "Late" ? "Late" : "Present";
    }

    return {
      // ... other fields
      attendanceToday: attendanceStatus,
      checkInTime: checkInTime,
      bankAccount: member.biometricId || "", // Used as temp storage in form
    };
  });
}
```

### **3. Admin Sidebar**

**File:** `components/admin-sidebar.tsx`

**Added:**

```typescript
{
  title: "ESSL Test",
  url: "/admin/essl-test",
  icon: Fingerprint,
}
```

---

## Configuration

### **School Constants**

**File:** `lib/school_constants.ts`

All ESSL configuration is centralized here:

```typescript
// Late Threshold
export const ESSL_DEFAULT_LATE_THRESHOLD_HOUR = 9; // 9:00 AM
export const ESSL_DEFAULT_LATE_THRESHOLD_MINUTE = 0;

// Device Type
export const ESSL_DEFAULT_DEVICE_TYPE: "AUTO" | "CHECK_IN" | "CHECK_OUT" =
  "AUTO";

// Webhook Path
export const ESSL_WEBHOOK_PATH = "/iclock/cdata.aspx";

// API Paths
export const ESSL_API_PATHS = {
  WEBHOOK: "/iclock/cdata.aspx",
  GET_REQUEST: "/iclock/getrequest.aspx",
  DEVICE_CMD: "/iclock/devicecmd.aspx",
  LOGS: "/api/essl/logs",
  DEVICES: "/api/essl/devices",
} as const;

// Complete Config
export const ESSL_CONFIG = {
  DEFAULT_LATE_THRESHOLD_HOUR: 9,
  DEFAULT_LATE_THRESHOLD_MINUTE: 0,
  DEFAULT_DUPLICATE_WINDOW_MINUTES: 3,
  DEFAULT_DEVICE_TYPE: "AUTO",
  WEBHOOK_PATH: "/iclock/cdata.aspx",
} as const;
```

**To change defaults:**
Edit `lib/school_constants.ts` - changes apply throughout the system!

### **Configuration Priority**

1. **Device-specific config** (database) - Highest priority
2. **Environment variables** (if set)
3. **School constants** (`school_constants.ts`) - Default fallback

**Example:**

```
Device Config: 8:30 AM (used)
  ↓ (if not set)
Environment: 9:00 AM
  ↓ (if not set)
Constants: 9:00 AM (default)
```

### **Environment Variables (Optional)**

Add to `.env`:

```env
ESSL_LATE_THRESHOLD_HOUR=9
ESSL_LATE_THRESHOLD_MINUTE=0
ESSL_DUPLICATE_WINDOW=3
```

---

## Setup Guide

### **Step 1: Run Database Migration**

```bash
cd /Users/avvalhalani/Documents/Personal\ School/school_management
npx prisma migrate dev --name add_essl_biometric_attendance
npx prisma generate
```

This creates:

- `biometric_devices` table
- `staff_attendance` table
- Adds `biometricId` field to `staff` table

### **Step 2: Configure ESSL Device Network**

**Find your computer's IP:**

```bash
# Mac/Linux
ifconfig | grep "inet "

# Windows
ipconfig
```

Look for `192.168.0.4` (your local network IP)

**On ESSL Device:**

1. Menu → Comm → Ethernet
2. Set:
   - **DHCP:** OFF
   - **IP Address:** `192.168.0.201` (must be same network as your Mac)
   - **Subnet Mask:** `255.255.255.0`
   - **Gateway:** `192.168.0.1`
   - **TCP COM Port:** `4370` (default, leave as is)

### **Step 3: Configure ESSL Device Cloud Server**

**On ESSL Device:**

1. Menu → Comm → Cloud Server
2. Set:
   - **Server Mode:** ADMS
   - **Domain Name:** OFF
   - **Server Address:** `192.168.0.4` (your Mac's IP)
   - **Server Port:** `3000`
   - **Enable Proxy:** OFF
3. Save settings

### **Step 4: Start Your Server**

```bash
npm run dev
```

Server should start on `http://localhost:3000`

### **Step 5: Test Connection**

1. Open: `http://localhost:3000/admin/essl-test`
2. Scan a fingerprint on device
3. Watch for data to appear!

### **Step 6: Map Staff to Biometric IDs**

1. Go to **Admin → Staff**
2. Click **Edit** on a staff member
3. Find **Biometric ID** field
4. Enter the ID/PIN from ESSL device (e.g., `1`, `2`, `3`)
5. Save

**To find biometric IDs:**

- On ESSL device: Menu → User Management → User List
- The ID/PIN shown is the biometric ID

### **Step 7: Configure Device Settings**

1. Go to **ESSL Test** page
2. Click **"Device Config"** button
3. Configure:
   - Device Name: "Main Gate Scanner"
   - Location: "Main Entrance"
   - Device Type: AUTO (or CHECK_IN/CHECK_OUT for future)
   - Late Threshold: 9:00 AM (or your preferred time)
   - Duplicate Window: 3 minutes
4. Save

---

## Features & How They Work

### **1. Duplicate Scan Prevention**

**Problem:** Staff sometimes scan twice by mistake.

**Solution:**

- Checks if same user scanned within time window (default 3 minutes)
- If duplicate detected, scan is skipped
- Logged in "Skipped Duplicates" section

**Code:**

```typescript
const duplicateWindowStart = new Date(scanDateTime.getTime() - 3 * 60 * 1000);
const duplicateWindowEnd = new Date(scanDateTime.getTime() + 3 * 60 * 1000);

const recentAttendance = await prisma.staffAttendance.findFirst({
  where: {
    staffId: staff.id,
    attendanceDate: attendanceDate,
    OR: [
      { checkInTime: { gte: duplicateWindowStart, lte: duplicateWindowEnd } },
      { checkOutTime: { gte: duplicateWindowStart, lte: duplicateWindowEnd } },
    ],
  },
});

if (recentAttendance && timeDiff < 3 minutes) {
  // Skip - it's a duplicate
  continue;
}
```

**Configuration:**

- Default: 3 minutes
- Can be changed per device in Device Config
- Can be changed in `school_constants.ts`

### **2. Configurable Late Threshold**

**Problem:** Late threshold was hardcoded.

**Solution:**

- Now configurable per device
- Can set hour and minute separately
- Default: 9:00 AM (from `school_constants.ts`)

**Code:**

```typescript
// Get threshold from device config or defaults
const thresholdTime = new Date(scanDateTime);
thresholdTime.setHours(deviceLateHour, deviceLateMinute, 0, 0);

const isLate = isCheckIn && scanDateTime >= thresholdTime;
const lateMinutes = isLate
  ? Math.floor((scanDateTime.getTime() - thresholdTime.getTime()) / 60000)
  : null;
```

**Configuration:**

- Edit `lib/school_constants.ts` for school-wide default
- Or configure per device in Device Config dialog

### **3. Check-In/Check-Out Detection**

**Current Setup (AUTO mode):**

- Uses status field from device
- Status "0" = Check-in
- Status "1" = Check-out

**Future Setup (Two Devices):**

- Device 1: Configure as "CHECK_IN" → All scans = Check-in
- Device 2: Configure as "CHECK_OUT" → All scans = Check-out
- Both send to same API endpoint
- System automatically assigns based on device config

**Code:**

```typescript
if (deviceConfig.deviceType === "CHECK_IN") {
  isCheckIn = true;
  isCheckOut = false;
} else if (deviceConfig.deviceType === "CHECK_OUT") {
  isCheckIn = false;
  isCheckOut = true;
} else {
  // AUTO mode: Use status field
  isCheckIn = record.status === "0" || record.status === "";
  isCheckOut = record.status === "1";
}
```

### **4. Work Hours Calculation**

**How it works:**

- When check-out is recorded, calculates time difference
- Formula: `checkOutTime - checkInTime`
- Stored as decimal hours (e.g., 8.5 = 8 hours 30 minutes)

**Code:**

```typescript
if (isCheckOut && attendance.checkInTime) {
  const workMs = scanDateTime.getTime() - attendance.checkInTime.getTime();
  updates.workHours = Number((workMs / (1000 * 60 * 60)).toFixed(2));
}
```

---

## Troubleshooting

### **Device Not Sending Data**

**Check Network:**

- ✅ Both devices on same network? (192.168.0.x)
- ✅ Ping device: `ping 192.168.0.201`
- ✅ Firewall allowing port 3000?

**Check Device Settings:**

- ✅ Server Address: Your Mac's IP (192.168.0.4)
- ✅ Server Port: 3000
- ✅ Server Mode: ADMS
- ✅ Domain Name: OFF

**Check Server:**

- ✅ Server running? (`npm run dev`)
- ✅ Terminal shows "Ready on http://localhost:3000"?
- ✅ Can access `http://localhost:3000` in browser?

### **Student/Staff Not Found**

**Error:** "Staff not found with this biometric ID"

**Solution:**

1. Go to **Admin → Staff**
2. Edit the staff member
3. Add their **Biometric ID** (from ESSL device)
4. Save

**To find biometric IDs:**

- On ESSL device: Menu → User Management → User List

### **Duplicate Scans Not Being Prevented**

**Check:**

- ✅ Device Config → Duplicate Window set correctly?
- ✅ Check logs for "Skipped Duplicates" section
- ✅ Time window might be too short (increase in Device Config)

### **Late Status Not Working**

**Check:**

- ✅ Device Config → Late Threshold set correctly?
- ✅ Check scan time vs threshold time
- ✅ Only applies to check-in scans (not check-out)

### **Check-In/Out Detection Wrong**

**For AUTO mode:**

- ✅ Check device status field (should be 0 for check-in, 1 for check-out)
- ✅ View logs to see what status device is sending

**For CHECK_IN/CHECK_OUT mode:**

- ✅ Device Type configured correctly in Device Config?
- ✅ Device serial number matches?

---

## File Structure

### **Complete File List**

```
app/
  ├── iclock/
  │   ├── cdata.aspx/
  │   │   └── route.ts          # Main webhook handler
  │   ├── getrequest.aspx/
  │   │   └── route.ts          # Device polling endpoint
  │   └── devicecmd.aspx/
  │       └── route.ts          # Device command endpoint
  │
  ├── api/
  │   └── essl/
  │       ├── logs/
  │       │   └── route.ts      # Get/clear logs API
  │       └── devices/
  │           └── route.ts      # Device config API
  │
  └── (protected)/
      └── admin/
          └── essl-test/
              └── page.tsx      # Test interface

prisma/
  └── schema.prisma             # Database schema (updated)

lib/
  └── school_constants.ts       # ESSL configuration constants

features/
  └── admin/
      └── staff/
          ├── queries/
          │   └── get-all-staff.ts  # Updated to include attendance
          └── mutations/
              ├── create-staff.ts   # Updated to handle biometricId
              └── update-staff.ts   # Updated to handle biometricId

components/
  └── admin-sidebar.tsx         # Added ESSL Test menu item
```

### **Key Files Explained**

1. **`app/iclock/cdata.aspx/route.ts`**

   - Main webhook that receives attendance data
   - Parses tab-separated format
   - Handles duplicates, late calculation, check-in/out
   - Saves to database

2. **`app/api/essl/devices/route.ts`**

   - Manages device configuration
   - GET: List devices
   - PUT: Update device settings

3. **`app/api/essl/logs/route.ts`**

   - Retrieves webhook logs
   - Clears logs

4. **`app/(protected)/admin/essl-test/page.tsx`**

   - Test interface
   - Device configuration dialog
   - Real-time log display

5. **`features/admin/staff/queries/get-all-staff.ts`**

   - Fetches staff with today's attendance
   - Includes check-in time

6. **`app/(protected)/admin/staff/page.tsx`**

   - Displays staff list
   - Shows attendance badges with check-in time

7. **`lib/school_constants.ts`**

   - All ESSL configuration constants
   - Single source of truth

8. **`prisma/schema.prisma`**
   - Database schema
   - `BiometricDevice` model
   - `StaffAttendance` model
   - `biometricId` field on Staff

---

## Quick Reference

### **Webhook URL**

**Local:**

```
http://192.168.0.4:3000/iclock/cdata.aspx
```

**Production:**

```
https://your-domain.com/iclock/cdata.aspx
```

### **Test Page**

```
http://localhost:3000/admin/essl-test
```

### **Configuration Location**

```
lib/school_constants.ts
```

### **Database Migration**

```bash
npx prisma migrate dev --name add_essl_biometric_attendance
npx prisma generate
```

### **Common Settings**

**ESSL Device:**

- Server Mode: ADMS
- Domain Name: OFF
- Server Address: Your IP
- Server Port: 3000

**Network:**

- DHCP: OFF
- IP: 192.168.0.201 (same network as server)
- Subnet: 255.255.255.0
- Gateway: 192.168.0.1

---

## Summary

### **What Happens When Staff Scans:**

1. ✅ Device captures fingerprint
2. ✅ Device matches to User ID
3. ✅ Device sends data to `/iclock/cdata.aspx`
4. ✅ Server parses tab-separated data
5. ✅ Server finds staff by biometric ID
6. ✅ Server checks for duplicates (within 3 min)
7. ✅ Server determines check-in/out (from status or device config)
8. ✅ Server calculates late status (if after threshold)
9. ✅ Server saves to `staff_attendance` table
10. ✅ Staff page shows attendance with check-in time

### **Key Features:**

- ✅ **Duplicate Prevention** - Ignores scans within time window
- ✅ **Configurable Late Threshold** - Set per device or school-wide
- ✅ **Check-In/Out Detection** - AUTO mode or dedicated devices
- ✅ **Work Hours Calculation** - Automatic from check-in to check-out
- ✅ **Real-Time Logs** - See all scans as they happen
- ✅ **Device Configuration** - Per-device settings
- ✅ **Beautiful UI** - Green badges, check-in times, celebration icons

### **Configuration Priority:**

1. Device Config (database) - Highest
2. Environment Variables
3. School Constants - Default

---

## 🎉 You're All Set!

Everything is documented in this single guide. Refer to specific sections as needed!

**Quick Links:**

- [Setup Guide](#setup-guide) - Get started
- [How It Works](#how-fingerprint-detection-works) - Understand the flow
- [Schema](#database-schema) - Database structure
- [Configuration](#configuration) - Change settings
- [Reports](#staff-attendance-reports) - Generate reports
- [Troubleshooting](#troubleshooting) - Fix issues

---

## Staff Attendance Reports

The system includes comprehensive staff attendance reporting accessible at `/admin/reports` under the **Staff** tab.

### Available Reports

#### 1. Daily Attendance Report

View attendance for all staff on a specific day:

- Total staff count
- Present/Absent/Late breakdown
- Check-in and check-out times
- Work hours for each staff
- Export to CSV

#### 2. Monthly Attendance Summary

Monthly overview with statistics:

- Working days calculation (excludes weekends)
- Per-staff present/absent/late days
- Total and average work hours
- Attendance rate percentage
- Punctuality rate percentage
- Overall statistics (average rates across all staff)

#### 3. Individual Staff Report

Detailed report for a specific staff member:

- Select date range (this month, last month, custom)
- Daily attendance records
- Check-in/check-out times
- Late arrivals with minutes
- Work hours per day
- Summary statistics (attendance %, punctuality %)

#### 4. Late Arrivals Report

Track all late arrivals:

- Filter by date range
- Total late arrivals count
- Staff affected
- Total and average late minutes
- Most frequently late staff (top 10)
- Detailed records with timestamps

#### 5. Work Hours Summary

Analyze work hours across all staff:

- Total work hours per staff
- Average hours per day
- Shortest and longest work days
- Staff above/below average comparison
- Export functionality

#### 6. Punctuality Analysis

On-time vs late arrival analysis:

- Punctuality rate for each staff
- Staff always on time (100%)
- Staff frequently late (>20% of days)
- Total late minutes
- Color-coded badges for quick identification

### Report Files

```
features/admin/reports/queries/get-staff-attendance-report.ts
├── getDailyAttendanceReport()      - Daily attendance
├── getMonthlyAttendanceReport()    - Monthly summary
├── getIndividualStaffReport()      - Individual staff
├── getLateArrivalsReport()         - Late arrivals
├── getWorkHoursSummaryReport()     - Work hours
├── getPunctualityReport()          - Punctuality
└── getStaffListForReport()         - Staff dropdown

app/(protected)/admin/reports/_components/staff-attendance-report.tsx
└── StaffAttendanceReport           - UI component with tabs
```

### Usage

1. Navigate to **Admin → Reports**
2. Click on the **Staff** tab
3. Select **Staff Attendance** report
4. Use the tabs to switch between report types
5. Use date pickers to filter data
6. Click **Export** to download CSV

Happy scanning! 🚀👆
