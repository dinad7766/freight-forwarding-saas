import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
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
import { CreateProviderOfferDto } from './dto/create-provider-offer.dto.js';
import { ProviderOffersService } from './provider-offers.service.js';

@Controller()
export class ProviderOffersController {
  constructor(private readonly providerOffersService: ProviderOffersService) {}

  @UseGuards(AuthGuard)
  @Get('api/staff/inquiries/:inquiryId/provider-offers')
  listForInquiry(
    @Req() request: AuthenticatedRequest,
    @Param('inquiryId', ParseUUIDPipe) inquiryId: string,
  ) {
    return this.providerOffersService.listForInquiry(
      this.getUser(request).tenant.id,
      inquiryId,
    );
  }

  @UseGuards(AuthGuard)
  @Post('api/staff/inquiries/:inquiryId/provider-offers')
  createForInquiry(
    @Req() request: AuthenticatedRequest,
    @Param('inquiryId', ParseUUIDPipe) inquiryId: string,
    @Body() offer: CreateProviderOfferDto,
  ) {
    return this.providerOffersService.createForInquiry(
      this.getUser(request).tenant.id,
      inquiryId,
      offer,
    );
  }

  private getUser(request: AuthenticatedRequest): AuthenticatedUser {
    if (!request.auth) {
      throw new UnauthorizedException('Sign in is required');
    }
    return request.auth;
  }
}
