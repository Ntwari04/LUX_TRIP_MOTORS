-- AlterEnum: new payment purposes for the advance/remaining-balance split
ALTER TYPE "PaymentPurpose" ADD VALUE 'ADVANCE_PAYMENT';
ALTER TYPE "PaymentPurpose" ADD VALUE 'REMAINING_BALANCE';

-- CreateTable
CREATE TABLE "advance_payment_settings" (
    "id" TEXT NOT NULL DEFAULT 'singleton',
    "percent" DECIMAL(5,2) NOT NULL DEFAULT 30,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "advance_payment_settings_pkey" PRIMARY KEY ("id")
);

-- AlterTable: add nullable first so existing bookings can be backfilled before enforcing NOT NULL
ALTER TABLE "bookings" ADD COLUMN "advanceAmount" DECIMAL(12,2);
ALTER TABLE "bookings" ADD COLUMN "remainingBalanceAmount" DECIMAL(12,2);
ALTER TABLE "bookings" ADD COLUMN "remainingBalanceCollectedAt" TIMESTAMP(3);
ALTER TABLE "bookings" ADD COLUMN "remainingBalanceCollectedByAdminId" TEXT;

-- Backfill existing bookings (created under the old full-payment-online model, which predates the
-- advance/remaining-balance split): treat the whole total as already collected online, with nothing
-- outstanding at pickup.
UPDATE "bookings"
SET "advanceAmount" = "totalAmount",
    "remainingBalanceAmount" = 0,
    "remainingBalanceCollectedAt" = "createdAt"
WHERE "advanceAmount" IS NULL;

ALTER TABLE "bookings" ALTER COLUMN "advanceAmount" SET NOT NULL;
ALTER TABLE "bookings" ALTER COLUMN "remainingBalanceAmount" SET NOT NULL;

-- AddForeignKey
ALTER TABLE "bookings" ADD CONSTRAINT "bookings_remainingBalanceCollectedByAdminId_fkey" FOREIGN KEY ("remainingBalanceCollectedByAdminId") REFERENCES "admin_users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
