import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { CreateProviderOfferDto } from './dto/create-provider-offer.dto.js';

const PROVIDER_OFFER_SELECT = {
  id: true,
  providerName: true,
  reference: true,
  currency: true,
  buyTotal: true,
  validUntil: true,
  terms: true,
  createdAt: true,
} as const;

@Injectable()
export class ProviderOffersService {
  constructor(private readonly prisma: PrismaService) {}

  async listForInquiry(tenantId: string, inquiryId: string) {
    const inquiry = await this.prisma.inquiry.findFirst({
      where: { id: inquiryId, tenantId },
      select: { id: true },
    });
    if (!inquiry) {
      throw new NotFoundException('Inquiry not found');
    }

    return this.prisma.providerOffer.findMany({
      where: { tenantId, inquiryId },
      orderBy: { createdAt: 'desc' },
      select: PROVIDER_OFFER_SELECT,
    });
  }

  async createForInquiry(
    tenantId: string,
    inquiryId: string,
    offer: CreateProviderOfferDto,
  ) {
    const inquiry = await this.prisma.inquiry.findFirst({
      where: { id: inquiryId, tenantId },
      select: { id: true },
    });
    if (!inquiry) {
      throw new NotFoundException('Inquiry not found');
    }

    return this.prisma.providerOffer.create({
      data: {
        tenantId,
        inquiryId,
        providerName: offer.providerName.trim(),
        reference: offer.reference?.trim() || null,
        currency: offer.currency,
        buyTotal: offer.buyTotal,
        validUntil: this.parseDate(offer.validUntil),
        terms: offer.terms?.trim() || null,
      },
      select: PROVIDER_OFFER_SELECT,
    });
  }

  private parseDate(value?: string): Date | null {
    if (!value) {
      return null;
    }
    const dateString = value.slice(0, 10);
    const date = new Date(`${dateString}T00:00:00.000Z`);
    if (
      Number.isNaN(date.getTime()) ||
      date.toISOString().slice(0, 10) !== dateString
    ) {
      throw new BadRequestException('Provider offer validity date is invalid');
    }
    return date;
  }
}
