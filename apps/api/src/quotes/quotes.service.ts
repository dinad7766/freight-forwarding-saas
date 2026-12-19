import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '../generated/prisma/client.js';
import { QuoteStatus } from '../generated/prisma/enums.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { CreateQuoteDto } from './dto/create-quote.dto.js';
import { calculateQuoteAmounts } from './quote-calculations.js';

const QUOTE_SELECT = {
  id: true,
  currency: true,
  status: true,
  validUntil: true,
  terms: true,
  subtotal: true,
  taxTotal: true,
  total: true,
  sentAt: true,
  decidedAt: true,
  createdAt: true,
  customer: { select: { id: true, name: true } },
  lines: {
    orderBy: { sortOrder: 'asc' as const },
    select: {
      id: true,
      description: true,
      quantity: true,
      unit: true,
      unitPrice: true,
      lineTotal: true,
    },
  },
  taxes: {
    orderBy: { sortOrder: 'asc' as const },
    select: { id: true, label: true, rate: true, amount: true },
  },
  shipment: {
    select: { id: true, createdAt: true },
  },
} as const;

@Injectable()
export class QuotesService {
  constructor(private readonly prisma: PrismaService) {}

  async listForInquiry(tenantId: string, inquiryId: string) {
    const inquiry = await this.prisma.inquiry.findFirst({
      where: { id: inquiryId, tenantId },
      select: { id: true },
    });
    if (!inquiry) {
      throw new NotFoundException('Inquiry not found');
    }

    return this.prisma.quote.findMany({
      where: { tenantId, inquiryId },
      orderBy: { createdAt: 'desc' },
      select: QUOTE_SELECT,
    });
  }

  async createForInquiry(
    tenantId: string,
    inquiryId: string,
    quote: CreateQuoteDto,
  ) {
    const inquiry = await this.prisma.inquiry.findFirst({
      where: { id: inquiryId, tenantId },
      select: { id: true, customerId: true },
    });
    if (!inquiry) {
      throw new NotFoundException('Inquiry not found');
    }
    if (!inquiry.customerId) {
      throw new BadRequestException(
        'Link this inquiry to a customer before creating a quote',
      );
    }

    const validUntil = this.getValidUntil(quote.validUntil);
    if (this.isExpired(validUntil)) {
      throw new BadRequestException('Quote validity must be a future date');
    }
    const amounts = calculateQuoteAmounts(quote.lines, quote.taxes ?? []);

    return this.prisma.quote.create({
      data: {
        tenantId,
        inquiryId,
        customerId: inquiry.customerId,
        currency: quote.currency,
        validUntil,
        terms: quote.terms?.trim() || null,
        subtotal: amounts.subtotal,
        taxTotal: amounts.taxTotal,
        total: amounts.total,
        lines: {
          create: quote.lines.map((line, index) => ({
            description: line.description.trim(),
            quantity: new Prisma.Decimal(line.quantity),
            unit: line.unit.trim(),
            unitPrice: new Prisma.Decimal(line.unitPrice),
            lineTotal: amounts.lineTotals[index],
            sortOrder: index,
          })),
        },
        taxes: {
          create: (quote.taxes ?? []).map((tax, index) => ({
            label: tax.label.trim(),
            rate: new Prisma.Decimal(tax.rate),
            amount: amounts.taxAmounts[index],
            sortOrder: index,
          })),
        },
      },
      select: QUOTE_SELECT,
    });
  }

  async updateStatus(
    tenantId: string,
    quoteId: string,
    status: QuoteStatus,
  ) {
    return this.prisma.$transaction(async (transaction) => {
      const quote = await transaction.quote.findFirst({
        where: { id: quoteId, tenantId },
        select: { ...QUOTE_SELECT, inquiryId: true },
      });
      if (!quote) {
        throw new NotFoundException('Quote not found');
      }
      if (quote.status === status) {
        return quote;
      }

      const isSending = quote.status === QuoteStatus.DRAFT &&
        status === QuoteStatus.SENT;
      const isDecision = quote.status === QuoteStatus.SENT &&
        (status === QuoteStatus.ACCEPTED || status === QuoteStatus.DECLINED);
      if (!isSending && !isDecision) {
        throw new BadRequestException('Invalid quote status transition');
      }
      if (isSending && this.isExpired(quote.validUntil)) {
        throw new BadRequestException('Cannot send an expired quote');
      }
      if (status === QuoteStatus.ACCEPTED && this.isExpired(quote.validUntil)) {
        throw new BadRequestException('Cannot accept an expired quote');
      }
      if (status === QuoteStatus.ACCEPTED) {
        const acceptedQuote = await transaction.quote.findFirst({
          where: {
            tenantId,
            inquiryId: quote.inquiryId,
            status: QuoteStatus.ACCEPTED,
            id: { not: quoteId },
          },
          select: { id: true },
        });
        if (acceptedQuote) {
          throw new ConflictException(
            'Another quote for this inquiry has already been accepted',
          );
        }
      }

      return transaction.quote.update({
        where: { id: quoteId },
        data: {
          status,
          sentAt: isSending ? new Date() : undefined,
          decidedAt: isDecision ? new Date() : undefined,
        },
        select: QUOTE_SELECT,
      });
    });
  }

  private getValidUntil(value?: string): Date {
    const date = value
      ? new Date(`${value.slice(0, 10)}T00:00:00.000Z`)
      : this.getDefaultValidUntil();
    if (
      Number.isNaN(date.getTime()) ||
      (value && date.toISOString().slice(0, 10) !== value.slice(0, 10))
    ) {
      throw new BadRequestException('Quote validity date is invalid');
    }
    return date;
  }

  private getDefaultValidUntil(): Date {
    const date = new Date();
    date.setUTCHours(0, 0, 0, 0);
    date.setUTCDate(date.getUTCDate() + 30);
    return date;
  }

  private isExpired(validUntil: Date): boolean {
    const today = new Date();
    today.setUTCHours(0, 0, 0, 0);
    return validUntil < today;
  }
}
