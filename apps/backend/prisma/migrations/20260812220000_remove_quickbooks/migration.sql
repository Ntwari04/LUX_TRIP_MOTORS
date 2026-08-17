-- The QuickBooks Online sync integration has been fully retired (unused, sandbox-only, and
-- fully self-contained — no other feature read or wrote its data), so its table and sync-state
-- columns are dropped.

-- DropForeignKey
ALTER TABLE "quickbooks_connections" DROP CONSTRAINT IF EXISTS "quickbooks_connections_connectedByAdminId_fkey";

-- DropTable
DROP TABLE "quickbooks_connections";

-- AlterTable
ALTER TABLE "payments"
  DROP COLUMN "quickbooksSyncedAt",
  DROP COLUMN "quickbooksSalesReceiptId",
  DROP COLUMN "quickbooksSyncError";

-- AlterTable
ALTER TABLE "refunds"
  DROP COLUMN "quickbooksSyncedAt",
  DROP COLUMN "quickbooksRefundReceiptId",
  DROP COLUMN "quickbooksSyncError";
