CREATE TYPE "QuoteDeliveryMode" AS ENUM ('SMTP', 'DEMO');

ALTER TABLE "quotes"
ADD COLUMN "delivery_mode" "QuoteDeliveryMode";
