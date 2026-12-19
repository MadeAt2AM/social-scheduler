// social-scheduler: settings for "TikTok (via Buffer)" (see CUSTOMIZATIONS.md)
import {
  IsBoolean,
  IsOptional,
  IsString,
  MaxLength,
  Validate,
  ValidatorConstraint,
  ValidatorConstraintInterface,
  ValidationArguments,
} from 'class-validator';
import { JSONSchema } from 'class-validator-jsonschema';

@ValidatorConstraint({ name: 'tiktokBufferDisclosure', async: false })
class TikTokBufferDisclosure implements ValidatorConstraintInterface {
  validate(value: any, args: ValidationArguments) {
    const o = args.object as any;
    if (!value) return true;
    return !!(o.brand_organic_toggle || o.brand_content_toggle);
  }
  defaultMessage() {
    return 'You need to indicate if your content promotes yourself, a third party, or both';
  }
}

export class TikTokBufferDto {
  @IsOptional()
  @IsString()
  @MaxLength(90)
  @JSONSchema({ description: 'Title of a photo post (TikTok shows it above the caption).' })
  title?: string;

  @IsOptional()
  @IsBoolean()
  @JSONSchema({ description: 'Labels the post as AI-generated content.' })
  isAiGenerated?: boolean;

  @IsOptional()
  @IsBoolean()
  @Validate(TikTokBufferDisclosure)
  @JSONSchema({ description: 'Turns on the commercial content disclosure.' })
  disclose?: boolean;

  @IsOptional()
  @IsBoolean()
  @JSONSchema({ description: 'Promotes yourself or your own business ("Promotional content").' })
  brand_organic_toggle?: boolean;

  @IsOptional()
  @IsBoolean()
  @JSONSchema({ description: 'Paid partnership with a brand ("Paid partnership").' })
  brand_content_toggle?: boolean;
}
