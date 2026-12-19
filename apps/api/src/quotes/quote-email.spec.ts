import { describe, expect, it } from 'vitest';
import { buildCustomerQuoteEmail } from './quote-email.js';

describe('buildCustomerQuoteEmail', () => {
  it('includes customer pricing and excludes provider buy-side data', () => {
    const email = buildCustomerQuoteEmail({
      quoteId: 'quote-12345678',
      customerName: 'Test Customer',
      currency: 'USD',
      validUntil: new Date('2027-01-18T00:00:00.000Z'),
      terms: 'Subject to booking confirmation.',
      subtotal: '1150.00',
      taxTotal: '57.50',
      total: '1207.50',
      lines: [
        {
          description: 'Ocean freight',
          quantity: '1',
          unit: 'shipment',
          unitPrice: '1150.00',
          lineTotal: '1150.00',
        },
      ],
      taxes: [{ label: 'Service tax', rate: '5', amount: '57.50' }],
    });

    expect(email.subject).toContain('Transbest India');
    expect(email.text).toContain('Total: USD 1207.50');
    expect(email.text).not.toContain('Provider');
    expect(email.text).not.toContain('markup');
    expect(email.text).not.toContain('1000.00');
  });
});
