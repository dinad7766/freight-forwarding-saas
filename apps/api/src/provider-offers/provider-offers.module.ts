import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module.js';
import { AuthGuard } from '../auth/auth.guard.js';
import { ProviderOffersController } from './provider-offers.controller.js';
import { ProviderOffersService } from './provider-offers.service.js';

@Module({
  imports: [AuthModule],
  controllers: [ProviderOffersController],
  providers: [ProviderOffersService, AuthGuard],
})
export class ProviderOffersModule {}
