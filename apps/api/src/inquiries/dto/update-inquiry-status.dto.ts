import { IsEnum } from 'class-validator';
import { InquiryStatus } from '../../generated/prisma/enums.js';

export class UpdateInquiryStatusDto {
  @IsEnum(InquiryStatus)
  status!: InquiryStatus;
}
