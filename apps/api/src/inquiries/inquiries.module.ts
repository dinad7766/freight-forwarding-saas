import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module.js';
import { AuthGuard } from '../auth/auth.guard.js';
import { InquiriesController } from './inquiries.controller.js';
import { InquiriesService } from './inquiries.service.js';

@Module({
  imports: [AuthModule],
  controllers: [InquiriesController],
  providers: [InquiriesService, AuthGuard],
})
export class InquiriesModule {}
