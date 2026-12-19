import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { QuoteStatus } from '../generated/prisma/enums.js';
import { PrismaService } from '../prisma/prisma.service.js';

const SHIPMENT_SELECT = {
  id: true,
  createdAt: true,
  quote: {
    select: {
      id: true,
      currency: true,
      total: true,
      inquiry: {
        select: { id: true, name: true, company: true },
      },
      customer: {
        select: { id: true, name: true },
      },
    },
  },
} as const;

@Injectable()
export class ShipmentsService {
  constructor(private readonly prisma: PrismaService) {}

  async listForTenant(tenantId: string) {
    return this.prisma.shipment.findMany({
      where: { tenantId },
      orderBy: { createdAt: 'desc' },
      select: SHIPMENT_SELECT,
    });
  }

  async createFromAcceptedQuote(tenantId: string, quoteId: string) {
    return this.prisma.$transaction(async (transaction) => {
      const quote = await transaction.quote.findFirst({
        where: { id: quoteId, tenantId },
        select: { id: true, status: true },
      });
      if (!quote) {
        throw new NotFoundException('Quote not found');
      }
      if (quote.status !== QuoteStatus.ACCEPTED) {
        throw new BadRequestException(
          'Only accepted quotes can be converted into a shipment',
        );
      }

      return transaction.shipment.upsert({
        where: { quoteId },
        create: { tenantId, quoteId },
        update: {},
        select: SHIPMENT_SELECT,
      });
    });
  }
}
