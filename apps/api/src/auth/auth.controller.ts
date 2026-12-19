import {
  Controller,
  Body,
  Get,
  Post,
  Req,
  Res,
  UnauthorizedException,
  UseGuards,
} from '@nestjs/common';
import type { Response } from 'express';
import { AuthGuard } from './auth.guard.js';
import { AuthService } from './auth.service.js';
import type { AuthenticatedRequest, AuthenticatedUser } from './auth.types.js';
import { LoginDto } from './dto/login.dto.js';

const SESSION_COOKIE = 'freight_session';
const SESSION_DURATION_MS = 8 * 60 * 60 * 1000;

@Controller()
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Post('api/auth/dev/login')
  async login(
    @Body() credentials: LoginDto,
    @Res({ passthrough: true }) response: Response,
  ): Promise<{ user: AuthenticatedUser }> {
    const session = await this.authService.login(credentials);
    response.cookie(SESSION_COOKIE, session.token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/',
      maxAge: SESSION_DURATION_MS,
    });
    return { user: session.user };
  }

  @Post('api/auth/logout')
  logout(@Res({ passthrough: true }) response: Response): { status: string } {
    response.clearCookie(SESSION_COOKIE, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/',
    });
    return { status: 'signed_out' };
  }

  @UseGuards(AuthGuard)
  @Get('api/staff/me')
  currentUser(@Req() request: AuthenticatedRequest): AuthenticatedUser {
    if (!request.auth) {
      throw new UnauthorizedException('Sign in is required');
    }
    return request.auth;
  }
}
