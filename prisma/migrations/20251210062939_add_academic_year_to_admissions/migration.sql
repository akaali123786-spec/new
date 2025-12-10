/*
  Warnings:

  - Added the required column `academic_year_id` to the `admission_leads` table without a default value. This is not possible if the table is not empty.

*/
-- AlterTable
ALTER TABLE "admission_leads" ADD COLUMN     "academic_year_id" TEXT NOT NULL;

-- CreateIndex
CREATE INDEX "admission_leads_academic_year_id_idx" ON "admission_leads"("academic_year_id");

-- AddForeignKey
ALTER TABLE "admission_leads" ADD CONSTRAINT "admission_leads_academic_year_id_fkey" FOREIGN KEY ("academic_year_id") REFERENCES "academic_years"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
