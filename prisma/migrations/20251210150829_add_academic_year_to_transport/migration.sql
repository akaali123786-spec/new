/*
  This migration adds academic year support to transport routes and creates
  a new StudentTransportAssignment model for academic-year-aware student assignments.
*/

-- First, add the academic_year_id column as nullable
ALTER TABLE "transport_routes" ADD COLUMN "academic_year_id" TEXT;

-- Update existing transport_routes to use the active academic year
UPDATE "transport_routes" 
SET "academic_year_id" = (SELECT "id" FROM "academic_years" WHERE "is_active" = true LIMIT 1)
WHERE "academic_year_id" IS NULL;

-- If no active academic year exists, use the most recent one
UPDATE "transport_routes" 
SET "academic_year_id" = (SELECT "id" FROM "academic_years" ORDER BY "start_date" DESC LIMIT 1)
WHERE "academic_year_id" IS NULL;

-- Now make the column NOT NULL
ALTER TABLE "transport_routes" ALTER COLUMN "academic_year_id" SET NOT NULL;

-- CreateTable
CREATE TABLE "student_transport_assignments" (
    "id" TEXT NOT NULL,
    "student_id" TEXT NOT NULL,
    "route_id" TEXT NOT NULL,
    "stop_id" TEXT NOT NULL,
    "academic_year_id" TEXT NOT NULL,
    "assigned_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "student_transport_assignments_pkey" PRIMARY KEY ("id")
);

-- Migrate existing student transport assignments from students table to the new table
INSERT INTO "student_transport_assignments" ("id", "student_id", "route_id", "stop_id", "academic_year_id", "assigned_at", "created_at", "updated_at")
SELECT 
    gen_random_uuid()::text,
    s."id",
    s."transportRouteId",
    s."transport_route_stop_id",
    (SELECT "id" FROM "academic_years" WHERE "is_active" = true LIMIT 1),
    CURRENT_TIMESTAMP,
    CURRENT_TIMESTAMP,
    CURRENT_TIMESTAMP
FROM "students" s
WHERE s."transportRouteId" IS NOT NULL 
  AND s."transport_route_stop_id" IS NOT NULL
  AND EXISTS (SELECT 1 FROM "academic_years" WHERE "is_active" = true);

-- CreateTable
CREATE TABLE "badges" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "image_url" TEXT,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "badges_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "student_badges" (
    "id" TEXT NOT NULL,
    "student_id" TEXT NOT NULL,
    "badge_id" TEXT NOT NULL,
    "awarded_by_id" TEXT NOT NULL,
    "note" TEXT NOT NULL,
    "academic_year_id" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "student_badges_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "birthday_greetings" (
    "id" TEXT NOT NULL,
    "student_id" TEXT NOT NULL,
    "academic_year_id" TEXT NOT NULL,
    "message" TEXT NOT NULL DEFAULT 'Happy Birthday!',
    "sent_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "birthday_greetings_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "student_transport_assignments_student_id_idx" ON "student_transport_assignments"("student_id");

-- CreateIndex
CREATE INDEX "student_transport_assignments_route_id_idx" ON "student_transport_assignments"("route_id");

-- CreateIndex
CREATE INDEX "student_transport_assignments_stop_id_idx" ON "student_transport_assignments"("stop_id");

-- CreateIndex
CREATE INDEX "student_transport_assignments_academic_year_id_idx" ON "student_transport_assignments"("academic_year_id");

-- CreateIndex
CREATE UNIQUE INDEX "student_transport_assignments_unique_student_year" ON "student_transport_assignments"("student_id", "academic_year_id");

-- CreateIndex
CREATE INDEX "badges_is_active_idx" ON "badges"("is_active");

-- CreateIndex
CREATE INDEX "student_badges_student_id_idx" ON "student_badges"("student_id");

-- CreateIndex
CREATE INDEX "student_badges_badge_id_idx" ON "student_badges"("badge_id");

-- CreateIndex
CREATE INDEX "student_badges_awarded_by_id_idx" ON "student_badges"("awarded_by_id");

-- CreateIndex
CREATE INDEX "student_badges_academic_year_id_idx" ON "student_badges"("academic_year_id");

-- CreateIndex
CREATE INDEX "birthday_greetings_student_id_idx" ON "birthday_greetings"("student_id");

-- CreateIndex
CREATE UNIQUE INDEX "birthday_greetings_unique_student_year" ON "birthday_greetings"("student_id", "academic_year_id");

-- CreateIndex
CREATE INDEX "transport_routes_academic_year_id_idx" ON "transport_routes"("academic_year_id");

-- AddForeignKey
ALTER TABLE "transport_routes" ADD CONSTRAINT "transport_routes_academic_year_id_fkey" FOREIGN KEY ("academic_year_id") REFERENCES "academic_years"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "student_transport_assignments" ADD CONSTRAINT "student_transport_assignments_student_id_fkey" FOREIGN KEY ("student_id") REFERENCES "students"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "student_transport_assignments" ADD CONSTRAINT "student_transport_assignments_route_id_fkey" FOREIGN KEY ("route_id") REFERENCES "transport_routes"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "student_transport_assignments" ADD CONSTRAINT "student_transport_assignments_stop_id_fkey" FOREIGN KEY ("stop_id") REFERENCES "transport_route_stops"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "student_transport_assignments" ADD CONSTRAINT "student_transport_assignments_academic_year_id_fkey" FOREIGN KEY ("academic_year_id") REFERENCES "academic_years"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "student_badges" ADD CONSTRAINT "student_badges_student_id_fkey" FOREIGN KEY ("student_id") REFERENCES "students"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "student_badges" ADD CONSTRAINT "student_badges_badge_id_fkey" FOREIGN KEY ("badge_id") REFERENCES "badges"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "student_badges" ADD CONSTRAINT "student_badges_awarded_by_id_fkey" FOREIGN KEY ("awarded_by_id") REFERENCES "Staff"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "student_badges" ADD CONSTRAINT "student_badges_academic_year_id_fkey" FOREIGN KEY ("academic_year_id") REFERENCES "academic_years"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "birthday_greetings" ADD CONSTRAINT "birthday_greetings_student_id_fkey" FOREIGN KEY ("student_id") REFERENCES "students"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "birthday_greetings" ADD CONSTRAINT "birthday_greetings_academic_year_id_fkey" FOREIGN KEY ("academic_year_id") REFERENCES "academic_years"("id") ON DELETE CASCADE ON UPDATE CASCADE;
