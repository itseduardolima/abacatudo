CREATE TABLE "InvoicePayment" (
    "id" TEXT NOT NULL,
    "invoiceId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "date" DATE NOT NULL,
    "amountCents" INTEGER NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "InvoicePayment_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "InvoicePayment_invoiceId_idx" ON "InvoicePayment"("invoiceId");
CREATE INDEX "InvoicePayment_userId_idx" ON "InvoicePayment"("userId");

ALTER TABLE "InvoicePayment" ADD CONSTRAINT "InvoicePayment_invoiceId_fkey" FOREIGN KEY ("invoiceId") REFERENCES "Invoice"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "InvoicePayment" ADD CONSTRAINT "InvoicePayment_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "Invoice" NO FORCE ROW LEVEL SECURITY;

INSERT INTO "InvoicePayment" ("id", "invoiceId", "userId", "date", "amountCents")
SELECT gen_random_uuid()::text, "id", "userId", (("updatedAt" AT TIME ZONE 'UTC') AT TIME ZONE 'America/Manaus')::date, "paidCents"
FROM "Invoice"
WHERE "paidCents" > 0;

ALTER TABLE "Invoice" DROP COLUMN "paidCents";

ALTER TABLE "Invoice" FORCE ROW LEVEL SECURITY;

ALTER TABLE "InvoicePayment" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "InvoicePayment" FORCE ROW LEVEL SECURITY;
CREATE POLICY user_isolation ON "InvoicePayment"
  USING ("userId" = app_user_id()) WITH CHECK ("userId" = app_user_id());
