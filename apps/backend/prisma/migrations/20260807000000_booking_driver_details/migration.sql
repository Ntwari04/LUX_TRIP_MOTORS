-- AlterTable: add nullable first so existing bookings can be backfilled before enforcing NOT NULL
ALTER TABLE "bookings" ADD COLUMN "driverFullName" TEXT;
ALTER TABLE "bookings" ADD COLUMN "driverPhone" TEXT;

-- Backfill existing bookings from the account that made them (the best available default for
-- historical rows, which predate the driver-details concept).
UPDATE "bookings" b
SET "driverFullName" = c."fullName",
    "driverPhone" = c."phone"
FROM "customers" c
WHERE b."customerId" = c.id;

ALTER TABLE "bookings" ALTER COLUMN "driverFullName" SET NOT NULL;
ALTER TABLE "bookings" ALTER COLUMN "driverPhone" SET NOT NULL;
