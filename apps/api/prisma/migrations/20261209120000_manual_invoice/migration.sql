-- Sem integração bancária (03-regras-negocio § Escopo): só cartões de crédito ficam, com nome e logo; as
-- divisões antigas apontavam para Transaction e são descartadas; pagamento de gasto fixo fica um por mês.
-- A migration roda sem app.user_id: o FORCE sai só durante a limpeza e volta no fim do arquivo.
ALTER TABLE "Split" NO FORCE ROW LEVEL SECURITY;
ALTER TABLE "Account" NO FORCE ROW LEVEL SECURITY;
ALTER TABLE "Transaction" NO FORCE ROW LEVEL SECURITY;
ALTER TABLE "CardHolderHint" NO FORCE ROW LEVEL SECURITY;
ALTER TABLE "FixedExpensePayment" NO FORCE ROW LEVEL SECURITY;
DELETE FROM "Split";
DELETE FROM "Account" WHERE "type" <> 'CREDIT_CARD';
DELETE FROM "FixedExpensePayment" a USING "FixedExpensePayment" b
  WHERE a."fixedExpenseId" = b."fixedExpenseId" AND a."month" = b."month" AND a."half" > b."half";

-- DropForeignKey
ALTER TABLE "Account" DROP CONSTRAINT "Account_pluggyItemId_fkey";

-- DropForeignKey
ALTER TABLE "AiUsage" DROP CONSTRAINT "AiUsage_userId_fkey";

-- DropForeignKey
ALTER TABLE "CardHolderHint" DROP CONSTRAINT "CardHolderHint_accountId_fkey";

-- DropForeignKey
ALTER TABLE "CardHolderHint" DROP CONSTRAINT "CardHolderHint_personId_fkey";

-- DropForeignKey
ALTER TABLE "CardHolderHint" DROP CONSTRAINT "CardHolderHint_userId_fkey";

-- DropForeignKey
ALTER TABLE "Category" DROP CONSTRAINT "Category_userId_fkey";

-- DropForeignKey
ALTER TABLE "PluggyItem" DROP CONSTRAINT "PluggyItem_userId_fkey";

-- DropForeignKey
ALTER TABLE "Rule" DROP CONSTRAINT "Rule_categoryId_fkey";

-- DropForeignKey
ALTER TABLE "Rule" DROP CONSTRAINT "Rule_personId_fkey";

-- DropForeignKey
ALTER TABLE "Rule" DROP CONSTRAINT "Rule_userId_fkey";

-- DropForeignKey
ALTER TABLE "Split" DROP CONSTRAINT "Split_personId_fkey";

-- DropForeignKey
ALTER TABLE "Split" DROP CONSTRAINT "Split_transactionId_fkey";

-- DropForeignKey
ALTER TABLE "Transaction" DROP CONSTRAINT "Transaction_accountId_fkey";

-- DropForeignKey
ALTER TABLE "Transaction" DROP CONSTRAINT "Transaction_categoryId_fkey";

-- DropForeignKey
ALTER TABLE "Transaction" DROP CONSTRAINT "Transaction_categorySuggestedId_fkey";

-- DropForeignKey
ALTER TABLE "Transaction" DROP CONSTRAINT "Transaction_personId_fkey";

-- DropForeignKey
ALTER TABLE "Transaction" DROP CONSTRAINT "Transaction_userId_fkey";

-- DropIndex
ALTER TABLE "Account" DROP CONSTRAINT IF EXISTS "Account_userId_externalAccountId_key";
DROP INDEX IF EXISTS "Account_userId_externalAccountId_key";

-- DropIndex
DROP INDEX "FixedExpensePayment_fixedExpenseId_month_half_key";

-- DropIndex
DROP INDEX "Split_transactionId_personId_key";

