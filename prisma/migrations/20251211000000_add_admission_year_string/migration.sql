-- Add admission_year column to admission_leads
-- This stores which academic year the student is applying for (e.g., "2024-2025")

-- First, add the column with a default value (to handle existing data)
ALTER TABLE "admission_leads" ADD COLUMN "admission_year" TEXT;

-- Update existing rows: Calculate admission year from enquiry_date
-- Logic: If enquiry is in Jan-Mar, admission is for currentYear-nextYear
--        If enquiry is in Apr-Dec, admission is for nextYear-year after
-- This assumes admissions are typically for the NEXT academic year
UPDATE "admission_leads" 
SET "admission_year" = 
  CASE 
    WHEN EXTRACT(MONTH FROM "enquiry_date") BETWEEN 1 AND 3 THEN
      CONCAT(EXTRACT(YEAR FROM "enquiry_date")::text, '-', (EXTRACT(YEAR FROM "enquiry_date") + 1)::text)
    ELSE
      CONCAT((EXTRACT(YEAR FROM "enquiry_date") + 1)::text, '-', (EXTRACT(YEAR FROM "enquiry_date") + 2)::text)
  END
WHERE "admission_year" IS NULL;

-- Now make the column required with a default for new rows
ALTER TABLE "admission_leads" ALTER COLUMN "admission_year" SET NOT NULL;

-- Create index for filtering by academic year
CREATE INDEX "admission_leads_admission_year_idx" ON "admission_leads"("admission_year");
