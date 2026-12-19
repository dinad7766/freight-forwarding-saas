import {
  Body,
  Controller,
  Get,
  Param,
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
import { SiteContentDto } from './dto/site-content.dto.js';
import { SiteService } from './site.service.js';

@Controller()
export class SiteController {
  constructor(private readonly siteService: SiteService) {}

  @Get('api/public/tenants/:tenantSlug/site')
  getPublicContent(
    @Param('tenantSlug') tenantSlug: string,
  ): Promise<SiteContentDto> {
    return this.siteService.getPublicContent(tenantSlug);
  }

  @UseGuards(AuthGuard)
  @Get('api/staff/site')
  getStaffProfile(
    @Req() request: AuthenticatedRequest,
  ): ReturnType<SiteService['getStaffProfile']> {
    return this.siteService.getStaffProfile(this.getUser(request));
  }

  @UseGuards(AuthGuard)
  @Patch('api/staff/site/draft')
  saveDraft(
    @Req() request: AuthenticatedRequest,
    @Body() content: SiteContentDto,
  ): ReturnType<SiteService['saveDraft']> {
    return this.siteService.saveDraft(this.getUser(request), content);
  }

  @UseGuards(AuthGuard)
  @Post('api/staff/site/publish')
  publishDraft(
    @Req() request: AuthenticatedRequest,
  ): ReturnType<SiteService['publishDraft']> {
    return this.siteService.publishDraft(this.getUser(request));
  }

  private getUser(request: AuthenticatedRequest): AuthenticatedUser {
    if (!request.auth) {
      throw new UnauthorizedException('Sign in is required');
    }
    return request.auth;
  }
}
