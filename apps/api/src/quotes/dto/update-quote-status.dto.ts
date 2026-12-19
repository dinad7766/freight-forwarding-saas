import { IsIn } from 'class-validator';
import { QuoteStatus } from '../../generated/prisma/enums.js';

export class UpdateQuoteStatusDto {
  @IsIn([QuoteStatus.SENT, QuoteStatus.ACCEPTED, QuoteStatus.DECLINED])
  status!: QuoteStatus;
}
