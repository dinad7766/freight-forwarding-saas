import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module.js';
import { AuthGuard } from '../auth/auth.guard.js';
import { MailModule } from '../mail/mail.module.js';
import { QuotesController } from './quotes.controller.js';
import { QuotesService } from './quotes.service.js';

@Module({
  imports: [AuthModule, MailModule],
  controllers: [QuotesController],
  providers: [QuotesService, AuthGuard],
})
export class QuotesModule {}
