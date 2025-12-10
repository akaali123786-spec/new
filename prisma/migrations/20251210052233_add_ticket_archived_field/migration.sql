-- AlterTable
ALTER TABLE "Ticket" ADD COLUMN     "archived" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "archived_at" TIMESTAMP(3);

-- CreateIndex
CREATE INDEX "tickets_archived_idx" ON "Ticket"("archived");
