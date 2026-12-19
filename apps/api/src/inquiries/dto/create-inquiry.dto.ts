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
  @IsIn(['FCL', 'LCL', 'Ocean freight'])
  service?: string;

  @IsNotEmpty()
  @MaxLength(4000)
  message!: string;
}
