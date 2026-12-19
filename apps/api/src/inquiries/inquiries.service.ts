import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InquiryStatus } from '../generated/prisma/enums.js';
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

  listForTenant(tenantId: string) {
    return this.prisma.inquiry.findMany({
      where: { tenantId },
      orderBy: { createdAt: 'desc' },
      take: 100,
      select: {
        id: true,
        name: true,
        email: true,
        company: true,
        service: true,
        message: true,
        status: true,
        createdAt: true,
        customer: { select: { id: true, name: true } },
      },
    });
  }

  async updateStatus(
    tenantId: string,
    inquiryId: string,
    status: InquiryStatus,
  ) {
    const result = await this.prisma.inquiry.updateMany({
      where: { id: inquiryId, tenantId },
      data: { status },
    });
    if (result.count === 0) {
      throw new NotFoundException('Inquiry not found');
    }

    return this.prisma.inquiry.findFirstOrThrow({
      where: { id: inquiryId, tenantId },
      select: { id: true, status: true },
    });
  }

  async createCustomerFromInquiry(tenantId: string, inquiryId: string) {
    return this.prisma.$transaction(async (transaction) => {
      const inquiry = await transaction.inquiry.findFirst({
        where: { id: inquiryId, tenantId },
        select: {
          id: true,
          name: true,
          email: true,
          company: true,
          customer: {
            select: {
              id: true,
              name: true,
              contactName: true,
              email: true,
              createdAt: true,
            },
          },
        },
      });

      if (!inquiry) {
        throw new NotFoundException('Inquiry not found');
      }
      if (inquiry.customer) {
        return inquiry.customer;
      }

      const customer = await transaction.customer.create({
        data: {
          tenantId,
          name: inquiry.company ?? inquiry.name,
          contactName: inquiry.name,
          email: inquiry.email,
        },
        select: {
          id: true,
          name: true,
          contactName: true,
          email: true,
          createdAt: true,
        },
      });
      const linked = await transaction.inquiry.updateMany({
        where: { id: inquiryId, tenantId, customerId: null },
        data: { customerId: customer.id },
      });

      if (linked.count === 0) {
        throw new ConflictException(
          'Inquiry was linked to a customer by another request',
        );
      }
      return customer;
    });
  }

  async linkCustomer(
    tenantId: string,
    inquiryId: string,
    customerId: string,
  ) {
    return this.prisma.$transaction(async (transaction) => {
      const customer = await transaction.customer.findFirst({
        where: { id: customerId, tenantId },
        select: {
          id: true,
          name: true,
          contactName: true,
          email: true,
          createdAt: true,
        },
      });
      if (!customer) {
        throw new NotFoundException('Customer not found');
      }

      const linked = await transaction.inquiry.updateMany({
        where: { id: inquiryId, tenantId },
        data: { customerId },
      });
      if (linked.count === 0) {
        throw new NotFoundException('Inquiry not found');
      }
      return customer;
    });
  }
}
