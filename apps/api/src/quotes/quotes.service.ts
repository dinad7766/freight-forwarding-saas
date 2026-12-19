import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '../generated/prisma/client.js';
import {
  QuoteDeliveryMode,
  QuoteStatus,
} from '../generated/prisma/enums.js';
import { SmtpMailService } from '../mail/smtp-mail.service.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { CreateQuoteDto } from './dto/create-quote.dto.js';
import { CreateQuoteFromOfferDto } from './dto/create-quote-from-offer.dto.js';
import { buildCustomerQuoteEmail } from './quote-email.js';
import {
  calculateMarkedUpPrice,
  calculateQuoteAmounts,
} from './quote-calculations.js';

const QUOTE_SELECT = {
  id: true,
  currency: true,
  status: true,
  deliveryMode: true,
  validUntil: true,
  terms: true,
  subtotal: true,
  taxTotal: true,
  total: true,
  buyCost: true,
  markupPercent: true,
  providerOffer: {
    select: {
      id: true,
      providerName: true,
      reference: true,
      currency: true,
      buyTotal: true,
      validUntil: true,
    },
  },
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

const SEND_QUOTE_SELECT = {
  ...QUOTE_SELECT,
  customer: {
    select: { id: true, name: true, contactName: true, email: true },
  },
} as const;

type QuoteWithEmailDetails = Prisma.QuoteGetPayload<{
  select: typeof SEND_QUOTE_SELECT;
}>;

@Injectable()
export class QuotesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly smtpMailService: SmtpMailService,
  ) {}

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

  async createFromProviderOffer(
    tenantId: string,
    inquiryId: string,
    quote: CreateQuoteFromOfferDto,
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

    const offer = await this.prisma.providerOffer.findFirst({
      where: { id: quote.providerOfferId, tenantId, inquiryId },
      select: {
        id: true,
        currency: true,
        buyTotal: true,
        validUntil: true,
      },
    });
    if (!offer) {
      throw new NotFoundException('Provider offer not found');
    }
    if (offer.validUntil && this.isExpired(offer.validUntil)) {
      throw new BadRequestException(
        'Cannot create a customer quote from an expired provider offer',
      );
    }

    const validUntil = this.getOfferQuoteValidUntil(
      quote.validUntil,
      offer.validUntil,
    );
    if (this.isExpired(validUntil)) {
      throw new BadRequestException('Quote validity must be a future date');
    }
    const buyCost = new Prisma.Decimal(offer.buyTotal);
    const markupPercent = new Prisma.Decimal(quote.markupPercent);
    const sellPrice = calculateMarkedUpPrice(
      buyCost.toString(),
      quote.markupPercent,
    );
    if (sellPrice.greaterThan('999999999999.99')) {
      throw new BadRequestException('Marked-up price exceeds the quote limit');
    }

    const taxes = quote.taxes ?? [];
    const taxAmounts = taxes.map((tax) =>
      sellPrice
        .mul(tax.rate)
        .div(100)
        .toDecimalPlaces(2, Prisma.Decimal.ROUND_HALF_UP),
    );
    const taxTotal = taxAmounts.reduce(
      (total, taxAmount) => total.add(taxAmount),
      new Prisma.Decimal(0),
    );

    return this.prisma.quote.create({
      data: {
        tenantId,
        inquiryId,
        customerId: inquiry.customerId,
        providerOfferId: offer.id,
        buyCost,
        markupPercent,
        currency: offer.currency,
        validUntil,
        terms: quote.terms?.trim() || null,
        subtotal: sellPrice,
        taxTotal,
        total: sellPrice.add(taxTotal),
        lines: {
          create: {
            description: quote.description.trim(),
            quantity: new Prisma.Decimal(1),
            unit: 'shipment',
            unitPrice: sellPrice,
            lineTotal: sellPrice,
            sortOrder: 0,
          },
        },
        taxes: {
          create: taxes.map((tax, index) => ({
            label: tax.label.trim(),
            rate: new Prisma.Decimal(tax.rate),
            amount: taxAmounts[index],
            sortOrder: index,
          })),
        },
      },
      select: QUOTE_SELECT,
    });
  }

  async sendByEmail(tenantId: string, quoteId: string) {
    return this.prisma.$transaction(
      async (transaction) => {
        const locked = await transaction.$queryRaw<Array<{ id: string }>>`
          SELECT "id" FROM "quotes"
          WHERE "id" = ${quoteId} AND "tenant_id" = ${tenantId}
          FOR UPDATE
        `;
        if (locked.length === 0) {
          throw new NotFoundException('Quote not found');
        }

        const quote = await transaction.quote.findFirst({
          where: { id: quoteId, tenantId },
          select: SEND_QUOTE_SELECT,
        });
        if (!quote) {
          throw new NotFoundException('Quote not found');
        }
        const wasMarkedSentForDemo =
          quote.deliveryMode === QuoteDeliveryMode.DEMO &&
          (quote.status === QuoteStatus.SENT ||
            quote.status === QuoteStatus.ACCEPTED);
        if (
          (quote.status === QuoteStatus.SENT ||
            quote.status === QuoteStatus.ACCEPTED) &&
          quote.deliveryMode !== QuoteDeliveryMode.DEMO
        ) {
          return transaction.quote.findFirstOrThrow({
            where: { id: quoteId, tenantId },
            select: QUOTE_SELECT,
          });
        }
        if (quote.status !== QuoteStatus.DRAFT && !wasMarkedSentForDemo) {
          throw new BadRequestException(
            'Only draft or demo-sent quotes can be emailed',
          );
        }
        if (this.isExpired(quote.validUntil)) {
          throw new BadRequestException('Cannot send an expired quote');
        }

        await this.smtpMailService.send(this.buildCustomerEmail(quote));

        return transaction.quote.update({
          where: { id: quoteId },
          data: {
            status:
              quote.status === QuoteStatus.DRAFT
                ? QuoteStatus.SENT
                : quote.status,
            deliveryMode: QuoteDeliveryMode.SMTP,
            sentAt: new Date(),
          },
          select: QUOTE_SELECT,
        });
      },
      { timeout: 30000 },
    );
  }

  async previewEmail(tenantId: string, quoteId: string) {
    const quote = await this.prisma.quote.findFirst({
      where: { id: quoteId, tenantId },
      select: SEND_QUOTE_SELECT,
    });
    if (!quote) {
      throw new NotFoundException('Quote not found');
    }
    if (
      quote.status !== QuoteStatus.DRAFT &&
      quote.status !== QuoteStatus.SENT &&
      quote.status !== QuoteStatus.ACCEPTED
    ) {
      throw new BadRequestException(
        'Only draft, sent, or accepted quotes can be previewed',
      );
    }
    if (
      quote.status === QuoteStatus.DRAFT &&
      this.isExpired(quote.validUntil)
    ) {
      throw new BadRequestException('Cannot preview an expired quote');
    }

    return {
      ...this.buildCustomerEmail(quote),
      smtpConfigured: this.smtpMailService.isConfigured(),
    };
  }

  async markSentAsDemo(tenantId: string, quoteId: string) {
    return this.prisma.$transaction(async (transaction) => {
      const locked = await transaction.$queryRaw<Array<{ id: string }>>`
        SELECT "id" FROM "quotes"
        WHERE "id" = ${quoteId} AND "tenant_id" = ${tenantId}
        FOR UPDATE
      `;
      if (locked.length === 0) {
        throw new NotFoundException('Quote not found');
      }

      const quote = await transaction.quote.findFirst({
        where: { id: quoteId, tenantId },
        select: QUOTE_SELECT,
      });
      if (!quote) {
        throw new NotFoundException('Quote not found');
      }
      if (quote.status === QuoteStatus.SENT) {
        return quote;
      }
      if (quote.status !== QuoteStatus.DRAFT) {
        throw new BadRequestException('Only draft quotes can be marked sent');
      }
      if (this.isExpired(quote.validUntil)) {
        throw new BadRequestException('Cannot send an expired quote');
      }

      return transaction.quote.update({
        where: { id: quoteId },
        data: {
          status: QuoteStatus.SENT,
          deliveryMode: QuoteDeliveryMode.DEMO,
          sentAt: new Date(),
        },
        select: QUOTE_SELECT,
      });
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

      const isDecision = quote.status === QuoteStatus.SENT &&
        (status === QuoteStatus.ACCEPTED || status === QuoteStatus.DECLINED);
      if (!isDecision) {
        throw new BadRequestException('Invalid quote status transition');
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
          decidedAt: new Date(),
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

  private getOfferQuoteValidUntil(
    requestedValue: string | undefined,
    providerValidUntil: Date | null,
  ): Date {
    const requested = this.getValidUntil(requestedValue);
    if (!providerValidUntil || requested <= providerValidUntil) {
      return requested;
    }
    if (requestedValue) {
      throw new BadRequestException(
        'Customer quote validity cannot exceed the provider offer validity',
      );
    }
    return providerValidUntil;
  }

  private isExpired(validUntil: Date): boolean {
    const today = new Date();
    today.setUTCHours(0, 0, 0, 0);
    return validUntil < today;
  }

  private buildCustomerEmail(quote: QuoteWithEmailDetails) {
    return {
      to: quote.customer.email,
      ...buildCustomerQuoteEmail({
        quoteId: quote.id,
        customerName: quote.customer.contactName || quote.customer.name,
        currency: quote.currency,
        validUntil: quote.validUntil,
        terms: quote.terms,
        subtotal: quote.subtotal.toString(),
        taxTotal: quote.taxTotal.toString(),
        total: quote.total.toString(),
        lines: quote.lines.map((line) => ({
          description: line.description,
          quantity: line.quantity.toString(),
          unit: line.unit,
          unitPrice: line.unitPrice.toString(),
          lineTotal: line.lineTotal.toString(),
        })),
        taxes: quote.taxes.map((tax) => ({
          label: tax.label,
          rate: tax.rate.toString(),
          amount: tax.amount.toString(),
        })),
      }),
    };
  }
}
