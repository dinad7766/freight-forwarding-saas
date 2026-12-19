-- AlterTable
ALTER TABLE "quotes" ADD COLUMN     "buy_cost" DECIMAL(16,2),
ADD COLUMN     "markup_percent" DECIMAL(7,4),
ADD COLUMN     "provider_offer_id" UUID;

-- CreateTable
CREATE TABLE "provider_offers" (
    "id" UUID NOT NULL,
    "tenant_id" UUID NOT NULL,
    "inquiry_id" UUID NOT NULL,
    "provider_name" VARCHAR(160) NOT NULL,
    "reference" VARCHAR(160),
    "currency" "QuoteCurrency" NOT NULL,
    "buy_total" DECIMAL(16,2) NOT NULL,
    "valid_until" DATE,
    "terms" VARCHAR(4000),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "provider_offers_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "provider_offers_tenant_id_inquiry_id_created_at_idx" ON "provider_offers"("tenant_id", "inquiry_id", "created_at");

-- CreateIndex
CREATE INDEX "quotes_tenant_id_provider_offer_id_idx" ON "quotes"("tenant_id", "provider_offer_id");

-- AddForeignKey
ALTER TABLE "quotes" ADD CONSTRAINT "quotes_provider_offer_id_fkey" FOREIGN KEY ("provider_offer_id") REFERENCES "provider_offers"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "provider_offers" ADD CONSTRAINT "provider_offers_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "tenants"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "provider_offers" ADD CONSTRAINT "provider_offers_inquiry_id_fkey" FOREIGN KEY ("inquiry_id") REFERENCES "inquiries"("id") ON DELETE CASCADE ON UPDATE CASCADE;
