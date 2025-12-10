-- CreateEnum
CREATE TYPE "route_direction" AS ENUM ('TO_SCHOOL', 'FROM_SCHOOL', 'BOTH');

-- AlterTable
ALTER TABLE "fees" ADD COLUMN     "discount_amount" DECIMAL(10,2) NOT NULL DEFAULT 0,
ADD COLUMN     "original_amount" DECIMAL(10,2),
ADD COLUMN     "term_number" INTEGER;

-- AlterTable
ALTER TABLE "transport_route_stops" ADD COLUMN     "address" TEXT,
ADD COLUMN     "is_school_stop" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "latitude" DECIMAL(10,8),
ADD COLUMN     "longitude" DECIMAL(11,8),
ADD COLUMN     "place_id" VARCHAR(255),
ADD COLUMN     "place_name" TEXT;

-- AlterTable
ALTER TABLE "transport_routes" ADD COLUMN     "route_direction" "route_direction" NOT NULL DEFAULT 'BOTH';

-- CreateTable
CREATE TABLE "student_discounts" (
    "id" TEXT NOT NULL,
    "student_id" TEXT NOT NULL,
    "academic_year_id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "amount" DECIMAL(10,2) NOT NULL,
    "reason" TEXT,
    "applied_by" TEXT,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "student_discounts_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "payment_schedules" (
    "id" TEXT NOT NULL,
    "academic_year_id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "number_of_terms" INTEGER NOT NULL,
    "annual_discount_pct" DECIMAL(5,2),
    "is_default" BOOLEAN NOT NULL DEFAULT false,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "payment_schedules_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "payment_terms" (
    "id" TEXT NOT NULL,
    "payment_schedule_id" TEXT NOT NULL,
    "term_number" INTEGER NOT NULL,
    "name" TEXT NOT NULL,
    "percentage_share" DECIMAL(5,2) NOT NULL,
    "due_date" DATE NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "payment_terms_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "student_payment_plans" (
    "id" TEXT NOT NULL,
    "student_id" TEXT NOT NULL,
    "academic_year_id" TEXT NOT NULL,
    "payment_schedule_id" TEXT NOT NULL,
    "is_annual_payment" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "student_payment_plans_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "student_discounts_student_id_idx" ON "student_discounts"("student_id");

-- CreateIndex
CREATE INDEX "student_discounts_academic_year_id_idx" ON "student_discounts"("academic_year_id");

-- CreateIndex
CREATE INDEX "student_discounts_is_active_idx" ON "student_discounts"("is_active");

-- CreateIndex
CREATE INDEX "payment_schedules_academic_year_id_idx" ON "payment_schedules"("academic_year_id");

-- CreateIndex
CREATE INDEX "payment_schedules_is_default_idx" ON "payment_schedules"("is_default");

-- CreateIndex
CREATE INDEX "payment_schedules_is_active_idx" ON "payment_schedules"("is_active");

-- CreateIndex
CREATE INDEX "payment_terms_payment_schedule_id_idx" ON "payment_terms"("payment_schedule_id");

-- CreateIndex
CREATE UNIQUE INDEX "payment_terms_unique_schedule_term" ON "payment_terms"("payment_schedule_id", "term_number");

-- CreateIndex
CREATE INDEX "student_payment_plans_student_id_idx" ON "student_payment_plans"("student_id");

-- CreateIndex
CREATE INDEX "student_payment_plans_academic_year_id_idx" ON "student_payment_plans"("academic_year_id");

-- CreateIndex
CREATE INDEX "student_payment_plans_payment_schedule_id_idx" ON "student_payment_plans"("payment_schedule_id");

-- CreateIndex
CREATE UNIQUE INDEX "student_payment_plans_unique_student_year" ON "student_payment_plans"("student_id", "academic_year_id");

-- CreateIndex
CREATE INDEX "fees_term_number_idx" ON "fees"("term_number");

-- CreateIndex
CREATE INDEX "transport_route_stops_is_school_stop_idx" ON "transport_route_stops"("is_school_stop");

-- AddForeignKey
ALTER TABLE "student_discounts" ADD CONSTRAINT "student_discounts_student_id_fkey" FOREIGN KEY ("student_id") REFERENCES "students"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "student_discounts" ADD CONSTRAINT "student_discounts_academic_year_id_fkey" FOREIGN KEY ("academic_year_id") REFERENCES "academic_years"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "payment_schedules" ADD CONSTRAINT "payment_schedules_academic_year_id_fkey" FOREIGN KEY ("academic_year_id") REFERENCES "academic_years"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "payment_terms" ADD CONSTRAINT "payment_terms_payment_schedule_id_fkey" FOREIGN KEY ("payment_schedule_id") REFERENCES "payment_schedules"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "student_payment_plans" ADD CONSTRAINT "student_payment_plans_student_id_fkey" FOREIGN KEY ("student_id") REFERENCES "students"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "student_payment_plans" ADD CONSTRAINT "student_payment_plans_academic_year_id_fkey" FOREIGN KEY ("academic_year_id") REFERENCES "academic_years"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "student_payment_plans" ADD CONSTRAINT "student_payment_plans_payment_schedule_id_fkey" FOREIGN KEY ("payment_schedule_id") REFERENCES "payment_schedules"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
