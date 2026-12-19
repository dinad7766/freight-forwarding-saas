import {
  IsDateString,
  IsEnum,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
} from 'class-validator';
import { QuoteCurrency } from '../../generated/prisma/enums.js';

export class CreateProviderOfferDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(160)
  providerName!: string;

  @IsOptional()
  @IsString()
  @MaxLength(160)
  reference?: string;

  @IsEnum(QuoteCurrency)
  currency!: QuoteCurrency;

  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0.01)
  @Max(999999999999.99)
  buyTotal!: number;

  @IsOptional()
  @IsDateString()
  validUntil?: string;

  @IsOptional()
  @IsString()
  @MaxLength(4000)
  terms?: string;
}
