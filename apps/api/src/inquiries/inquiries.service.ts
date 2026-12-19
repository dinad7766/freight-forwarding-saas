import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { CreateInquiryDto } from './dto/create-inquiry.dto.js';

@Injectable()
export class InquiriesService {
  constructor(private readonly prisma: PrismaService) {}

  async create(
    tenantSlug: string,
    inquiry: CreateInquiryDto,
  ): Promise<{ id: string; createdAt: Date }> {
    const tenant = await this.prisma.tenant.findUnique({
      where: { slug: tenantSlug },
      select: { id: true },
    });

    if (!tenant) {
      throw new NotFoundException('Tenant not found');
    }

    const created = await this.prisma.inquiry.create({
      data: {
        tenantId: tenant.id,
        name: inquiry.name,
        email: inquiry.email,
        company: inquiry.company || null,
        service: inquiry.service || null,
        message: inquiry.message,
      },
      select: { id: true, createdAt: true },
    });

    return created;
  }
}
