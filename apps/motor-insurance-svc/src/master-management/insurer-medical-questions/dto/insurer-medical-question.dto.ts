import { IsString, IsOptional, IsBoolean, IsInt, IsArray } from 'class-validator';

export class InsurerMedicalQuestionLinkInputDto {
  @IsOptional()
  @IsString()
  id?: string;

  @IsOptional()
  @IsString()
  parentId?: string;

  @IsOptional()
  @IsString()
  childId?: string;

  @IsOptional()
  @IsInt()
  sortOrder?: number;

  @IsOptional()
  @IsBoolean()
  isMandatory?: boolean;

  @IsOptional()
  condition?: any;

  @IsOptional()
  config?: any;

  @IsOptional()
  @IsString()
  scopeOverride?: string;

  @IsOptional()
  @IsString()
  repeatMode?: string;

  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}

export class InsurerOptionMapInputDto {
  @IsOptional()
  @IsString()
  id?: string;

  @IsOptional()
  @IsString()
  gOptionId?: string;

  @IsString()
  insurerOptionCode: string;

  @IsOptional()
  @IsString()
  insurerOptionLabel?: string;

  @IsOptional()
  @IsInt()
  sortOrder?: number;

  @IsOptional()
  @IsBoolean()
  isDefault?: boolean;

  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}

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

  @IsOptional()
  @IsArray()
  parentLinks?: InsurerMedicalQuestionLinkInputDto[];

  @IsOptional()
  @IsArray()
  childLinks?: InsurerMedicalQuestionLinkInputDto[];

  @IsOptional()
  @IsArray()
  optionMaps?: InsurerOptionMapInputDto[];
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

  @IsOptional()
  applicabilityRule?: any;

  @IsOptional()
  @IsArray()
  parentLinks?: InsurerMedicalQuestionLinkInputDto[];

  @IsOptional()
  @IsArray()
  childLinks?: InsurerMedicalQuestionLinkInputDto[];

  @IsOptional()
  @IsArray()
  optionMaps?: InsurerOptionMapInputDto[];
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
  iPlanVariantId?: string;

  @IsOptional()
  @IsString()
  scopeKey?: string;

  @IsOptional()
  @IsBoolean()
  isActive?: boolean;

  @IsOptional()
  @IsBoolean()
  fetchAll?: boolean;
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
  @IsString()
  iPlanVariantId?: string;

  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}
