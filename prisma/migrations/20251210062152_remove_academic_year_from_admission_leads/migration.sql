/*
  Warnings:

  - You are about to drop the column `academic_year_id` on the `admission_leads` table. All the data in the column will be lost.

*/
-- DropForeignKey
ALTER TABLE "admission_leads" DROP CONSTRAINT "admission_leads_academic_year_id_fkey";

-- DropIndex
DROP INDEX "admission_leads_academic_year_id_idx";

-- AlterTable
ALTER TABLE "admission_leads" DROP COLUMN "academic_year_id";
