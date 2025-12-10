/*
  Warnings:

  - You are about to drop the `payment_schedules` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `payment_terms` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `student_payment_plans` table. If the table is not empty, all the data it contains will be lost.

*/
-- DropForeignKey
ALTER TABLE "payment_schedules" DROP CONSTRAINT "payment_schedules_academic_year_id_fkey";

-- DropForeignKey
ALTER TABLE "payment_terms" DROP CONSTRAINT "payment_terms_payment_schedule_id_fkey";

-- DropForeignKey
ALTER TABLE "student_payment_plans" DROP CONSTRAINT "student_payment_plans_academic_year_id_fkey";

-- DropForeignKey
ALTER TABLE "student_payment_plans" DROP CONSTRAINT "student_payment_plans_payment_schedule_id_fkey";

-- DropForeignKey
ALTER TABLE "student_payment_plans" DROP CONSTRAINT "student_payment_plans_student_id_fkey";

-- DropTable
DROP TABLE "payment_schedules";

-- DropTable
DROP TABLE "payment_terms";

-- DropTable
DROP TABLE "student_payment_plans";
