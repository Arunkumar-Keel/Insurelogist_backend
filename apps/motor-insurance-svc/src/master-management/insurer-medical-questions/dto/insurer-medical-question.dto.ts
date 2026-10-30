import { IsString, IsOptional, IsBoolean, IsObject, IsInt } from 'class-validator';

export class CreateInsurerMedicalQuestionDto {
  @IsString()
  gInsurerId: string;

  @IsString()
  gQuestionId: string;

  @IsString()
  insurerQuestionCode: string;

  @IsOptional()
  @IsString()
  insurerQuestionText?: string;


  @IsOptional()
  @IsBoolean()
  isMandatory?: boolean;

  @IsOptional()
  @IsObject()
  config?: any;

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
  @IsInt()
  sortOrder?: number;
}

export class UpdateInsurerMedicalQuestionDto extends CreateInsurerMedicalQuestionDto {
  @IsString()
  id: string;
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
  @IsBoolean()
  isActive?: boolean;
}
