-- CreateTable
CREATE TABLE "PersonalNote" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "amountCents" INTEGER NOT NULL,
    "date" DATE NOT NULL,
    "paidAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "PersonalNote_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "PersonalNote_userId_date_idx" ON "PersonalNote"("userId", "date");

-- AddForeignKey
ALTER TABLE "PersonalNote" ADD CONSTRAINT "PersonalNote_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- RLS (08-seguranca § 1)
ALTER TABLE "PersonalNote" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "PersonalNote" FORCE ROW LEVEL SECURITY;
CREATE POLICY user_isolation ON "PersonalNote"
  USING ("userId" = app_user_id()) WITH CHECK ("userId" = app_user_id());
