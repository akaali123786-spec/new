/*
  Warnings:

  - You are about to drop the column `duplicate_window_minutes` on the `biometric_devices` table. All the data in the column will be lost.
  - A unique constraint covering the columns `[biometric_id]` on the table `Staff` will be added. If there are existing duplicate values, this will fail.

*/
-- AlterTable
ALTER TABLE "biometric_devices" DROP COLUMN "duplicate_window_minutes";

-- CreateIndex
CREATE UNIQUE INDEX "Staff_biometric_id_key" ON "Staff"("biometric_id");