-- AlterTable
ALTER TABLE "Account" DROP COLUMN "balanceCents",
DROP COLUMN "closedBillCents",
DROP COLUMN "closingDay",
DROP COLUMN "closingOffsetDays",
DROP COLUMN "creditLimitCents",
DROP COLUMN "dueDay",
DROP COLUMN "externalAccountId",
DROP COLUMN "isBenefitAccount",
DROP COLUMN "pluggyItemId",
DROP COLUMN "source",
DROP COLUMN "type";

-- AlterTable
ALTER TABLE "BudgetMonth" DROP COLUMN "benefitCents",
DROP COLUMN "firstHalfIncomeCents",
DROP COLUMN "fixedExpensesCents",
DROP COLUMN "savingsGoalCents";

-- AlterTable
ALTER TABLE "FixedExpense" DROP COLUMN "half";

-- AlterTable
ALTER TABLE "FixedExpensePayment" DROP COLUMN "half";

-- AlterTable
ALTER TABLE "Split" DROP COLUMN "transactionId",
DROP COLUMN "updatedAt",
ADD COLUMN     "chargeId" TEXT NOT NULL;

-- DropTable
DROP TABLE "AiUsage";

-- DropTable
DROP TABLE "CardHolderHint";

-- DropTable
DROP TABLE "Category";

-- DropTable
DROP TABLE "PluggyItem";

-- DropTable
DROP TABLE "Rule";

-- DropTable
DROP TABLE "Transaction";

-- DropEnum
DROP TYPE "AccountSource";

-- DropEnum
DROP TYPE "AccountType";

-- DropEnum
DROP TYPE "PluggyItemStatus";

-- DropEnum
DROP TYPE "TransactionKind";

-- DropEnum
DROP TYPE "TransactionStatus";

-- CreateTable
CREATE TABLE "Invoice" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "accountId" TEXT NOT NULL,
    "month" TEXT NOT NULL,
    "totalCents" INTEGER NOT NULL DEFAULT 0,
    "paidAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Invoice_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Charge" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "amountCents" INTEGER NOT NULL,
    "installmentTotal" INTEGER NOT NULL DEFAULT 1,
    "firstMonth" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Charge_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "Invoice_userId_month_idx" ON "Invoice"("userId", "month");

-- CreateIndex
CREATE UNIQUE INDEX "Invoice_accountId_month_key" ON "Invoice"("accountId", "month");

-- CreateIndex
CREATE INDEX "Charge_userId_firstMonth_idx" ON "Charge"("userId", "firstMonth");

-- CreateIndex
CREATE UNIQUE INDEX "FixedExpensePayment_fixedExpenseId_month_key" ON "FixedExpensePayment"("fixedExpenseId", "month");

-- CreateIndex
CREATE UNIQUE INDEX "Split_chargeId_personId_key" ON "Split"("chargeId", "personId");

-- AddForeignKey
ALTER TABLE "Invoice" ADD CONSTRAINT "Invoice_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Invoice" ADD CONSTRAINT "Invoice_accountId_fkey" FOREIGN KEY ("accountId") REFERENCES "Account"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Charge" ADD CONSTRAINT "Charge_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Split" ADD CONSTRAINT "Split_chargeId_fkey" FOREIGN KEY ("chargeId") REFERENCES "Charge"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Split" ADD CONSTRAINT "Split_personId_fkey" FOREIGN KEY ("personId") REFERENCES "Person"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- RLS (08-seguranca § 1), mesma função app_user_id() já criada.
ALTER TABLE "Invoice" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "Invoice" FORCE ROW LEVEL SECURITY;
CREATE POLICY user_isolation ON "Invoice"
  USING ("userId" = app_user_id()) WITH CHECK ("userId" = app_user_id());

ALTER TABLE "Charge" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "Charge" FORCE ROW LEVEL SECURITY;
CREATE POLICY user_isolation ON "Charge"
  USING ("userId" = app_user_id()) WITH CHECK ("userId" = app_user_id());

ALTER TABLE "Split" FORCE ROW LEVEL SECURITY;
ALTER TABLE "Account" FORCE ROW LEVEL SECURITY;
ALTER TABLE "FixedExpensePayment" FORCE ROW LEVEL SECURITY;
