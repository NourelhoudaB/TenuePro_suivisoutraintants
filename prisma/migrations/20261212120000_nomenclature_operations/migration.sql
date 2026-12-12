-- CreateEnum
CREATE TYPE "DeliveryCondition" AS ENUM ('PACKED_READY', 'NEEDS_PACKAGING', 'NEEDS_FINITION', 'SEMI_FINISHED', 'INCOMPLETE_MISSING_PARTS');

-- AlterTable
ALTER TABLE "DeliveryRecord" ADD COLUMN     "consequenceApplied" TEXT,
ADD COLUMN     "deductionAmount" DOUBLE PRECISION NOT NULL DEFAULT 0,
ADD COLUMN     "isConditionCompliant" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN     "missingDetails" JSONB,
ADD COLUMN     "receivedCondition" "DeliveryCondition" NOT NULL DEFAULT 'PACKED_READY';

-- AlterTable
ALTER TABLE "ProductModel" ADD COLUMN     "defaultNomenclature" JSONB,
ADD COLUMN     "defaultOperations" JSONB;

-- AlterTable
ALTER TABLE "SubcontractOrder" ADD COLUMN     "assignedOperations" JSONB,
ADD COLUMN     "deliveryConditions" TEXT,
ADD COLUMN     "expectedDeliveryCondition" "DeliveryCondition" NOT NULL DEFAULT 'PACKED_READY',
ADD COLUMN     "nonComplianceConsequences" TEXT,
ADD COLUMN     "orderNomenclature" JSONB;
