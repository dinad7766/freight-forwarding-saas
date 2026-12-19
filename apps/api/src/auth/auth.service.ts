import {
  BadRequestException,
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { compare } from 'bcryptjs';
import { jwtVerify, SignJWT } from 'jose';
import { PrismaService } from '../prisma/prisma.service.js';
import { AuthenticatedUser } from './auth.types.js';
import { LoginDto } from './dto/login.dto.js';

const SESSION_ISSUER = 'freight-forwarding-saas';
const SESSION_AUDIENCE = 'staff-api';

@Injectable()
export class AuthService {
  constructor(private readonly prisma: PrismaService) {}

  async login(
    credentials: LoginDto,
  ): Promise<{ token: string; user: AuthenticatedUser }> {
    if (process.env.NODE_ENV === 'production') {
      throw new NotFoundException();
    }

    const user = await this.prisma.appUser.findUnique({
      where: { email: credentials.email.trim().toLowerCase() },
      include: { memberships: { include: { tenant: true } } },
    });

    if (
      !user?.isActive ||
      !(await compare(credentials.password, user.passwordHash))
    ) {
      throw new UnauthorizedException('Invalid email or password');
    }

    const memberships = credentials.tenantSlug
      ? user.memberships.filter(
          (membership) => membership.tenant.slug === credentials.tenantSlug,
        )
      : user.memberships;

    if (memberships.length !== 1) {
      throw new BadRequestException('Select one tenant membership to continue');
    }

    const membership = memberships[0];
    const userContext: AuthenticatedUser = {
      id: user.id,
      email: user.email,
      fullName: user.fullName,
      tenant: {
        id: membership.tenant.id,
        slug: membership.tenant.slug,
        displayName: membership.tenant.displayName,
      },
      role: membership.role,
    };

    const token = await new SignJWT({ tenantId: membership.tenantId })
      .setProtectedHeader({ alg: 'HS256' })
      .setSubject(user.id)
      .setIssuer(SESSION_ISSUER)
      .setAudience(SESSION_AUDIENCE)
      .setIssuedAt()
      .setExpirationTime('8h')
      .sign(this.getSecret());

    return { token, user: userContext };
  }

  async validateSession(token: string): Promise<AuthenticatedUser> {
    let subject: string | undefined;
    let tenantId: string | undefined;
    const secret = this.getSecret();

    try {
      const { payload } = await jwtVerify(token, secret, {
        issuer: SESSION_ISSUER,
        audience: SESSION_AUDIENCE,
        algorithms: ['HS256'],
      });
      subject = payload.sub;
      tenantId =
        typeof payload.tenantId === 'string' ? payload.tenantId : undefined;
    } catch {
      throw new UnauthorizedException('Invalid or expired session');
    }

    if (!subject || !tenantId) {
      throw new UnauthorizedException('Invalid or expired session');
    }

    const membership = await this.prisma.membership.findUnique({
      where: { userId_tenantId: { userId: subject, tenantId } },
      include: {
        user: {
          select: { id: true, email: true, fullName: true, isActive: true },
        },
        tenant: { select: { id: true, slug: true, displayName: true } },
      },
    });

    if (!membership?.user.isActive) {
      throw new UnauthorizedException(
        'Account is inactive or membership ended',
      );
    }

    return {
      id: membership.user.id,
      email: membership.user.email,
      fullName: membership.user.fullName,
      tenant: membership.tenant,
      role: membership.role,
    };
  }

  private getSecret(): Uint8Array {
    const value = process.env.AUTH_JWT_SECRET;
    if (!value || value.length < 32) {
      throw new Error('AUTH_JWT_SECRET must contain at least 32 characters');
    }
    return new TextEncoder().encode(value);
  }
}
