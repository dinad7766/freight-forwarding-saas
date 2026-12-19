import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Req,
  UnauthorizedException,
  UseGuards,
} from '@nestjs/common';
import { AuthGuard } from '../auth/auth.guard.js';
import type {
  AuthenticatedRequest,
  AuthenticatedUser,
} from '../auth/auth.types.js';
import { CreateInquiryDto } from './dto/create-inquiry.dto.js';
import { LinkInquiryCustomerDto } from './dto/link-inquiry-customer.dto.js';
import { UpdateInquiryStatusDto } from './dto/update-inquiry-status.dto.js';
import { InquiriesService } from './inquiries.service.js';

@Controller()
export class InquiriesController {
  constructor(private readonly inquiriesService: InquiriesService) {}

  @Post('api/public/tenants/:tenantSlug/inquiries')
  create(
    @Param('tenantSlug') tenantSlug: string,
    @Body() inquiry: CreateInquiryDto,
  ): Promise<{ id: string; createdAt: Date }> {
    return this.inquiriesService.create(tenantSlug, inquiry);
  }

  @UseGuards(AuthGuard)
  @Get('api/staff/inquiries')
  list(@Req() request: AuthenticatedRequest) {
    return this.inquiriesService.listForTenant(this.getUser(request).tenant.id);
  }

  @UseGuards(AuthGuard)
  @Patch('api/staff/inquiries/:inquiryId/status')
  updateStatus(
    @Req() request: AuthenticatedRequest,
    @Param('inquiryId', ParseUUIDPipe) inquiryId: string,
    @Body() body: UpdateInquiryStatusDto,
  ) {
    return this.inquiriesService.updateStatus(
      this.getUser(request).tenant.id,
      inquiryId,
      body.status,
    );
  }

  @UseGuards(AuthGuard)
  @Post('api/staff/inquiries/:inquiryId/customer')
  createCustomerFromInquiry(
    @Req() request: AuthenticatedRequest,
    @Param('inquiryId', ParseUUIDPipe) inquiryId: string,
  ) {
    return this.inquiriesService.createCustomerFromInquiry(
      this.getUser(request).tenant.id,
      inquiryId,
    );
  }

  @UseGuards(AuthGuard)
  @Patch('api/staff/inquiries/:inquiryId/customer')
  linkCustomer(
    @Req() request: AuthenticatedRequest,
    @Param('inquiryId', ParseUUIDPipe) inquiryId: string,
    @Body() body: LinkInquiryCustomerDto,
  ) {
    return this.inquiriesService.linkCustomer(
      this.getUser(request).tenant.id,
      inquiryId,
      body.customerId,
    );
  }

  private getUser(request: AuthenticatedRequest): AuthenticatedUser {
    if (!request.auth) {
      throw new UnauthorizedException('Sign in is required');
    }
    return request.auth;
  }
}
