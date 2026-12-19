import {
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
import { ShipmentsService } from './shipments.service.js';

@Controller()
export class ShipmentsController {
  constructor(private readonly shipmentsService: ShipmentsService) {}

  @UseGuards(AuthGuard)
  @Get('api/staff/shipments')
  listForTenant(@Req() request: AuthenticatedRequest) {
    return this.shipmentsService.listForTenant(this.getUser(request).tenant.id);
  }

  @UseGuards(AuthGuard)
  @Post('api/staff/quotes/:quoteId/shipment')
  createFromAcceptedQuote(
    @Req() request: AuthenticatedRequest,
    @Param('quoteId', ParseUUIDPipe) quoteId: string,
  ) {
    return this.shipmentsService.createFromAcceptedQuote(
      this.getUser(request).tenant.id,
      quoteId,
    );
  }

  private getUser(request: AuthenticatedRequest): AuthenticatedUser {
    if (!request.auth) {
      throw new UnauthorizedException('Sign in is required');
    }
    return request.auth;
  }
}
