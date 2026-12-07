import { IsString, IsOptional, IsBoolean, IsInt, IsArray } from 'class-validator';

export class CreateInsurerMedicalQuestionDto {
  @IsString()
  gInsurerId: string;

  @IsOptional()
  @IsString()
  gQuestionId?: string;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  gQuestionIds?: string[];

  @IsString()
  insurerQuestionCode: string;

  @IsOptional()
  @IsString()
  insurerQuestionText?: string;

  @IsOptional()
  @IsBoolean()
  isMandatory?: boolean;

  @IsOptional()
  @IsBoolean()
  isRepeatable?: boolean;

  @IsOptional()
  validation?: any;

  @IsOptional()
  config?: any;

  @IsOptional()
  @IsString()
  version?: string;

  @IsOptional()
  @IsBoolean()
  isActive?: boolean;

  // Product mapping fields
  @IsOptional()
  @IsString()
  gProductId?: string;

  @IsOptional()
  @IsString()
  gSubProductId?: string;

  @IsOptional()
  @IsString()
  iPlanVariantId?: string;

  @IsOptional()
  @IsString()
  scopeKey?: string;

  @IsOptional()
  @IsInt()
  sortOrder?: number;

  @IsOptional()
  applicabilityRule?: any;
}

export class UpdateInsurerMedicalQuestionDto {
  @IsString()
  id: string;

  @IsOptional()
  @IsString()
  gInsurerId?: string;

  @IsOptional()
  @IsString()
  gQuestionId?: string;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  gQuestionIds?: string[];

  @IsOptional()
  @IsString()
  insurerQuestionCode?: string;

  @IsOptional()
  @IsString()
  insurerQuestionText?: string;

  @IsOptional()
  @IsBoolean()
  isMandatory?: boolean;

  @IsOptional()
  @IsBoolean()
  isRepeatable?: boolean;

  @IsOptional()
  validation?: any;

  @IsOptional()
  config?: any;

  @IsOptional()
  @IsString()
  version?: string;

  @IsOptional()
  @IsBoolean()
  isActive?: boolean;

  @IsOptional()
  @IsString()
  gProductId?: string;

  @IsOptional()
  @IsString()
  gSubProductId?: string;

  @IsOptional()
  @IsString()
  iPlanVariantId?: string;

  @IsOptional()
  @IsString()
  scopeKey?: string;

  @IsOptional()
  @IsInt()
  sortOrder?: number;
}

export class ListInsurerMedicalQuestionsDto {
  @IsOptional()
  page?: number;

  @IsOptional()
  limit?: number;

  @IsOptional()
  @IsString()
  gInsurerId?: string;

  @IsOptional()
  @IsString()
  gQuestionId?: string;

  @IsOptional()
  @IsString()
  baseKvsId?: string;

  @IsOptional()
  @IsString()
  gProductId?: string;

  @IsOptional()
  @IsString()
  gSubProductId?: string;

  @IsOptional()
  @IsString()
  scopeKey?: string;

  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}

export class LookupInsurerMedicalQuestionDto {
  @IsOptional()
  @IsString()
  gInsurerId?: string;

  @IsOptional()
  @IsString()
  gQuestionId?: string;

  @IsOptional()
  @IsString()
  baseKvsId?: string;

  @IsOptional()
  @IsString()
  gProductId?: string;

  @IsOptional()
  @IsString()
  gSubProductId?: string;

  @IsOptional()
  @IsString()
  iPlanVariantId?: string;

  @IsOptional()
  @IsString()
  scopeKey?: string;

  @IsOptional()
  @IsString()
  iQuestionId?: string;

  @IsOptional()
  @IsString()
  insurerQuestionCode?: string;

  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}

export class LookupInsurerMedicalOptionDto {
  @IsOptional()
  @IsString()
  gInsurerId?: string;

  @IsOptional()
  @IsString()
  gOptionId?: string;

  @IsOptional()
  @IsString()
  baseKvsId?: string;

  @IsOptional()
  @IsString()
  iQuestionId?: string;

  @IsOptional()
  @IsString()
  gQuestionId?: string;

  @IsOptional()
  @IsString()
  insurerQuestionCode?: string;

  @IsOptional()
  @IsString()
  gProductId?: string;

  @IsOptional()
  @IsString()
  gSubProductId?: string;

  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}
