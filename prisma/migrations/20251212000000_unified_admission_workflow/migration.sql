-- Unified Admission Workflow Migration
-- This migration:
-- 1. Adds is_terminal, is_positive columns to admission_process_steps
-- 2. Inserts default workflow steps
-- 3. Migrates existing leads from status to current_step_id
-- 4. Removes the status column from admission_leads
-- 5. Drops the old admission_lead_status enum

-- Step 1: Add new columns to admission_process_steps
ALTER TABLE "admission_process_steps" ADD COLUMN IF NOT EXISTS "is_terminal" BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE "admission_process_steps" ADD COLUMN IF NOT EXISTS "is_positive" BOOLEAN NOT NULL DEFAULT true;

-- Step 2: Create index for is_terminal
CREATE INDEX IF NOT EXISTS "admission_process_steps_is_terminal_idx" ON "admission_process_steps"("is_terminal");

-- Step 3: Delete existing process steps and insert proper workflow steps
DELETE FROM "admission_process_steps";

-- Insert default workflow steps
INSERT INTO "admission_process_steps" (id, name, description, color, "order", is_terminal, is_positive, is_active) VALUES
  ('step_enquiry', 'Enquiry', 'Initial enquiry received', '#3b82f6', 0, false, true, true),
  ('step_call_made', 'Call Made', 'First contact call completed', '#8b5cf6', 1, false, true, true),
  ('step_walkin_scheduled', 'Walk-in Scheduled', 'School visit scheduled', '#f59e0b', 2, false, true, true),
  ('step_walkin_done', 'Walk-in Done', 'Completed school visit', '#10b981', 3, false, true, true),
  ('step_test_scheduled', 'Test Scheduled', 'Admission test scheduled', '#6366f1', 4, false, true, true),
  ('step_test_done', 'Test Done', 'Completed admission test', '#14b8a6', 5, false, true, true),
  ('step_document_collection', 'Document Collection', 'Collecting required documents', '#f97316', 6, false, true, true),
  ('step_confirmed', 'Confirmed', 'Admission confirmed', '#22c55e', 7, true, true, true),
  ('step_not_interested', 'Not Interested', 'Lead not interested', '#6b7280', 8, true, false, true),
  ('step_rejected', 'Rejected', 'Application rejected', '#ef4444', 9, true, false, true);

-- Step 4: Migrate existing leads to appropriate steps based on their status
-- PROSPECT -> Enquiry
UPDATE "admission_leads" 
SET "current_step_id" = 'step_enquiry' 
WHERE "status" = 'PROSPECT' AND ("current_step_id" IS NULL OR "current_step_id" NOT IN (SELECT id FROM "admission_process_steps"));

-- CONFIRMED -> Confirmed
UPDATE "admission_leads" 
SET "current_step_id" = 'step_confirmed' 
WHERE "status" = 'CONFIRMED' AND ("current_step_id" IS NULL OR "current_step_id" NOT IN (SELECT id FROM "admission_process_steps"));

-- PENDING -> Document Collection (reasonable assumption)
UPDATE "admission_leads" 
SET "current_step_id" = 'step_document_collection' 
WHERE "status" = 'PENDING' AND ("current_step_id" IS NULL OR "current_step_id" NOT IN (SELECT id FROM "admission_process_steps"));

-- REJECTED -> Rejected
UPDATE "admission_leads" 
SET "current_step_id" = 'step_rejected' 
WHERE "status" = 'REJECTED' AND ("current_step_id" IS NULL OR "current_step_id" NOT IN (SELECT id FROM "admission_process_steps"));

-- ENROLLED -> Confirmed (already converted)
UPDATE "admission_leads" 
SET "current_step_id" = 'step_confirmed' 
WHERE "status" = 'ENROLLED' AND ("current_step_id" IS NULL OR "current_step_id" NOT IN (SELECT id FROM "admission_process_steps"));

-- Any remaining leads without a valid step -> Enquiry
UPDATE "admission_leads" 
SET "current_step_id" = 'step_enquiry' 
WHERE "current_step_id" IS NULL OR "current_step_id" NOT IN (SELECT id FROM "admission_process_steps");

-- Step 5: Drop the status index and column
DROP INDEX IF EXISTS "admission_leads_status_idx";
ALTER TABLE "admission_leads" DROP COLUMN IF EXISTS "status";

-- Step 6: Drop the old enum (will fail if still in use, which is expected behavior)
DROP TYPE IF EXISTS "admission_lead_status";
