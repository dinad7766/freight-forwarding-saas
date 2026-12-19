import {
  ForbiddenException,
  Injectable,
  InternalServerErrorException,
  NotFoundException,
} from '@nestjs/common';
import { plainToInstance } from 'class-transformer';
import { validateSync } from 'class-validator';
import { Prisma } from '../generated/prisma/client.js';
import { MembershipRole } from '../generated/prisma/enums.js';
import { PrismaService } from '../prisma/prisma.service.js';
import type { AuthenticatedUser } from '../auth/auth.types.js';
import { SiteContentDto } from './dto/site-content.dto.js';
import { siteContentToJson } from './site-content.js';

@Injectable()
export class SiteService {
  constructor(private readonly prisma: PrismaService) {}

  async getPublicContent(tenantSlug: string): Promise<SiteContentDto> {
    const tenant = await this.prisma.tenant.findUnique({
      where: { slug: tenantSlug },
      select: {
        siteProfile: { select: { publishedContent: true } },
      },
    });

    if (!tenant?.siteProfile?.publishedContent) {
      throw new NotFoundException('Published site content not found');
    }

    return this.parseContent(tenant.siteProfile.publishedContent);
  }

  async getStaffProfile(user: AuthenticatedUser) {
    this.assertCompanyAdmin(user);
    const profile = await this.prisma.siteProfile.findUnique({
      where: { tenantId: user.tenant.id },
    });
    if (!profile) {
      throw new NotFoundException('Site profile not found');
    }

    return {
      draftContent: this.parseContent(profile.draftContent),
      publishedAt: profile.publishedAt,
      isPublished: profile.publishedContent !== null,
    };
  }

  async saveDraft(
    user: AuthenticatedUser,
    content: SiteContentDto,
  ): Promise<{ draftContent: SiteContentDto; publishedAt: Date | null }> {
    this.assertCompanyAdmin(user);
    const profile = await this.prisma.siteProfile.upsert({
      where: { tenantId: user.tenant.id },
      update: { draftContent: siteContentToJson(content) },
      create: {
        tenantId: user.tenant.id,
        draftContent: siteContentToJson(content),
        publishedContent: Prisma.JsonNull,
      },
    });

    return {
      draftContent: this.parseContent(profile.draftContent),
      publishedAt: profile.publishedAt,
    };
  }

  async publishDraft(
    user: AuthenticatedUser,
  ): Promise<{ publishedAt: Date; content: SiteContentDto }> {
    this.assertCompanyAdmin(user);
    const profile = await this.prisma.siteProfile.findUnique({
      where: { tenantId: user.tenant.id },
    });
    if (!profile) {
      throw new NotFoundException('Site profile not found');
    }

    const content = this.parseContent(profile.draftContent);
    const publishedAt = new Date();
    const updated = await this.prisma.siteProfile.update({
      where: { tenantId: user.tenant.id },
      data: {
        publishedContent: siteContentToJson(content),
        publishedAt,
      },
    });

    return {
      publishedAt: updated.publishedAt ?? publishedAt,
      content,
    };
  }

  private assertCompanyAdmin(user: AuthenticatedUser): void {
    if (user.role !== MembershipRole.COMPANY_ADMIN) {
      throw new ForbiddenException('Company administrator access is required');
    }
  }

  private parseContent(value: Prisma.JsonValue): SiteContentDto {
    if (typeof value !== 'object' || value === null || Array.isArray(value)) {
      throw new InternalServerErrorException(
        'Stored site content is invalid; contact the platform administrator',
      );
    }
    const content = plainToInstance(SiteContentDto, value);
    if (
      validateSync(content, {
        whitelist: true,
        forbidNonWhitelisted: true,
      }).length > 0
    ) {
      throw new InternalServerErrorException(
        'Stored site content is invalid; contact the platform administrator',
      );
    }
    return content;
  }
}
