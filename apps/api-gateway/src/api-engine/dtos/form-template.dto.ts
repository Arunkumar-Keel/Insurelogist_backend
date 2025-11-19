import { ApiProperty, ApiPropertyOptional, PartialType } from '@nestjs/swagger';
import { 
  IsString, 
  IsBoolean, 
  IsArray, 
  IsOptional, 
  IsNotEmpty, 
  IsUUID,
  MaxLength,
  MinLength,
  ArrayMinSize,
  IsObject,
  ArrayNotEmpty
} from 'class-validator';
import { Type, Transform } from 'class-transformer';
import { PaginationDto } from '@app/shared/dtos/pagination.dto';

export class CreateFormTemplateDto {
  @ApiProperty({
    description: 'Blueprint ID',
    example: '123e4567-e89b-12d3-a456-426614174000',
  })
  @IsString()
  @IsNotEmpty()
  @IsUUID('4')
  blueprintId: string;

  @ApiProperty({
    description: 'UI Schema ID',
    example: '123e4567-e89b-12d3-a456-426614174000',
  })
  @IsString()
  @IsNotEmpty()
  @IsUUID('4')
  uiSchemaId: string;

  @ApiProperty({
    description: 'Ordered array of section UUIDs',
    example: ['uuid1', 'uuid2', 'uuid3'],
    type: [String],
    isArray: true,
  })
  @IsArray()
  @IsString({ each: true })
  @ArrayMinSize(1)
  @IsNotEmpty({ each: true })
  sectionIds: string[];

  @ApiProperty({
    description: 'Template name',
    example: 'motorQuoteFormV2',
    minLength: 1,
    maxLength: 255,
  })
  @IsString()
  @IsNotEmpty()
  @MinLength(1)
  @MaxLength(255)
  name: string;

  @ApiProperty({
    description: 'Display label for the template',
    example: 'Motor Quote Form V2',
    minLength: 1,
    maxLength: 255,
  })
  @IsString()
  @IsNotEmpty()
  @MinLength(1)
  @MaxLength(255)
  displayLabel: string;

  @ApiPropertyOptional({
    description: 'Cross-field validation rules (JSON)',
    example: { rules: [] },
  })
  @IsOptional()
  @IsObject()
  validationRules?: any;

  @ApiPropertyOptional({
    description: 'Conditional logic for show/hide/branch (JSON)',
    example: { conditions: [] },
  })
  @IsOptional()
  @IsObject()
  conditionalLogic?: any;

  @ApiProperty({
    description: 'Version',
    example: '1.0.0',
  })
  @IsString()
  @IsNotEmpty()
  version: string;

  @ApiPropertyOptional({
    description: 'Whether the template is active',
    example: true,
    default: true,
  })
  @IsBoolean()
  @IsOptional()
  @Transform(({ value }) => {
    if (typeof value === 'string') {
      return value === 'true';
    }
    return value;
  })
  isActive?: boolean;
}

export class UpdateFormTemplateDto extends PartialType(CreateFormTemplateDto) {}

export class ListFormTemplateDto extends PaginationDto {
  @ApiPropertyOptional({
    description: 'Filter by Blueprint ID',
    example: '123e4567-e89b-12d3-a456-426614174000',
  })
  @IsOptional()
  @IsString()
  @IsUUID('4')
  blueprintId?: string;

  @ApiPropertyOptional({
    description: 'Filter by UI Schema ID',
    example: '123e4567-e89b-12d3-a456-426614174000',
  })
  @IsOptional()
  @IsString()
  @IsUUID('4')
  uiSchemaId?: string;

  @ApiPropertyOptional({
    description: 'Filter by template name',
    example: 'motorQuoteFormV2',
  })
  @IsOptional()
  @IsString()
  name?: string;

  @ApiPropertyOptional({
    description: 'Field to sort by',
    example: 'createdAt',
    default: 'createdAt',
  })
  @IsOptional()
  @IsString()
  sortBy?: string = 'createdAt';

  @ApiPropertyOptional({
    description: 'Sort order',
    example: 'desc',
    default: 'desc',
    enum: ['asc', 'desc'],
  })
  @IsOptional()
  @IsString()
  sortOrder?: 'asc' | 'desc' = 'desc';

  @ApiPropertyOptional({
    description: 'Return only id and name for dropdown',
    example: false,
    default: false,
  })
  @IsOptional()
  @IsBoolean()
  @Transform(({ value }) => {
    if (typeof value === 'string') {
      return value === 'true';
    }
    return value;
  })
  dropdown?: boolean = false;
}

export class DeleteFormTemplateDto {
  @ApiProperty({ description: 'Array of IDs to delete', type: [String] })
  @IsArray()
  @ArrayNotEmpty()
  @IsString({ each: true })
  ids: string[];
}
