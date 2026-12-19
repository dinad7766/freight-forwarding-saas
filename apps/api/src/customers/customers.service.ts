import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { CreateCustomerDto } from './dto/create-customer.dto.js';

const CUSTOMER_FIELDS = {
  id: true,
  name: true,
  contactName: true,
  email: true,
  createdAt: true,
} as const;

@Injectable()
export class CustomersService {
  constructor(private readonly prisma: PrismaService) {}

  listForTenant(tenantId: string) {
    return this.prisma.customer.findMany({
      where: { tenantId },
      orderBy: { name: 'asc' },
      take: 100,
      select: CUSTOMER_FIELDS,
    });
  }

  createForTenant(tenantId: string, customer: CreateCustomerDto) {
    return this.prisma.customer.create({
      data: {
        tenantId,
        name: customer.name,
        contactName: customer.contactName,
        email: customer.email,
      },
      select: CUSTOMER_FIELDS,
    });
  }
}
