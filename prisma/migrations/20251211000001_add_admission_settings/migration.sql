-- Create admission settings table
CREATE TABLE "admission_settings" (
    "id" TEXT NOT NULL,
    "current_admission_year" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "admission_settings_pkey" PRIMARY KEY ("id")
);

-- Insert default settings with current admission year
-- Calculate based on current date: if Jan-Mar, use currentYear-nextYear; else nextYear-yearAfter
INSERT INTO "admission_settings" ("id", "current_admission_year")
SELECT 
    'default',
    CASE 
        WHEN EXTRACT(MONTH FROM CURRENT_DATE) BETWEEN 1 AND 3 THEN
            CONCAT(EXTRACT(YEAR FROM CURRENT_DATE)::text, '-', (EXTRACT(YEAR FROM CURRENT_DATE) + 1)::text)
        ELSE
            CONCAT((EXTRACT(YEAR FROM CURRENT_DATE) + 1)::text, '-', (EXTRACT(YEAR FROM CURRENT_DATE) + 2)::text)
    END;
