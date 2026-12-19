import { describe, expect, it } from 'vitest';
import {
  calculateMarkedUpPrice,
  calculateQuoteAmounts,
} from './quote-calculations.js';

describe('calculateQuoteAmounts', () => {
  it('calculates line rounding and non-compounding tax amounts exactly', () => {
    const amounts = calculateQuoteAmounts(
      [{ description: 'Freight', quantity: 2.5, unit: 'shipment', unitPrice: 100.55 }],
      [
        { label: 'Tax A', rate: 5 },
        { label: 'Tax B', rate: 2.5 },
      ],
    );

    expect(amounts.lineTotals[0].toFixed(2)).toBe('251.38');
    expect(amounts.subtotal.toFixed(2)).toBe('251.38');
    expect(amounts.taxAmounts.map((amount) => amount.toFixed(2))).toEqual([
      '12.57',
      '6.28',
    ]);
    expect(amounts.taxTotal.toFixed(2)).toBe('18.85');
    expect(amounts.total.toFixed(2)).toBe('270.23');
  });

  describe('calculateMarkedUpPrice', () => {
    it('applies a percentage markup to the provider buy cost with currency rounding', () => {
      expect(calculateMarkedUpPrice('100.01', 12.5).toFixed(2)).toBe('112.51');
      expect(calculateMarkedUpPrice('100.00', 0).toFixed(2)).toBe('100.00');
    });
  });

  it('uses the line subtotal as the total when no tax lines are provided', () => {
    const amounts = calculateQuoteAmounts(
      [{ description: 'Freight', quantity: 1, unit: 'shipment', unitPrice: 0 }],
      [],
    );

    expect(amounts.taxTotal.toFixed(2)).toBe('0.00');
    expect(amounts.total.toFixed(2)).toBe('0.00');
  });
});
