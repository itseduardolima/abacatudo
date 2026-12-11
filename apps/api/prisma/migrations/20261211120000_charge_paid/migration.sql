ALTER TABLE "InvoicePayment" ADD COLUMN "splitId" TEXT;
ALTER TABLE "InvoicePayment" ADD COLUMN "installmentNumber" INTEGER;

ALTER TABLE "InvoicePayment" ADD CONSTRAINT "InvoicePayment_split_installment_check"
  CHECK (("splitId" IS NULL) = ("installmentNumber" IS NULL));

CREATE UNIQUE INDEX "InvoicePayment_splitId_installmentNumber_key" ON "InvoicePayment"("splitId", "installmentNumber");

ALTER TABLE "InvoicePayment" ADD CONSTRAINT "InvoicePayment_splitId_fkey"
  FOREIGN KEY ("splitId") REFERENCES "Split"("id") ON DELETE CASCADE ON UPDATE CASCADE;
