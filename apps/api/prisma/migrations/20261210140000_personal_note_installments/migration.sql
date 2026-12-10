ALTER TABLE "Account" NO FORCE ROW LEVEL SECURITY;
ALTER TABLE "PersonalNote" NO FORCE ROW LEVEL SECURITY;

-- AlterTable
DROP INDEX "PersonalNote_userId_date_idx";
ALTER TABLE "PersonalNote" RENAME COLUMN "date" TO "firstDate";
ALTER TABLE "PersonalNote" ADD COLUMN "accountId" TEXT;
ALTER TABLE "PersonalNote" ADD COLUMN "installmentTotal" INTEGER NOT NULL DEFAULT 1;
UPDATE "PersonalNote" n SET "accountId" = (
  SELECT a."id" FROM "Account" a
  WHERE a."userId" = n."userId"
  ORDER BY (a."archivedAt" IS NOT NULL), a."createdAt"
  LIMIT 1
);
ALTER TABLE "PersonalNote" ALTER COLUMN "accountId" SET NOT NULL;

-- CreateIndex
CREATE INDEX "PersonalNote_userId_firstDate_idx" ON "PersonalNote"("userId", "firstDate");

-- AddForeignKey
ALTER TABLE "PersonalNote" ADD CONSTRAINT "PersonalNote_accountId_fkey" FOREIGN KEY ("accountId") REFERENCES "Account"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- CreateTable
CREATE TABLE "PersonalNotePayment" (
    "noteId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "installmentNumber" INTEGER NOT NULL,
    "paidAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "PersonalNotePayment_pkey" PRIMARY KEY ("noteId","installmentNumber")
);

-- CreateIndex
CREATE INDEX "PersonalNotePayment_userId_idx" ON "PersonalNotePayment"("userId");

-- AddForeignKey
ALTER TABLE "PersonalNotePayment" ADD CONSTRAINT "PersonalNotePayment_noteId_fkey" FOREIGN KEY ("noteId") REFERENCES "PersonalNote"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "PersonalNotePayment" ADD CONSTRAINT "PersonalNotePayment_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

INSERT INTO "PersonalNotePayment" ("noteId", "userId", "installmentNumber", "paidAt")
SELECT "id", "userId", 1, "paidAt" FROM "PersonalNote" WHERE "paidAt" IS NOT NULL;
ALTER TABLE "PersonalNote" DROP COLUMN "paidAt";
ALTER TABLE "Account" FORCE ROW LEVEL SECURITY;
ALTER TABLE "PersonalNote" FORCE ROW LEVEL SECURITY;

-- RLS (08-seguranca § 1)
ALTER TABLE "PersonalNotePayment" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "PersonalNotePayment" FORCE ROW LEVEL SECURITY;
CREATE POLICY user_isolation ON "PersonalNotePayment"
  USING ("userId" = app_user_id()) WITH CHECK ("userId" = app_user_id());
