-- The explicit customer sign-in (phone + OTP) feature has been removed. Customers are now only
-- ever identified/created via booking (findOrCreateByPhone) — nothing issues or checks an OTP
-- anymore, so the otp_codes table and its enum are dropped.

-- DropForeignKey
ALTER TABLE "otp_codes" DROP CONSTRAINT IF EXISTS "otp_codes_customerId_fkey";

-- DropTable
DROP TABLE "otp_codes";

-- DropEnum
DROP TYPE "OtpPurpose";
