-- CreateEnum
CREATE TYPE "device_type" AS ENUM ('AUTO', 'CHECK_IN', 'CHECK_OUT');

-- AlterTable
ALTER TABLE "Staff" ADD COLUMN     "biometric_id" VARCHAR(50);

-- CreateTable
CREATE TABLE "biometric_devices" (
    "id" TEXT NOT NULL,
    "device_serial_no" TEXT NOT NULL,
    "device_name" TEXT,
    "device_model" TEXT,
    "location" TEXT,
    "device_type" "device_type" NOT NULL DEFAULT 'AUTO',
    "late_threshold_hour" INTEGER NOT NULL DEFAULT 9,
    "late_threshold_minute" INTEGER NOT NULL DEFAULT 0,
    "duplicate_window_minutes" INTEGER NOT NULL DEFAULT 3,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "biometric_devices_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "staff_attendance" (
    "id" TEXT NOT NULL,
    "staff_id" TEXT NOT NULL,
    "attendance_date" DATE NOT NULL,
    "check_in_time" TIMESTAMP(3),
    "check_out_time" TIMESTAMP(3),
    "status" TEXT NOT NULL DEFAULT 'Present',
    "is_late" BOOLEAN NOT NULL DEFAULT false,
    "late_minutes" INTEGER,
    "work_hours" DECIMAL(5,2),
    "device_serial_no" TEXT,
    "verify_type" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "staff_attendance_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "biometric_devices_device_serial_no_key" ON "biometric_devices"("device_serial_no");

-- CreateIndex
CREATE INDEX "biometric_devices_serial_no_idx" ON "biometric_devices"("device_serial_no");

-- CreateIndex
CREATE INDEX "biometric_devices_is_active_idx" ON "biometric_devices"("is_active");

-- CreateIndex
CREATE INDEX "staff_attendance_staff_id_idx" ON "staff_attendance"("staff_id");

-- CreateIndex
CREATE INDEX "staff_attendance_date_idx" ON "staff_attendance"("attendance_date");

-- CreateIndex
CREATE INDEX "staff_attendance_status_idx" ON "staff_attendance"("status");

-- CreateIndex
CREATE UNIQUE INDEX "staff_attendance_unique_staff_date" ON "staff_attendance"("staff_id", "attendance_date");

-- CreateIndex
CREATE INDEX "staff_biometric_id_idx" ON "Staff"("biometric_id");

-- AddForeignKey
ALTER TABLE "staff_attendance" ADD CONSTRAINT "staff_attendance_staff_id_fkey" FOREIGN KEY ("staff_id") REFERENCES "Staff"("id") ON DELETE CASCADE ON UPDATE CASCADE;
