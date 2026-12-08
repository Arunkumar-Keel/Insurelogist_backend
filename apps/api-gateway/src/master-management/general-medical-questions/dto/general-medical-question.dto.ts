import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsString, IsOptional, IsBoolean, IsNumber, IsArray } from 'class-validator';
import { Type } from 'class-transformer';

export class CreateGeneralMedicalQuestionDto {
  @ApiPropertyOptional({ example: 'MED_DIABETES', description: 'Unique canonical question code' })
  @IsOptional()
  @IsString()
  code?: string;

  @ApiPropertyOptional({ example: null, description: 'Parent question ID if this is a follow-up sub-question or habit child' })
  @IsOptional()
  @IsString()
  parentId?: string;

  @ApiPropertyOptional({ type: [String], description: 'Optional list of parent question IDs for M:N hierarchy links' })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  parentIds?: string[];

  @ApiProperty({ example: 'Do you have diabetes or high blood sugar?', description: 'Title / text of the question' })
  @IsString()
  title: string;

  @ApiPropertyOptional({ example: 'Includes Type 1, Type 2, or gestational diabetes', description: 'Additional description or medical helper text' })
  @IsOptional()
  @IsString()
  description?: string;

  @ApiPropertyOptional({ example: 'MEDICAL', default: 'MEDICAL', description: 'Question category (MEDICAL, HABIT, LIFESTYLE, FAMILY_HISTORY, OCCUPATION)' })
  @IsOptional()
  @IsString()
  category?: string;

  @ApiPropertyOptional({ example: 'INSURED', default: 'INSURED', description: 'Answer scope (INSURED or PROPOSAL)' })
  @IsOptional()
  @IsString()
  scope?: string;

  @ApiProperty({ example: 'BOOLEAN', description: 'Question UI input type (BOOLEAN, SINGLE_CHOICE, MULTI_CHOICE, TEXT, NUMBER, DATE, GROUP)' })
  @IsString()
  questionType: string;

  @ApiProperty({ example: 'BOOLEAN', description: 'Underlying data type (BOOLEAN, NUMBER, STRING, DATE, JSON)' })
  @IsString()
  dataType: string;

  @ApiPropertyOptional({ example: false, default: false, description: 'Whether this question/group supports repeatable entries' })
  @IsOptional()
  @IsBoolean()
  isRepeatable?: boolean;

  @ApiPropertyOptional({ example: '{"min": 4.0, "max": 18.0}', description: 'Validation rules JSON' })
  @IsOptional()
  validation?: any;

  @ApiPropertyOptional({ example: '{"minAge": 18}', description: 'Eligibility / applicability rule JSON' })
  @IsOptional()
  applicabilityRule?: any;

  @ApiPropertyOptional({ example: '{"showWhen": {"parentValue": "Y"}}', description: 'JSON configuration for display/UI options' })
  @IsOptional()
  config?: any;

  @ApiPropertyOptional({ example: '1', default: '1', description: 'Schema/question version' })
  @IsOptional()
  @IsString()
  version?: string;

  @ApiPropertyOptional({ example: true, default: true, description: 'Is question active' })
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}

export class UpdateGeneralMedicalQuestionDto {
  @ApiPropertyOptional({ example: 'MED_DIABETES', description: 'Unique canonical question code' })
  @IsOptional()
  @IsString()
  code?: string;

  @ApiPropertyOptional({ example: null, description: 'Parent question ID' })
  @IsOptional()
  @IsString()
  parentId?: string;

  @ApiPropertyOptional({ example: 'Do you have diabetes or high blood sugar?', description: 'Title / text of the question' })
  @IsOptional()
  @IsString()
  title?: string;

  @ApiPropertyOptional({ example: 'Includes Type 1, Type 2, or gestational diabetes', description: 'Description / helper text' })
  @IsOptional()
  @IsString()
  description?: string;

  @ApiPropertyOptional({ example: 'MEDICAL', description: 'Question category' })
  @IsOptional()
  @IsString()
  category?: string;

  @ApiPropertyOptional({ example: 'INSURED', description: 'Answer scope (INSURED or PROPOSAL)' })
  @IsOptional()
  @IsString()
  scope?: string;

  @ApiPropertyOptional({ example: 'BOOLEAN', description: 'Question UI type' })
  @IsOptional()
  @IsString()
  questionType?: string;

  @ApiPropertyOptional({ example: 'BOOLEAN', description: 'Data type (BOOLEAN, NUMBER, STRING, DATE, JSON)' })
  @IsOptional()
  @IsString()
  dataType?: string;

  @ApiPropertyOptional({ example: false, description: 'Is repeatable' })
  @IsOptional()
  @IsBoolean()
  isRepeatable?: boolean;

  @ApiPropertyOptional({ example: '{"min": 4.0, "max": 18.0}', description: 'Validation JSON' })
  @IsOptional()
  validation?: any;

  @ApiPropertyOptional({ example: '{"minAge": 18}', description: 'Applicability rule JSON' })
  @IsOptional()
  applicabilityRule?: any;

  @ApiPropertyOptional({ example: '{"showWhen": {"parentValue": "Y"}}', description: 'JSON configuration' })
  @IsOptional()
  config?: any;

  @ApiPropertyOptional({ example: '1', description: 'Version' })
  @IsOptional()
  @IsString()
  version?: string;

  @ApiPropertyOptional({ example: true, description: 'Is question active' })
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}

export class ListGeneralMedicalQuestionsQueryDto {
  @ApiPropertyOptional({ example: 1, default: 1, description: 'Page number' })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  page?: number;

  @ApiPropertyOptional({ example: 50, default: 50, description: 'Items per page' })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  limit?: number;

  @ApiPropertyOptional({ example: 'b1010000-0000-0000-0000-000000000003', description: 'Filter by parent question ID' })
  @IsOptional()
  @IsString()
  parentId?: string;

  @ApiPropertyOptional({ example: true, description: 'When true, returns only root level questions (no parentLinks)' })
  @IsOptional()
  @Type(() => Boolean)
  @IsBoolean()
  rootOnly?: boolean;

  @ApiPropertyOptional({ example: 'MEDICAL', description: 'Filter by question category' })
  @IsOptional()
  @IsString()
  category?: string;

  @ApiPropertyOptional({ example: 'INSURED', description: 'Filter by answer scope (INSURED or PROPOSAL)' })
  @IsOptional()
  @IsString()
  scope?: string;

  @ApiPropertyOptional({ example: 'diabetes', description: 'Search questions by title' })
  @IsOptional()
  @IsString()
  searchTerm?: string;

  @ApiPropertyOptional({ example: true, description: 'Filter by active status' })
  @IsOptional()
  @Type(() => Boolean)
  @IsBoolean()
  isActive?: boolean;

  @ApiPropertyOptional({ example: true, description: 'Return all matching questions without pagination' })
  @IsOptional()
  @Type(() => Boolean)
  @IsBoolean()
  fetchAll?: boolean;
}
