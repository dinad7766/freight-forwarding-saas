import { Module } from '@nestjs/common';
import { SmtpMailService } from './smtp-mail.service.js';

@Module({
  providers: [SmtpMailService],
  exports: [SmtpMailService],
})
export class MailModule {}
