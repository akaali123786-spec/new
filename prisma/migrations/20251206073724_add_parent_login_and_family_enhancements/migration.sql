-- CreateEnum
CREATE TYPE "category" AS ENUM ('None', 'OBC', 'OBC-II', 'OC', 'SC-MALA', 'ST', 'BC', 'BC (IB)');

-- CreateEnum
CREATE TYPE "parent_status" AS ENUM ('Both', 'Father', 'Mother');

-- CreateEnum
CREATE TYPE "blood_group" AS ENUM ('A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-');

-- CreateEnum
CREATE TYPE "title" AS ENUM ('Dr.', 'Mr.', 'Mrs.', 'Ms.', 'Prof.');

-- CreateEnum
CREATE TYPE "qualification" AS ENUM ('Undergraduate', 'Graduate', 'Postgraduate', 'Diploma', 'Professional', 'Doctorate', 'Other');

-- CreateEnum
CREATE TYPE "occupation" AS ENUM ('Business', 'Homemaker', 'Service', 'Teaching', 'Retired', 'Self-employed', 'Other');

-- CreateEnum
CREATE TYPE "fee_category" AS ENUM ('Tuition Fee', 'Lab Fees', 'Library Fees', 'Transport Fees', 'Sports Fees', 'Exam Fees', 'Admission Fee', 'Development Fee', 'Hostel Fees', 'Mess Fees', 'Uniform Fees', 'Book Fees', 'Activity Fees', 'Maintenance Fee', 'Other');

-- CreateEnum
CREATE TYPE "fee_status" AS ENUM ('PENDING', 'PAID');

-- CreateEnum
CREATE TYPE "log_type" AS ENUM ('FEES', 'ACADEMIC', 'TRANSPORT', 'OTHER');

-- CreateEnum
CREATE TYPE "staff_status" AS ENUM ('ACTIVE', 'ON_LEAVE', 'RESIGNED', 'SUSPENDED', 'OTHER');

-- CreateEnum
CREATE TYPE "staff_designation" AS ENUM ('DRIVER', 'ATTENDANT', 'TEACHER', 'ADMIN', 'IT_MANAGER', 'ACADEMIC_COORDINATOR', 'ADMINISTRATIVE_COORDINATOR', 'FINANCE_COORDINATOR', 'TRANSPORT_COORDINATOR', 'SAFETY_COORDINATOR', 'GENERAL_ISSUE_COORDINATOR');

-- CreateEnum
CREATE TYPE "student_status" AS ENUM ('ACTIVE', 'INACTIVE', 'SUSPENDED', 'TRANSFERRED', 'GRADUATED', 'OTHER');

-- CreateEnum
CREATE TYPE "transport_route_status" AS ENUM ('ACTIVE', 'INACTIVE', 'SUSPENDED', 'OTHER');

-- CreateEnum
CREATE TYPE "payment_transaction_status" AS ENUM ('Pending', 'Paid', 'Failed');

-- CreateEnum
CREATE TYPE "ticket_status" AS ENUM ('OPEN', 'IN_PROGRESS', 'RESOLVED');

-- CreateEnum
CREATE TYPE "ticket_priority" AS ENUM ('LOW', 'MEDIUM', 'HIGH');

-- CreateEnum
CREATE TYPE "ticket_requirement_status" AS ENUM ('PENDING', 'FULFILLED', 'CANCELLED');

-- CreateEnum
CREATE TYPE "ticket_type" AS ENUM ('ACADEMIC_ISSUE', 'ADMINISTRATIVE_ISSUE', 'FINANCE_ISSUE', 'TRANSPORT_ISSUE', 'SAFETY_ISSUE', 'LEAVE_REQUEST', 'GENERAL_ISSUE');

-- CreateEnum
CREATE TYPE "ticket_sub_option" AS ENUM ('GRADE_DISPUTE', 'SCHEDULE_CHANGE_REQUEST', 'MEETING_REQUEST', 'EXAM_RESCHEDULE_REQUEST', 'OTHER_ACADEMIC_ISSUE', 'DOCUMENTS_RELATED_ISSUE', 'ID_CARD_RELATED_ISSUE', 'CERTIFICATE_REQUEST', 'ATTENDANCE_DISPUTE', 'OTHER_ADMINISTRATIVE_ISSUE', 'FEES_RELATED_ISSUE', 'PAYMENT_DISPUTE', 'REFUND_REQUEST', 'RECEIPT_REQUEST', 'OTHER_FINANCE_ISSUE', 'ROUTE_CHANGE_REQUEST', 'OTHER_TRANSPORT_ISSUE', 'BULLYING_INCIDENT', 'EMERGENCY_SITUATION', 'SECURITY_CONCERN', 'OTHER_SAFETY_ISSUE', 'LEAVE_REQUEST', 'COMPLAINT', 'SUGGESTION', 'FEEDBACK', 'OTHER');

-- CreateEnum
CREATE TYPE "user_role" AS ENUM ('ADMIN', 'TEACHER', 'TRANSPORT_COORDINATOR', 'ACADEMIC_COORDINATOR', 'ADMINISTRATIVE_COORDINATOR', 'FINANCE_COORDINATOR', 'SAFETY_COORDINATOR', 'GENERAL_ISSUE_COORDINATOR', 'STUDENT', 'PARENT');

-- CreateEnum
CREATE TYPE "user_status" AS ENUM ('ACTIVE', 'INACTIVE', 'SUSPENDED');

