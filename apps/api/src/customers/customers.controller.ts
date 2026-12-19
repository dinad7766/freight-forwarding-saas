import {
  Body,
  Controller,
  Get,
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
import { CreateCustomerDto } from './dto/create-customer.dto.js';
import { CustomersService } from './customers.service.js';

@Controller()
export class CustomersController {
  constructor(private readonly customersService: CustomersService) {}

  @UseGuards(AuthGuard)
  @Get('api/staff/customers')
  list(@Req() request: AuthenticatedRequest) {
    return this.customersService.listForTenant(this.getUser(request).tenant.id);
  }

  @UseGuards(AuthGuard)
  @Post('api/staff/customers')
  create(
    @Req() request: AuthenticatedRequest,
    @Body() customer: CreateCustomerDto,
  ) {
    return this.customersService.createForTenant(
      this.getUser(request).tenant.id,
      customer,
    );
  }

  private getUser(request: AuthenticatedRequest): AuthenticatedUser {
    if (!request.auth) {
      throw new UnauthorizedException('Sign in is required');
    }
    return request.auth;
  }
}
