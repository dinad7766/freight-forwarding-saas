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
import { CreateQuoteDto } from './dto/create-quote.dto.js';
import { CreateQuoteFromOfferDto } from './dto/create-quote-from-offer.dto.js';
import { UpdateQuoteStatusDto } from './dto/update-quote-status.dto.js';
import { QuotesService } from './quotes.service.js';

@Controller()
export class QuotesController {
  constructor(private readonly quotesService: QuotesService) {}

  @UseGuards(AuthGuard)
  @Get('api/staff/inquiries/:inquiryId/quotes')
  listForInquiry(
    @Req() request: AuthenticatedRequest,
    @Param('inquiryId', ParseUUIDPipe) inquiryId: string,
  ) {
    return this.quotesService.listForInquiry(
      this.getUser(request).tenant.id,
      inquiryId,
    );
  }

  @UseGuards(AuthGuard)
  @Post('api/staff/inquiries/:inquiryId/quotes')
  createForInquiry(
    @Req() request: AuthenticatedRequest,
    @Param('inquiryId', ParseUUIDPipe) inquiryId: string,
    @Body() quote: CreateQuoteDto,
  ) {
    return this.quotesService.createForInquiry(
      this.getUser(request).tenant.id,
      inquiryId,
      quote,
    );
  }

  @UseGuards(AuthGuard)
  @Post('api/staff/inquiries/:inquiryId/quotes/from-provider-offer')
  createFromProviderOffer(
    @Req() request: AuthenticatedRequest,
    @Param('inquiryId', ParseUUIDPipe) inquiryId: string,
    @Body() quote: CreateQuoteFromOfferDto,
  ) {
    return this.quotesService.createFromProviderOffer(
      this.getUser(request).tenant.id,
      inquiryId,
      quote,
    );
  }

  @UseGuards(AuthGuard)
  @Get('api/staff/quotes/:quoteId/email-preview')
  previewEmail(
    @Req() request: AuthenticatedRequest,
    @Param('quoteId', ParseUUIDPipe) quoteId: string,
  ) {
    return this.quotesService.previewEmail(
      this.getUser(request).tenant.id,
      quoteId,
    );
  }

  @UseGuards(AuthGuard)
  @Post('api/staff/quotes/:quoteId/send')
  sendByEmail(
    @Req() request: AuthenticatedRequest,
    @Param('quoteId', ParseUUIDPipe) quoteId: string,
  ) {
    return this.quotesService.sendByEmail(
      this.getUser(request).tenant.id,
      quoteId,
    );
  }

  @UseGuards(AuthGuard)
  @Post('api/staff/quotes/:quoteId/send-demo')
  markSentAsDemo(
    @Req() request: AuthenticatedRequest,
    @Param('quoteId', ParseUUIDPipe) quoteId: string,
  ) {
    return this.quotesService.markSentAsDemo(
      this.getUser(request).tenant.id,
      quoteId,
    );
  }

  @UseGuards(AuthGuard)
  @Patch('api/staff/quotes/:quoteId/status')
  updateStatus(
    @Req() request: AuthenticatedRequest,
    @Param('quoteId', ParseUUIDPipe) quoteId: string,
    @Body() body: UpdateQuoteStatusDto,
  ) {
    return this.quotesService.updateStatus(
      this.getUser(request).tenant.id,
      quoteId,
      body.status,
    );
  }

  private getUser(request: AuthenticatedRequest): AuthenticatedUser {
    if (!request.auth) {
      throw new UnauthorizedException('Sign in is required');
    }
    return request.auth;
  }
}
