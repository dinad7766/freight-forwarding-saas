import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayMinSize,
  IsArray,
  IsEmail,
  IsNotEmpty,
  IsString,
  MaxLength,
  ValidateIf,
  ValidateNested,
} from 'class-validator';

export class SiteServiceCardDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(40)
  label!: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  title!: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(500)
  description!: string;
}

export class SiteContentDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(120)
  companyName!: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(120)
  brandSubtitle!: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(120)
  heroEyebrow!: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  heroLineOne!: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  heroLineTwo!: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(80)
  heroHighlight!: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(600)
  heroDescription!: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(120)
  approachEyebrow!: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(180)
  approachTitle!: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(600)
  approachDescription!: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(120)
  inquiryEyebrow!: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(180)
  inquiryTitle!: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(600)
  inquiryDescription!: string;

  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(6)
  @ValidateNested({ each: true })
  @Type(() => SiteServiceCardDto)
  services!: SiteServiceCardDto[];

  @IsString()
  @MaxLength(254)
  @ValidateIf((_object, value: unknown) => value !== '')
  @IsEmail()
  contactEmail!: string;

  @IsString()
  @MaxLength(40)
  contactPhone!: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(240)
  footerNote!: string;
}
