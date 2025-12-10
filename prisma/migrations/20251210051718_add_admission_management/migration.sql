-- CreateEnum
CREATE TYPE "admission_lead_status" AS ENUM ('PROSPECT', 'CONFIRMED', 'PENDING', 'REJECTED', 'ENROLLED');

-- CreateTable
CREATE TABLE "admission_leads" (
    "id" TEXT NOT NULL,
    "academic_year_id" TEXT NOT NULL,
    "student_name" TEXT NOT NULL,
    "date_of_birth" DATE,
    "gender" TEXT,
    "previous_school" TEXT,
    "class_applied_for" TEXT NOT NULL,
    "father_name" TEXT,
    "mother_name" TEXT,
    "mobile_number" VARCHAR(20) NOT NULL,
    "alternate_mobile" VARCHAR(20),
    "email" VARCHAR(255),
    "address" TEXT,
    "enquiry_date" DATE NOT NULL,
    "source" TEXT,
    "status" "admission_lead_status" NOT NULL DEFAULT 'PROSPECT',
    "current_step_id" TEXT,
    "coordinator_id" TEXT,
    "converted_at" TIMESTAMP(3),
    "student_id" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "admission_leads_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "admission_follow_ups" (
    "id" TEXT NOT NULL,
    "lead_id" TEXT NOT NULL,
    "follow_up_date" DATE NOT NULL,
    "notes" TEXT NOT NULL,
    "coordinator_id" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "admission_follow_ups_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "admission_test_marks" (
    "id" TEXT NOT NULL,
    "lead_id" TEXT NOT NULL,
    "test_date" DATE NOT NULL,
    "subject_name" TEXT NOT NULL,
    "max_marks" DECIMAL(5,2) NOT NULL,
    "obtained_marks" DECIMAL(5,2),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "admission_test_marks_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "admission_process_steps" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "color" TEXT NOT NULL DEFAULT '#6b7280',
    "order" INTEGER NOT NULL DEFAULT 0,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "admission_process_steps_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "admission_coordinators" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "email" VARCHAR(255),
    "phone" VARCHAR(20),
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "admission_coordinators_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "lead_sources" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "lead_sources_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "admission_classes" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "order" INTEGER NOT NULL DEFAULT 0,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "admission_classes_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "admission_leads_student_id_key" ON "admission_leads"("student_id");

-- CreateIndex
CREATE INDEX "admission_leads_academic_year_id_idx" ON "admission_leads"("academic_year_id");

-- CreateIndex
CREATE INDEX "admission_leads_coordinator_id_idx" ON "admission_leads"("coordinator_id");

-- CreateIndex
CREATE INDEX "admission_leads_status_idx" ON "admission_leads"("status");

-- CreateIndex
CREATE INDEX "admission_leads_class_applied_for_idx" ON "admission_leads"("class_applied_for");

-- CreateIndex
CREATE INDEX "admission_leads_enquiry_date_idx" ON "admission_leads"("enquiry_date");

-- CreateIndex
CREATE INDEX "admission_leads_current_step_id_idx" ON "admission_leads"("current_step_id");

-- CreateIndex
CREATE INDEX "admission_follow_ups_lead_id_idx" ON "admission_follow_ups"("lead_id");

-- CreateIndex
CREATE INDEX "admission_follow_ups_follow_up_date_idx" ON "admission_follow_ups"("follow_up_date");

-- CreateIndex
CREATE INDEX "admission_test_marks_lead_id_idx" ON "admission_test_marks"("lead_id");

-- CreateIndex
CREATE UNIQUE INDEX "admission_test_marks_unique_lead_subject" ON "admission_test_marks"("lead_id", "subject_name");

-- CreateIndex
CREATE INDEX "admission_process_steps_order_idx" ON "admission_process_steps"("order");

-- CreateIndex
CREATE INDEX "admission_process_steps_is_active_idx" ON "admission_process_steps"("is_active");

-- CreateIndex
CREATE INDEX "admission_coordinators_is_active_idx" ON "admission_coordinators"("is_active");

-- CreateIndex
CREATE UNIQUE INDEX "lead_sources_name_key" ON "lead_sources"("name");

-- CreateIndex
CREATE INDEX "lead_sources_is_active_idx" ON "lead_sources"("is_active");

-- CreateIndex
CREATE UNIQUE INDEX "admission_classes_name_key" ON "admission_classes"("name");

-- CreateIndex
CREATE INDEX "admission_classes_order_idx" ON "admission_classes"("order");

-- CreateIndex
CREATE INDEX "admission_classes_is_active_idx" ON "admission_classes"("is_active");

-- AddForeignKey
ALTER TABLE "admission_leads" ADD CONSTRAINT "admission_leads_academic_year_id_fkey" FOREIGN KEY ("academic_year_id") REFERENCES "academic_years"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "admission_leads" ADD CONSTRAINT "admission_leads_coordinator_id_fkey" FOREIGN KEY ("coordinator_id") REFERENCES "admission_coordinators"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "admission_leads" ADD CONSTRAINT "admission_leads_current_step_id_fkey" FOREIGN KEY ("current_step_id") REFERENCES "admission_process_steps"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "admission_leads" ADD CONSTRAINT "admission_leads_student_id_fkey" FOREIGN KEY ("student_id") REFERENCES "students"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "admission_follow_ups" ADD CONSTRAINT "admission_follow_ups_lead_id_fkey" FOREIGN KEY ("lead_id") REFERENCES "admission_leads"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "admission_follow_ups" ADD CONSTRAINT "admission_follow_ups_coordinator_id_fkey" FOREIGN KEY ("coordinator_id") REFERENCES "admission_coordinators"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "admission_test_marks" ADD CONSTRAINT "admission_test_marks_lead_id_fkey" FOREIGN KEY ("lead_id") REFERENCES "admission_leads"("id") ON DELETE CASCADE ON UPDATE CASCADE;
