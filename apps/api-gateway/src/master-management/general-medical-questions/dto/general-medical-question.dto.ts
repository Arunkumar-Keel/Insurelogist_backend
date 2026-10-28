import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsString, IsOptional, IsBoolean, IsNumber } from 'class-validator';
import { Type } from 'class-transformer';

export class CreateGeneralMedicalQuestionDto {
  @ApiPropertyOptional({ example: null, description: 'Parent question ID if this is a follow-up sub-question or habit child' })
  @IsOptional()
  @IsString()
  parentId?: string;

  @ApiProperty({ example: 'Do you have diabetes or high blood sugar?', description: 'Title / text of the question' })
  @IsString()
  title: string;

  @ApiPropertyOptional({ example: 'Includes Type 1, Type 2, or gestational diabetes', description: 'Additional description or medical helper text' })
  @IsOptional()
  @IsString()
  description?: string;

  @ApiProperty({ example: 'YES_NO', description: 'Question UI input type (YES_NO, INPUT, SELECT, RADIO)' })
  @IsString()
  questionType: string;

  @ApiProperty({ example: 'BOOLEAN', description: 'Underlying data type (BOOLEAN, NUMBER, STRING)' })
  @IsString()
  dataType: string;

  @ApiPropertyOptional({ example: '{"showWhen": {"parentValue": "Y"}, "min": 4.0, "max": 18.0}', description: 'JSON configuration for conditional display, validations, etc.' })
  @IsOptional()
  config?: any;

  @ApiPropertyOptional({ example: true, default: true, description: 'Is question active' })
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}

export class UpdateGeneralMedicalQuestionDto {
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

  @ApiPropertyOptional({ example: 'YES_NO', description: 'Question UI type (YES_NO, INPUT, SELECT, RADIO)' })
  @IsOptional()
  @IsString()
  questionType?: string;

  @ApiPropertyOptional({ example: 'BOOLEAN', description: 'Data type (BOOLEAN, NUMBER, STRING)' })
  @IsOptional()
  @IsString()
  dataType?: string;

  @ApiPropertyOptional({ example: '{"showWhen": {"parentValue": "Y"}}', description: 'JSON configuration' })
  @IsOptional()
  config?: any;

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

  @ApiPropertyOptional({ example: true, description: 'When true, returns only parent/root level questions (parentId is null)' })
  @IsOptional()
  @Type(() => Boolean)
  @IsBoolean()
  rootOnly?: boolean;

  @ApiPropertyOptional({ example: 'diabetes', description: 'Search questions by title' })
  @IsOptional()
  @IsString()
  searchTerm?: string;

  @ApiPropertyOptional({ example: true, description: 'Filter by active status' })
  @IsOptional()
  @Type(() => Boolean)
  @IsBoolean()
  isActive?: boolean;
}