-- CreateEnum
CREATE TYPE "document_type" AS ENUM ('BIRTH_CERTIFICATE', 'AADHAR_CHILD', 'AADHAR_FATHER', 'AADHAR_MOTHER', 'ADDRESS_PROOF', 'IMMUNIZATION_REPORT', 'TRANSFER_CERTIFICATE', 'PREVIOUS_REPORT_CARD', 'OTHER');

-- CreateEnum
CREATE TYPE "assignment_type" AS ENUM ('HOMEWORK', 'TEST', 'EXAM');

-- CreateEnum
CREATE TYPE "audit_log_status" AS ENUM ('SUCCESS', 'FAILED', 'PENDING');

-- CreateTable
CREATE TABLE "families" (
    "id" TEXT NOT NULL,
    "name" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "primary_contact_name" TEXT,
    "primary_contact_phone" VARCHAR(20),
    "primary_contact_email" VARCHAR(255),

    CONSTRAINT "families_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "students" (
    "id" TEXT NOT NULL,
    "family_id" TEXT,
    "first_name" TEXT NOT NULL,
    "last_name" TEXT NOT NULL,
    "admission_class" TEXT NOT NULL,
    "date_of_birth" DATE NOT NULL,
    "mobile_number" VARCHAR(20) NOT NULL,
    "gender" TEXT NOT NULL,
    "primary_email" VARCHAR(255) NOT NULL,
    "middle_name" TEXT,
    "mother_tongue" TEXT,
    "place_of_birth" TEXT,
    "second_language" TEXT,
    "third_language" TEXT,
    "blood_group" "blood_group",
    "identification_marks" TEXT,
    "caste" TEXT,
    "religion" TEXT,
    "category" "category",
    "nationality" TEXT,
    "aadhaar_number" VARCHAR(12) NOT NULL,
    "requires_school_transport" BOOLEAN NOT NULL DEFAULT false,
    "parent_status" "parent_status" NOT NULL,
    "residential_address" TEXT,
    "residential_pin_code" VARCHAR(10),
    "residential_phone_number" VARCHAR(20),
    "permanent_address" TEXT,
    "permanent_pin_code" VARCHAR(10),
    "permanent_phone_number" VARCHAR(20),
    "father_title" "title",
    "father_name" TEXT,
    "father_date_of_birth" DATE,
    "father_aadhaar_number" VARCHAR(12),
    "father_email" VARCHAR(255),
    "father_phone_number" VARCHAR(20),
    "father_qualification" "qualification",
    "father_occupation" "occupation",
    "mother_title" "title",
    "mother_name" TEXT,
    "mother_date_of_birth" DATE,
    "mother_aadhaar_number" VARCHAR(12),
    "mother_email" VARCHAR(255),
    "mother_phone_number" VARCHAR(20),
    "mother_qualification" "qualification",
    "mother_occupation" "occupation",
    "guardian_name" TEXT,
    "guardian_relation" TEXT,
    "guardian_phone_number" VARCHAR(20),
    "previous_school_name" TEXT,
    "previous_school_address" TEXT,
    "previous_school_standard_passed" TEXT,
    "previous_school_tc_number" TEXT,
    "previous_school_board" TEXT,
    "previous_school_roll_number" TEXT,
    "previous_school_reason_for_leaving" TEXT,
    "total_paid_amount" DECIMAL(10,2) NOT NULL DEFAULT 0,
    "total_balance_amount" DECIMAL(10,2) NOT NULL DEFAULT 0,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "status" "student_status" NOT NULL DEFAULT 'ACTIVE',
    "suspended_at" TIMESTAMP(3),
    "suspended_reason" TEXT,
    "suspended_by" TEXT,
    "unsuspended_at" TIMESTAMP(3),
    "unsuspended_by" TEXT,
    "pictures3_key" TEXT,
    "transport_route_stop_id" TEXT,
    "transportRouteId" TEXT,
    "gradeId" TEXT,
    "gradeSectionId" TEXT,

    CONSTRAINT "students_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Staff" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "email" VARCHAR(255) NOT NULL,
    "phone" VARCHAR(20) NOT NULL,
    "designation" "staff_designation" NOT NULL,
    "join_date" DATE NOT NULL,
    "status" "staff_status" NOT NULL DEFAULT 'ACTIVE',
    "pictures3_key" TEXT NOT NULL,
    "address" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "aadhar_number" VARCHAR(12) NOT NULL,
    "resume_s3_key" TEXT,
    "aadhar_card_s3_key" TEXT,

    CONSTRAINT "Staff_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "transport_routes" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "status" "transport_route_status" NOT NULL DEFAULT 'ACTIVE',
    "route_number" VARCHAR(20) NOT NULL,
    "vehicle_number" VARCHAR(20) NOT NULL,
    "vehicle_type" VARCHAR(20) NOT NULL,
    "vehicle_capacity" INTEGER NOT NULL,
    "vehicle_model" VARCHAR(20) NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "driver_id" TEXT NOT NULL,
    "attendant_id" TEXT NOT NULL,
    "available_seats" INTEGER NOT NULL DEFAULT 0,
    "occupied_seats" INTEGER NOT NULL DEFAULT 0,
    "is_stop_based" BOOLEAN NOT NULL DEFAULT false,
    "base_fee" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "transport_routes_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "transport_route_stops" (
    "id" TEXT NOT NULL,
    "route_id" TEXT NOT NULL,
    "stop_name" TEXT NOT NULL,
    "stop_number" INTEGER NOT NULL,
    "pickup_time" TIMESTAMP(3),
    "dropoff_time" TIMESTAMP(3),
    "fee" INTEGER NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "transport_route_stops_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "payment_transactions" (
    "id" TEXT NOT NULL,
    "fee_id" TEXT NOT NULL,
    "amount" DECIMAL(10,2) NOT NULL,
    "status" "payment_transaction_status" NOT NULL,
    "method" TEXT NOT NULL,
    "transaction_date" DATE NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "payment_transactions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "admission_files" (
    "id" TEXT NOT NULL,
    "student_id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "s3_key" TEXT NOT NULL,
    "size" INTEGER NOT NULL,
    "mime_type" TEXT,
    "document_type" "document_type",
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "admission_files_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "fee_structures" (
    "id" TEXT NOT NULL,
    "academic_year_id" TEXT NOT NULL,
    "grade_id" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "fee_structures_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "fee_structure_categories" (
    "id" TEXT NOT NULL,
    "fee_structure_id" TEXT NOT NULL,
    "category" "fee_category" NOT NULL,
    "amount" DECIMAL(10,2) NOT NULL,
    "due_date" DATE NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "fee_structure_categories_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "fees" (
    "id" TEXT NOT NULL,
    "student_id" TEXT NOT NULL,
    "academic_year_id" TEXT NOT NULL,
    "category" "fee_category" NOT NULL,
    "amount" DECIMAL(10,2) NOT NULL,
    "paid_amount" DECIMAL(10,2) NOT NULL DEFAULT 0,
    "status" "fee_status" NOT NULL DEFAULT 'PENDING',
    "due_date" DATE NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "fees_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "activity_logs" (
    "id" TEXT NOT NULL,
    "type" "log_type" NOT NULL,
    "action" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "affected_id" TEXT,
    "creator_user_id" TEXT NOT NULL,
    "metadata" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "activity_logs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Ticket" (
    "id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "status" "ticket_status" NOT NULL DEFAULT 'OPEN',
    "type" "ticket_type" NOT NULL,
    "sub_option" "ticket_sub_option" NOT NULL,
    "priority" "ticket_priority" NOT NULL DEFAULT 'MEDIUM',
    "created_by_id" TEXT NOT NULL,
    "assigned_to_id" TEXT,
    "resolved_by_id" TEXT,
    "resolved_at" TIMESTAMP(3),
    "resolution_notes" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Ticket_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "TicketHistory" (
    "id" TEXT NOT NULL,
    "ticket_id" TEXT NOT NULL,
    "status" "ticket_status" NOT NULL,
    "description" TEXT NOT NULL,
    "changed_by_id" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "TicketHistory_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "TicketComment" (
    "id" TEXT NOT NULL,
    "ticket_id" TEXT NOT NULL,
    "content" TEXT NOT NULL,
    "is_internal" BOOLEAN NOT NULL DEFAULT false,
    "created_by_staff_id" TEXT,
    "created_by_student_id" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "TicketComment_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "TicketRequirement" (
    "id" TEXT NOT NULL,
    "ticket_id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT,
    "status" "ticket_requirement_status" NOT NULL DEFAULT 'PENDING',
    "requested_by_id" TEXT,
    "fulfilled_at" TIMESTAMP(3),
    "fulfillment_notes" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "TicketRequirement_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "users" (
    "id" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "password" TEXT NOT NULL,
    "firstName" TEXT,
    "lastName" TEXT,
    "phoneNumber" TEXT,
    "role" "user_role" NOT NULL DEFAULT 'STUDENT',
    "status" "user_status" NOT NULL DEFAULT 'ACTIVE',
    "last_login" TIMESTAMP(3),
    "suspended_at" TIMESTAMP(3),
    "suspended_reason" TEXT,
    "suspended_by" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    "student_id" TEXT,
    "staff_id" TEXT,
    "family_id" TEXT,

    CONSTRAINT "users_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Session" (
    "id" TEXT NOT NULL,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "userId" TEXT NOT NULL,

    CONSTRAINT "Session_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "attachments" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "s3_key" TEXT NOT NULL,
    "url" TEXT NOT NULL,
    "mime_type" TEXT NOT NULL,
    "file_size" INTEGER NOT NULL,
    "uploaded_by_staff_id" TEXT,
    "uploaded_by_student_id" TEXT,
    "ticket_id" TEXT,
    "ticket_comment_id" TEXT,
    "ticket_history_id" TEXT,
    "event_id" TEXT,
    "assignment_id" TEXT,
    "resource_id" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "attachments_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "grades" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "grades_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "grade_sections" (
    "id" TEXT NOT NULL,
    "grade_id" TEXT NOT NULL,
    "academic_year_id" TEXT NOT NULL,
    "section" TEXT NOT NULL,
    "class_teacher_id" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "grade_sections_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "subjects" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "code" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "subjects_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "grade_subjects" (
    "id" TEXT NOT NULL,
    "grade_section_id" TEXT NOT NULL,
    "subject_id" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "grade_subjects_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "events" (
    "id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT,
    "start_date" TIMESTAMP(3) NOT NULL,
    "end_date" TIMESTAMP(3),
    "s3_key" TEXT,
    "location" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "events_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "timetable_entries" (
    "id" TEXT NOT NULL,
    "grade_section_id" TEXT NOT NULL,
    "subject_id" TEXT NOT NULL,
    "day_of_week" INTEGER NOT NULL,
    "period" INTEGER NOT NULL,
    "start_time" TEXT NOT NULL,
    "end_time" TEXT NOT NULL,
    "room" TEXT,
    "teacher_id" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "timetable_entries_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "academic_years" (
    "id" TEXT NOT NULL,
    "year" TEXT NOT NULL,
    "start_date" DATE NOT NULL,
    "end_date" DATE NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "academic_years_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "student_enrollments" (
    "id" TEXT NOT NULL,
    "student_id" TEXT NOT NULL,
    "academic_year_id" TEXT NOT NULL,
    "grade_id" TEXT NOT NULL,
    "grade_section_id" TEXT,
    "section" TEXT,
    "roll_number" TEXT,
    "enrolled_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "student_enrollments_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "student_promotions" (
    "id" TEXT NOT NULL,
    "student_id" TEXT NOT NULL,
    "from_academic_year_id" TEXT NOT NULL,
    "to_academic_year_id" TEXT NOT NULL,
    "from_grade_id" TEXT NOT NULL,
    "to_grade_id" TEXT NOT NULL,
    "from_grade_section_id" TEXT,
    "to_grade_section_id" TEXT,
    "from_section" TEXT,
    "to_section" TEXT,
    "promoted_by" TEXT NOT NULL,
    "promoted_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "notes" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "student_promotions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "lessons" (
    "id" TEXT NOT NULL,
    "grade_subject_id" TEXT NOT NULL,
    "academic_year_id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT,
    "content" TEXT,
    "lesson_date" DATE NOT NULL,
    "order" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "lessons_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "resources" (
    "id" TEXT NOT NULL,
    "grade_subject_id" TEXT NOT NULL,
    "academic_year_id" TEXT NOT NULL,
    "lesson_id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT,
    "resource_type" TEXT NOT NULL,
    "url" TEXT,
    "s3_key" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "resources_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "assignments" (
    "id" TEXT NOT NULL,
    "grade_subject_id" TEXT NOT NULL,
    "academic_year_id" TEXT NOT NULL,
    "lesson_id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT,
    "assignment_type" "assignment_type" NOT NULL,
    "max_marks" DECIMAL(10,2),
    "due_date" DATE,
    "assigned_date" DATE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "assignments_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "assignment_grades" (
    "id" TEXT NOT NULL,
    "assignment_id" TEXT NOT NULL,
    "student_id" TEXT NOT NULL,
    "marks_obtained" DECIMAL(10,2),
    "grade" TEXT,
    "remarks" TEXT,
    "graded_by" TEXT,
    "graded_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "assignment_grades_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "attendance" (
    "id" TEXT NOT NULL,
    "grade_subject_id" TEXT NOT NULL,
    "academic_year_id" TEXT NOT NULL,
    "student_id" TEXT NOT NULL,
    "attendance_date" DATE NOT NULL,
    "status" TEXT NOT NULL,
    "remarks" TEXT,
    "marked_by" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "attendance_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "announcements" (
    "id" TEXT NOT NULL,
    "grade_subject_id" TEXT NOT NULL,
    "academic_year_id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "content" TEXT NOT NULL,
    "is_pinned" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "created_by" TEXT,

    CONSTRAINT "announcements_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "audit_logs" (
    "id" TEXT NOT NULL,
    "user_id" TEXT,
    "user_email" TEXT,
    "action" TEXT NOT NULL,
    "resource" TEXT NOT NULL,
    "ip_address" TEXT,
    "user_agent" TEXT,
    "status" "audit_log_status" NOT NULL DEFAULT 'SUCCESS',
    "details" TEXT,
    "metadata" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "audit_logs_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "transport_routes_driver_id_idx" ON "transport_routes"("driver_id");

-- CreateIndex
CREATE INDEX "transport_routes_attendant_id_idx" ON "transport_routes"("attendant_id");

-- CreateIndex
CREATE INDEX "transport_route_stops_route_id_idx" ON "transport_route_stops"("route_id");

-- CreateIndex
CREATE INDEX "payment_transactions_fee_id_idx" ON "payment_transactions"("fee_id");

-- CreateIndex
CREATE INDEX "payment_transactions_status_idx" ON "payment_transactions"("status");

-- CreateIndex
CREATE INDEX "payment_transactions_transaction_date_idx" ON "payment_transactions"("transaction_date");

-- CreateIndex
CREATE INDEX "admission_files_student_id_idx" ON "admission_files"("student_id");

-- CreateIndex
CREATE INDEX "admission_files_document_type_idx" ON "admission_files"("document_type");

-- CreateIndex
CREATE INDEX "fee_structures_academic_year_id_idx" ON "fee_structures"("academic_year_id");

-- CreateIndex
CREATE INDEX "fee_structures_grade_id_idx" ON "fee_structures"("grade_id");

-- CreateIndex
CREATE INDEX "fee_structures_academic_year_grade_idx" ON "fee_structures"("academic_year_id", "grade_id");

-- CreateIndex
CREATE UNIQUE INDEX "fee_structures_unique_grade" ON "fee_structures"("academic_year_id", "grade_id");

-- CreateIndex
CREATE INDEX "fee_structure_categories_fee_structure_id_idx" ON "fee_structure_categories"("fee_structure_id");

-- CreateIndex
CREATE UNIQUE INDEX "fee_structure_categories_unique_category" ON "fee_structure_categories"("fee_structure_id", "category");

-- CreateIndex
CREATE INDEX "fees_student_id_idx" ON "fees"("student_id");

-- CreateIndex
CREATE INDEX "fees_academic_year_id_idx" ON "fees"("academic_year_id");

-- CreateIndex
CREATE INDEX "fees_student_academic_year_idx" ON "fees"("student_id", "academic_year_id");

-- CreateIndex
CREATE INDEX "fees_status_idx" ON "fees"("status");

-- CreateIndex
CREATE INDEX "fees_category_idx" ON "fees"("category");

-- CreateIndex
CREATE INDEX "activity_logs_type_idx" ON "activity_logs"("type");

-- CreateIndex
CREATE INDEX "activity_logs_affected_id_idx" ON "activity_logs"("affected_id");

-- CreateIndex
CREATE INDEX "activity_logs_creator_user_id_idx" ON "activity_logs"("creator_user_id");

-- CreateIndex
CREATE INDEX "activity_logs_created_at_idx" ON "activity_logs"("created_at");

-- CreateIndex
CREATE INDEX "tickets_status_idx" ON "Ticket"("status");

-- CreateIndex
CREATE INDEX "tickets_priority_idx" ON "Ticket"("priority");

-- CreateIndex
CREATE INDEX "tickets_type_idx" ON "Ticket"("type");

-- CreateIndex
CREATE INDEX "tickets_assigned_to_id_idx" ON "Ticket"("assigned_to_id");

-- CreateIndex
CREATE INDEX "tickets_created_by_id_idx" ON "Ticket"("created_by_id");

-- CreateIndex
CREATE INDEX "ticket_history_ticket_id_idx" ON "TicketHistory"("ticket_id");

-- CreateIndex
CREATE INDEX "ticket_comments_ticket_id_idx" ON "TicketComment"("ticket_id");

-- CreateIndex
CREATE INDEX "ticket_comments_created_by_staff_id_idx" ON "TicketComment"("created_by_staff_id");

-- CreateIndex
CREATE INDEX "ticket_comments_created_by_student_id_idx" ON "TicketComment"("created_by_student_id");

-- CreateIndex
CREATE INDEX "ticket_requirements_ticket_id_idx" ON "TicketRequirement"("ticket_id");

-- CreateIndex
CREATE INDEX "ticket_requirements_status_idx" ON "TicketRequirement"("status");

-- CreateIndex
CREATE UNIQUE INDEX "users_email_key" ON "users"("email");

-- CreateIndex
CREATE UNIQUE INDEX "users_student_id_key" ON "users"("student_id");

-- CreateIndex
CREATE UNIQUE INDEX "users_staff_id_key" ON "users"("staff_id");

-- CreateIndex
CREATE UNIQUE INDEX "users_family_id_key" ON "users"("family_id");

-- CreateIndex
CREATE INDEX "users_email_idx" ON "users"("email");

-- CreateIndex
CREATE INDEX "users_role_idx" ON "users"("role");

-- CreateIndex
CREATE INDEX "users_status_idx" ON "users"("status");

-- CreateIndex
CREATE INDEX "Session_userId_idx" ON "Session"("userId");

-- CreateIndex
CREATE INDEX "Session_expiresAt_idx" ON "Session"("expiresAt");

-- CreateIndex
CREATE INDEX "attachments_s3_key_idx" ON "attachments"("s3_key");

-- CreateIndex
CREATE INDEX "attachments_mime_type_idx" ON "attachments"("mime_type");

-- CreateIndex
CREATE INDEX "attachments_uploaded_by_staff_id_idx" ON "attachments"("uploaded_by_staff_id");

-- CreateIndex
CREATE INDEX "attachments_uploaded_by_student_id_idx" ON "attachments"("uploaded_by_student_id");

-- CreateIndex
CREATE INDEX "attachments_ticket_id_idx" ON "attachments"("ticket_id");

-- CreateIndex
CREATE INDEX "attachments_ticket_comment_id_idx" ON "attachments"("ticket_comment_id");

-- CreateIndex
CREATE INDEX "attachments_ticket_history_id_idx" ON "attachments"("ticket_history_id");

-- CreateIndex
CREATE INDEX "attachments_created_at_idx" ON "attachments"("created_at");

-- CreateIndex
CREATE INDEX "attachments_event_id_idx" ON "attachments"("event_id");

-- CreateIndex
CREATE INDEX "attachments_assignment_id_idx" ON "attachments"("assignment_id");

-- CreateIndex
CREATE INDEX "attachments_resource_id_idx" ON "attachments"("resource_id");

-- CreateIndex
CREATE INDEX "grade_sections_grade_id_idx" ON "grade_sections"("grade_id");

-- CreateIndex
CREATE INDEX "grade_sections_academic_year_id_idx" ON "grade_sections"("academic_year_id");

-- CreateIndex
CREATE INDEX "grade_sections_class_teacher_id_idx" ON "grade_sections"("class_teacher_id");

-- CreateIndex
CREATE UNIQUE INDEX "grade_sections_unique_grade_year_section" ON "grade_sections"("grade_id", "academic_year_id", "section");

-- CreateIndex
CREATE INDEX "grade_subjects_grade_section_id_idx" ON "grade_subjects"("grade_section_id");

-- CreateIndex
CREATE INDEX "grade_subjects_subject_id_idx" ON "grade_subjects"("subject_id");

-- CreateIndex
CREATE UNIQUE INDEX "grade_subjects_unique_section_subject" ON "grade_subjects"("grade_section_id", "subject_id");

-- CreateIndex
CREATE INDEX "events_start_date_idx" ON "events"("start_date");

-- CreateIndex
CREATE INDEX "timetable_entries_grade_section_id_idx" ON "timetable_entries"("grade_section_id");

-- CreateIndex
CREATE INDEX "timetable_entries_subject_id_idx" ON "timetable_entries"("subject_id");

-- CreateIndex
CREATE INDEX "timetable_entries_day_of_week_idx" ON "timetable_entries"("day_of_week");

-- CreateIndex
CREATE INDEX "timetable_entries_period_idx" ON "timetable_entries"("period");

-- CreateIndex
CREATE INDEX "timetable_entries_teacher_id_idx" ON "timetable_entries"("teacher_id");

-- CreateIndex
CREATE UNIQUE INDEX "timetable_entries_unique_section_day_period" ON "timetable_entries"("grade_section_id", "day_of_week", "period");

-- CreateIndex
CREATE UNIQUE INDEX "academic_years_year_key" ON "academic_years"("year");

-- CreateIndex
CREATE INDEX "academic_years_year_idx" ON "academic_years"("year");

-- CreateIndex
CREATE INDEX "academic_years_is_active_idx" ON "academic_years"("is_active");

-- CreateIndex
CREATE INDEX "student_enrollments_student_id_idx" ON "student_enrollments"("student_id");

-- CreateIndex
CREATE INDEX "student_enrollments_academic_year_id_idx" ON "student_enrollments"("academic_year_id");

-- CreateIndex
CREATE INDEX "student_enrollments_grade_id_idx" ON "student_enrollments"("grade_id");

-- CreateIndex
CREATE INDEX "student_enrollments_grade_section_id_idx" ON "student_enrollments"("grade_section_id");

-- CreateIndex
CREATE INDEX "student_enrollments_year_grade_idx" ON "student_enrollments"("academic_year_id", "grade_id");

-- CreateIndex
CREATE UNIQUE INDEX "student_enrollments_unique_student_year" ON "student_enrollments"("student_id", "academic_year_id");

-- CreateIndex
CREATE INDEX "student_promotions_student_id_idx" ON "student_promotions"("student_id");

-- CreateIndex
CREATE INDEX "student_promotions_from_academic_year_id_idx" ON "student_promotions"("from_academic_year_id");

-- CreateIndex
CREATE INDEX "student_promotions_to_academic_year_id_idx" ON "student_promotions"("to_academic_year_id");

-- CreateIndex
CREATE INDEX "student_promotions_promoted_at_idx" ON "student_promotions"("promoted_at");

-- CreateIndex
CREATE INDEX "lessons_grade_subject_id_idx" ON "lessons"("grade_subject_id");

-- CreateIndex
CREATE INDEX "lessons_academic_year_id_idx" ON "lessons"("academic_year_id");

-- CreateIndex
CREATE INDEX "lessons_lesson_date_idx" ON "lessons"("lesson_date");

-- CreateIndex
CREATE INDEX "resources_grade_subject_id_idx" ON "resources"("grade_subject_id");

-- CreateIndex
CREATE INDEX "resources_academic_year_id_idx" ON "resources"("academic_year_id");

-- CreateIndex
CREATE INDEX "resources_lesson_id_idx" ON "resources"("lesson_id");

-- CreateIndex
CREATE INDEX "assignments_grade_subject_id_idx" ON "assignments"("grade_subject_id");

-- CreateIndex
CREATE INDEX "assignments_academic_year_id_idx" ON "assignments"("academic_year_id");

-- CreateIndex
CREATE INDEX "assignments_lesson_id_idx" ON "assignments"("lesson_id");

-- CreateIndex
CREATE INDEX "assignments_assignment_type_idx" ON "assignments"("assignment_type");

-- CreateIndex
CREATE INDEX "assignments_due_date_idx" ON "assignments"("due_date");

-- CreateIndex
CREATE INDEX "assignment_grades_assignment_id_idx" ON "assignment_grades"("assignment_id");

-- CreateIndex
CREATE INDEX "assignment_grades_student_id_idx" ON "assignment_grades"("student_id");

-- CreateIndex
CREATE UNIQUE INDEX "assignment_grades_unique_assignment_student" ON "assignment_grades"("assignment_id", "student_id");

-- CreateIndex
CREATE INDEX "attendance_grade_subject_id_idx" ON "attendance"("grade_subject_id");

-- CreateIndex
CREATE INDEX "attendance_academic_year_id_idx" ON "attendance"("academic_year_id");

-- CreateIndex
CREATE INDEX "attendance_student_id_idx" ON "attendance"("student_id");

-- CreateIndex
CREATE INDEX "attendance_attendance_date_idx" ON "attendance"("attendance_date");

-- CreateIndex
CREATE UNIQUE INDEX "attendance_unique_subject_student_date" ON "attendance"("grade_subject_id", "student_id", "attendance_date");

-- CreateIndex
CREATE INDEX "announcements_grade_subject_id_idx" ON "announcements"("grade_subject_id");

-- CreateIndex
CREATE INDEX "announcements_academic_year_id_idx" ON "announcements"("academic_year_id");

-- CreateIndex
CREATE INDEX "announcements_is_pinned_idx" ON "announcements"("is_pinned");

-- CreateIndex
CREATE INDEX "announcements_created_at_idx" ON "announcements"("created_at");

-- CreateIndex
CREATE INDEX "audit_logs_user_id_idx" ON "audit_logs"("user_id");

-- CreateIndex
CREATE INDEX "audit_logs_user_email_idx" ON "audit_logs"("user_email");

-- CreateIndex
CREATE INDEX "audit_logs_action_idx" ON "audit_logs"("action");

-- CreateIndex
CREATE INDEX "audit_logs_resource_idx" ON "audit_logs"("resource");

-- CreateIndex
CREATE INDEX "audit_logs_status_idx" ON "audit_logs"("status");

-- CreateIndex
CREATE INDEX "audit_logs_created_at_idx" ON "audit_logs"("created_at");

-- AddForeignKey
ALTER TABLE "students" ADD CONSTRAINT "students_transport_route_stop_id_fkey" FOREIGN KEY ("transport_route_stop_id") REFERENCES "transport_route_stops"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "students" ADD CONSTRAINT "students_family_id_fkey" FOREIGN KEY ("family_id") REFERENCES "families"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "students" ADD CONSTRAINT "students_transportRouteId_fkey" FOREIGN KEY ("transportRouteId") REFERENCES "transport_routes"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "students" ADD CONSTRAINT "students_gradeId_fkey" FOREIGN KEY ("gradeId") REFERENCES "grades"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "students" ADD CONSTRAINT "students_gradeSectionId_fkey" FOREIGN KEY ("gradeSectionId") REFERENCES "grade_sections"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "transport_routes" ADD CONSTRAINT "transport_routes_driver_id_fkey" FOREIGN KEY ("driver_id") REFERENCES "Staff"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "transport_routes" ADD CONSTRAINT "transport_routes_attendant_id_fkey" FOREIGN KEY ("attendant_id") REFERENCES "Staff"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "transport_route_stops" ADD CONSTRAINT "transport_route_stops_route_id_fkey" FOREIGN KEY ("route_id") REFERENCES "transport_routes"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "payment_transactions" ADD CONSTRAINT "payment_transactions_fee_id_fkey" FOREIGN KEY ("fee_id") REFERENCES "fees"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "admission_files" ADD CONSTRAINT "admission_files_student_id_fkey" FOREIGN KEY ("student_id") REFERENCES "students"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "fee_structures" ADD CONSTRAINT "fee_structures_academic_year_id_fkey" FOREIGN KEY ("academic_year_id") REFERENCES "academic_years"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "fee_structures" ADD CONSTRAINT "fee_structures_grade_id_fkey" FOREIGN KEY ("grade_id") REFERENCES "grades"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "fee_structure_categories" ADD CONSTRAINT "fee_structure_categories_fee_structure_id_fkey" FOREIGN KEY ("fee_structure_id") REFERENCES "fee_structures"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "fees" ADD CONSTRAINT "fees_student_id_fkey" FOREIGN KEY ("student_id") REFERENCES "students"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "fees" ADD CONSTRAINT "fees_academic_year_id_fkey" FOREIGN KEY ("academic_year_id") REFERENCES "academic_years"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Ticket" ADD CONSTRAINT "Ticket_created_by_id_fkey" FOREIGN KEY ("created_by_id") REFERENCES "students"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Ticket" ADD CONSTRAINT "Ticket_assigned_to_id_fkey" FOREIGN KEY ("assigned_to_id") REFERENCES "Staff"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Ticket" ADD CONSTRAINT "Ticket_resolved_by_id_fkey" FOREIGN KEY ("resolved_by_id") REFERENCES "Staff"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TicketHistory" ADD CONSTRAINT "TicketHistory_changed_by_id_fkey" FOREIGN KEY ("changed_by_id") REFERENCES "Staff"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TicketHistory" ADD CONSTRAINT "TicketHistory_ticket_id_fkey" FOREIGN KEY ("ticket_id") REFERENCES "Ticket"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TicketComment" ADD CONSTRAINT "TicketComment_created_by_staff_id_fkey" FOREIGN KEY ("created_by_staff_id") REFERENCES "Staff"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TicketComment" ADD CONSTRAINT "TicketComment_created_by_student_id_fkey" FOREIGN KEY ("created_by_student_id") REFERENCES "students"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TicketComment" ADD CONSTRAINT "TicketComment_ticket_id_fkey" FOREIGN KEY ("ticket_id") REFERENCES "Ticket"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TicketRequirement" ADD CONSTRAINT "TicketRequirement_requested_by_id_fkey" FOREIGN KEY ("requested_by_id") REFERENCES "Staff"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TicketRequirement" ADD CONSTRAINT "TicketRequirement_ticket_id_fkey" FOREIGN KEY ("ticket_id") REFERENCES "Ticket"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "users" ADD CONSTRAINT "users_student_id_fkey" FOREIGN KEY ("student_id") REFERENCES "students"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "users" ADD CONSTRAINT "users_staff_id_fkey" FOREIGN KEY ("staff_id") REFERENCES "Staff"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "users" ADD CONSTRAINT "users_family_id_fkey" FOREIGN KEY ("family_id") REFERENCES "families"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Session" ADD CONSTRAINT "Session_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "attachments" ADD CONSTRAINT "attachments_uploaded_by_staff_id_fkey" FOREIGN KEY ("uploaded_by_staff_id") REFERENCES "Staff"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "attachments" ADD CONSTRAINT "attachments_uploaded_by_student_id_fkey" FOREIGN KEY ("uploaded_by_student_id") REFERENCES "students"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "attachments" ADD CONSTRAINT "attachments_ticket_id_fkey" FOREIGN KEY ("ticket_id") REFERENCES "Ticket"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "attachments" ADD CONSTRAINT "attachments_ticket_comment_id_fkey" FOREIGN KEY ("ticket_comment_id") REFERENCES "TicketComment"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "attachments" ADD CONSTRAINT "attachments_ticket_history_id_fkey" FOREIGN KEY ("ticket_history_id") REFERENCES "TicketHistory"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "attachments" ADD CONSTRAINT "attachments_event_id_fkey" FOREIGN KEY ("event_id") REFERENCES "events"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "attachments" ADD CONSTRAINT "attachments_assignment_id_fkey" FOREIGN KEY ("assignment_id") REFERENCES "assignments"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "attachments" ADD CONSTRAINT "attachments_resource_id_fkey" FOREIGN KEY ("resource_id") REFERENCES "resources"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "grade_sections" ADD CONSTRAINT "grade_sections_academic_year_id_fkey" FOREIGN KEY ("academic_year_id") REFERENCES "academic_years"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "grade_sections" ADD CONSTRAINT "grade_sections_grade_id_fkey" FOREIGN KEY ("grade_id") REFERENCES "grades"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "grade_sections" ADD CONSTRAINT "grade_sections_class_teacher_id_fkey" FOREIGN KEY ("class_teacher_id") REFERENCES "Staff"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "grade_subjects" ADD CONSTRAINT "grade_subjects_grade_section_id_fkey" FOREIGN KEY ("grade_section_id") REFERENCES "grade_sections"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "grade_subjects" ADD CONSTRAINT "grade_subjects_subject_id_fkey" FOREIGN KEY ("subject_id") REFERENCES "subjects"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "timetable_entries" ADD CONSTRAINT "timetable_entries_grade_section_id_fkey" FOREIGN KEY ("grade_section_id") REFERENCES "grade_sections"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "timetable_entries" ADD CONSTRAINT "timetable_entries_subject_id_fkey" FOREIGN KEY ("subject_id") REFERENCES "subjects"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "timetable_entries" ADD CONSTRAINT "timetable_entries_teacher_id_fkey" FOREIGN KEY ("teacher_id") REFERENCES "Staff"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "student_enrollments" ADD CONSTRAINT "student_enrollments_student_id_fkey" FOREIGN KEY ("student_id") REFERENCES "students"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "student_enrollments" ADD CONSTRAINT "student_enrollments_academic_year_id_fkey" FOREIGN KEY ("academic_year_id") REFERENCES "academic_years"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "student_enrollments" ADD CONSTRAINT "student_enrollments_grade_id_fkey" FOREIGN KEY ("grade_id") REFERENCES "grades"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "student_enrollments" ADD CONSTRAINT "student_enrollments_grade_section_id_fkey" FOREIGN KEY ("grade_section_id") REFERENCES "grade_sections"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "student_promotions" ADD CONSTRAINT "student_promotions_student_id_fkey" FOREIGN KEY ("student_id") REFERENCES "students"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "student_promotions" ADD CONSTRAINT "student_promotions_from_academic_year_id_fkey" FOREIGN KEY ("from_academic_year_id") REFERENCES "academic_years"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "student_promotions" ADD CONSTRAINT "student_promotions_to_academic_year_id_fkey" FOREIGN KEY ("to_academic_year_id") REFERENCES "academic_years"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "student_promotions" ADD CONSTRAINT "student_promotions_from_grade_id_fkey" FOREIGN KEY ("from_grade_id") REFERENCES "grades"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "student_promotions" ADD CONSTRAINT "student_promotions_to_grade_id_fkey" FOREIGN KEY ("to_grade_id") REFERENCES "grades"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "student_promotions" ADD CONSTRAINT "student_promotions_from_grade_section_id_fkey" FOREIGN KEY ("from_grade_section_id") REFERENCES "grade_sections"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "student_promotions" ADD CONSTRAINT "student_promotions_to_grade_section_id_fkey" FOREIGN KEY ("to_grade_section_id") REFERENCES "grade_sections"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "lessons" ADD CONSTRAINT "lessons_grade_subject_id_fkey" FOREIGN KEY ("grade_subject_id") REFERENCES "grade_subjects"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "lessons" ADD CONSTRAINT "lessons_academic_year_id_fkey" FOREIGN KEY ("academic_year_id") REFERENCES "academic_years"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "resources" ADD CONSTRAINT "resources_grade_subject_id_fkey" FOREIGN KEY ("grade_subject_id") REFERENCES "grade_subjects"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "resources" ADD CONSTRAINT "resources_academic_year_id_fkey" FOREIGN KEY ("academic_year_id") REFERENCES "academic_years"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "resources" ADD CONSTRAINT "resources_lesson_id_fkey" FOREIGN KEY ("lesson_id") REFERENCES "lessons"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "assignments" ADD CONSTRAINT "assignments_grade_subject_id_fkey" FOREIGN KEY ("grade_subject_id") REFERENCES "grade_subjects"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "assignments" ADD CONSTRAINT "assignments_academic_year_id_fkey" FOREIGN KEY ("academic_year_id") REFERENCES "academic_years"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "assignments" ADD CONSTRAINT "assignments_lesson_id_fkey" FOREIGN KEY ("lesson_id") REFERENCES "lessons"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "assignment_grades" ADD CONSTRAINT "assignment_grades_assignment_id_fkey" FOREIGN KEY ("assignment_id") REFERENCES "assignments"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "assignment_grades" ADD CONSTRAINT "assignment_grades_student_id_fkey" FOREIGN KEY ("student_id") REFERENCES "students"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "attendance" ADD CONSTRAINT "attendance_grade_subject_id_fkey" FOREIGN KEY ("grade_subject_id") REFERENCES "grade_subjects"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "attendance" ADD CONSTRAINT "attendance_academic_year_id_fkey" FOREIGN KEY ("academic_year_id") REFERENCES "academic_years"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "attendance" ADD CONSTRAINT "attendance_student_id_fkey" FOREIGN KEY ("student_id") REFERENCES "students"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "announcements" ADD CONSTRAINT "announcements_grade_subject_id_fkey" FOREIGN KEY ("grade_subject_id") REFERENCES "grade_subjects"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "announcements" ADD CONSTRAINT "announcements_academic_year_id_fkey" FOREIGN KEY ("academic_year_id") REFERENCES "academic_years"("id") ON DELETE CASCADE ON UPDATE CASCADE;
