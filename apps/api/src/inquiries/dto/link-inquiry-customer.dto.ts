import { IsUUID } from 'class-validator';

export class LinkInquiryCustomerDto {
  @IsUUID()
  customerId!: string;
}
