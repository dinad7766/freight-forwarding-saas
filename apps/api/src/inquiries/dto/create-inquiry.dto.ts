import { Transform } from 'class-transformer';
import {
  IsEmail,
  IsIn,
  IsNotEmpty,
  IsOptional,
  MaxLength,
} from 'class-validator';

export class CreateInquiryDto {
  @IsNotEmpty()
  @MaxLength(120)
  name!: string;

  @IsEmail()
  @MaxLength(254)
  email!: string;

  @IsOptional()
  @MaxLength(160)
  company?: string;

  @IsOptional()
  @Transform(({ value }) => (value === '' ? undefined : value))
  @IsIn(['FCL', 'LCL', 'Ocean freight'])
  service?: string;

  @IsNotEmpty()
  @MaxLength(4000)
  message!: string;
}
