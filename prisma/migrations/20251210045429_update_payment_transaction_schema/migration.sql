/*
  Warnings:

  - Added the required column `academic_year_id` to the `payment_transactions` table without a default value. This is not possible if the table is not empty.
  - Added the required column `student_id` to the `payment_transactions` table without a default value. This is not possible if the table is not empty.

*/
-- AlterEnum
ALTER TYPE "payment_transaction_status" ADD VALUE 'Cancelled';

-- AlterTable
ALTER TABLE "payment_transactions" ADD COLUMN     "academic_year_id" TEXT NOT NULL,
ADD COLUMN     "balance_after" DECIMAL(10,2),
ADD COLUMN     "balance_before" DECIMAL(10,2),
ADD COLUMN     "cancel_reason" TEXT,
ADD COLUMN     "cancelled_at" TIMESTAMP(3),
ADD COLUMN     "cancelled_by_id" TEXT,
ADD COLUMN     "created_by_id" TEXT,
ADD COLUMN     "method_details" TEXT,
ADD COLUMN     "remarks" TEXT,
ADD COLUMN     "student_id" TEXT NOT NULL,
ALTER COLUMN "fee_id" DROP NOT NULL;

-- CreateIndex
CREATE INDEX "payment_transactions_student_id_idx" ON "payment_transactions"("student_id");

-- CreateIndex
CREATE INDEX "payment_transactions_academic_year_id_idx" ON "payment_transactions"("academic_year_id");

-- AddForeignKey
ALTER TABLE "payment_transactions" ADD CONSTRAINT "payment_transactions_student_id_fkey" FOREIGN KEY ("student_id") REFERENCES "students"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "payment_transactions" ADD CONSTRAINT "payment_transactions_academic_year_id_fkey" FOREIGN KEY ("academic_year_id") REFERENCES "academic_years"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "payment_transactions" ADD CONSTRAINT "payment_transactions_cancelled_by_id_fkey" FOREIGN KEY ("cancelled_by_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "payment_transactions" ADD CONSTRAINT "payment_transactions_created_by_id_fkey" FOREIGN KEY ("created_by_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
