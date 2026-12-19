import type { QuoteCurrency } from '../generated/prisma/enums.js';

interface CustomerQuoteEmail {
  quoteId: string;
  customerName: string;
  currency: QuoteCurrency;
  validUntil: Date;
  terms: string | null;
  subtotal: string;
  taxTotal: string;
  total: string;
  lines: Array<{
    description: string;
    quantity: string;
    unit: string;
    unitPrice: string;
    lineTotal: string;
  }>;
  taxes: Array<{ label: string; rate: string; amount: string }>;
}

export function buildCustomerQuoteEmail(quote: CustomerQuoteEmail) {
  const lineItems = quote.lines.map(
    (line) =>
      `- ${line.description}: ${line.quantity} ${line.unit} x ${quote.currency} ${line.unitPrice} = ${quote.currency} ${line.lineTotal}`,
  );
  const taxLines = quote.taxes.map(
    (tax) => `- ${tax.label} (${tax.rate}%): ${quote.currency} ${tax.amount}`,
  );
  const validUntil = quote.validUntil.toISOString().slice(0, 10);
  const text = [
    `Dear ${quote.customerName},`,
    '',
    'Thank you for your freight inquiry. Here is your quote:',
    '',
    ...lineItems,
    '',
    `Subtotal: ${quote.currency} ${quote.subtotal}`,
    ...(taxLines.length > 0 ? ['Taxes:', ...taxLines] : []),
    `Total: ${quote.currency} ${quote.total}`,
    `Valid until: ${validUntil}`,
    ...(quote.terms ? ['', 'Terms:', quote.terms] : []),
    '',
    'Please reply to this email if you would like to proceed.',
    '',
    'Transbest India',
  ].join('\n');

  return {
    subject: `Freight quote ${quote.quoteId.slice(0, 8).toUpperCase()} from Transbest India`,
    text,
  };
}
