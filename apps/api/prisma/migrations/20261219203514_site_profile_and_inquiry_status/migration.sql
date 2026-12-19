-- AlterEnum
-- This migration adds more than one value to an enum.
-- With PostgreSQL versions 11 and earlier, this is not possible
-- in a single migration. This can be worked around by creating
-- multiple migrations, each migration adding only one value to
-- the enum.


ALTER TYPE "InquiryStatus" ADD VALUE 'CONTACTED';
ALTER TYPE "InquiryStatus" ADD VALUE 'QUALIFIED';
ALTER TYPE "InquiryStatus" ADD VALUE 'QUOTED';
ALTER TYPE "InquiryStatus" ADD VALUE 'CLOSED';

-- CreateTable
CREATE TABLE "site_profiles" (
    "tenant_id" UUID NOT NULL,
    "draft_content" JSONB NOT NULL,
    "published_content" JSONB,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,
    "published_at" TIMESTAMPTZ(6),

    CONSTRAINT "site_profiles_pkey" PRIMARY KEY ("tenant_id")
);

-- AddForeignKey
ALTER TABLE "site_profiles" ADD CONSTRAINT "site_profiles_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "tenants"("id") ON DELETE CASCADE ON UPDATE CASCADE;
