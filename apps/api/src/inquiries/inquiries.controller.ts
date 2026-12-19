import { Body, Controller, Param, Post } from '@nestjs/common';
import { CreateInquiryDto } from './dto/create-inquiry.dto.js';
import { InquiriesService } from './inquiries.service.js';

@Controller('api/public/tenants/:tenantSlug/inquiries')
export class InquiriesController {
  constructor(private readonly inquiriesService: InquiriesService) {}

  @Post()
  create(
    @Param('tenantSlug') tenantSlug: string,
    @Body() inquiry: CreateInquiryDto,
  ): Promise<{ id: string; createdAt: Date }> {
    return this.inquiriesService.create(tenantSlug, inquiry);
  }
}
