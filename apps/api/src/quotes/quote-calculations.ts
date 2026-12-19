import { Prisma } from '../generated/prisma/client.js';
import type {
  CreateQuoteLineDto,
  CreateQuoteTaxLineDto,
} from './dto/create-quote.dto.js';

export function calculateQuoteAmounts(
  lines: CreateQuoteLineDto[],
  taxes: CreateQuoteTaxLineDto[],
) {
  const lineTotals = lines.map((line) =>
    new Prisma.Decimal(line.quantity)
      .mul(line.unitPrice)
      .toDecimalPlaces(2, Prisma.Decimal.ROUND_HALF_UP),
  );
  const subtotal = lineTotals.reduce(
    (total, lineTotal) => total.add(lineTotal),
    new Prisma.Decimal(0),
  );
  const taxAmounts = taxes.map((tax) =>
    subtotal
      .mul(tax.rate)
      .div(100)
      .toDecimalPlaces(2, Prisma.Decimal.ROUND_HALF_UP),
  );
  const taxTotal = taxAmounts.reduce(
    (total, taxAmount) => total.add(taxAmount),
    new Prisma.Decimal(0),
  );

  return {
    lineTotals,
    subtotal,
    taxAmounts,
    taxTotal,
    total: subtotal.add(taxTotal),
  };
}

export function calculateMarkedUpPrice(
  buyTotal: string | number,
  markupPercent: string | number,
) {
  return new Prisma.Decimal(buyTotal)
    .mul(new Prisma.Decimal(100).add(markupPercent))
    .div(100)
    .toDecimalPlaces(2, Prisma.Decimal.ROUND_HALF_UP);
}
