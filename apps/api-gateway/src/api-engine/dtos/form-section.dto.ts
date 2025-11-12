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
  ArrayMinSize
} from 'class-validator';
import { Type, Transform } from 'class-transformer';
import { PaginationDto } from '@app/shared/dtos/pagination.dto';

/**
 * DTO for creating a new FormSection
 */
export class CreateFormSectionDto {
  @ApiProperty({
    description: 'Name of the form section',
    example: 'personal_information',
    minLength: 1,
    maxLength: 255,
  })
  @IsString()
  @IsNotEmpty()
  @MinLength(1)
  @MaxLength(255)
  name: string;

  @ApiProperty({
    description: 'Display label for the form section',
    example: 'Personal Information',
    minLength: 1,
    maxLength: 255,
  })
  @IsString()
  @IsNotEmpty()
  @MinLength(1)
  @MaxLength(255)
  displayLabel: string;

  @ApiPropertyOptional({
    description: 'Description of the form section',
    example: 'This section collects basic personal information',
    maxLength: 1000,
  })
  @IsString()
  @IsOptional()
  @MaxLength(1000)
  description?: string;

  @ApiProperty({
    description: 'Ordered array of field keys/names',
    example: ['firstName', 'lastName', 'email', 'phoneNumber'],
    type: [String],
    isArray: true,
  })
  @IsArray()
  @IsString({ each: true })
  @ArrayMinSize(1)
  @IsNotEmpty({ each: true })
  fieldKeys: string[];

  @ApiProperty({
    description: 'General Product ID',
    example: '123e4567-e89b-12d3-a456-426614174000',
  })
  @IsString()
  @IsNotEmpty()
  @IsUUID('4')
  gProductId: string;

  @ApiPropertyOptional({
    description: 'Whether the form section is active',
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

  @ApiPropertyOptional({
    description: 'ID of the user who created this record',
    example: '123e4567-e89b-12d3-a456-426614174000',
  })
  @IsString()
  @IsOptional()
  @IsUUID('4')
  createdBy?: string;
}

/**
 * DTO for updating an existing FormSection
 */
export class UpdateFormSectionDto extends PartialType(CreateFormSectionDto) {
  @ApiPropertyOptional({
    description: 'Name of the form section',
    example: 'personal_information',
  })
  @IsString()
  @IsOptional()
  @MinLength(1)
  @MaxLength(255)
  name?: string;

  @ApiPropertyOptional({
    description: 'Display label for the form section',
    example: 'Personal Information',
  })
  @IsString()
  @IsOptional()
  @MinLength(1)
  @MaxLength(255)
  displayLabel?: string;

  @ApiPropertyOptional({
    description: 'Description of the form section',
    example: 'This section collects basic personal information',
  })
  @IsString()
  @IsOptional()
  @MaxLength(1000)
  description?: string;

  @ApiPropertyOptional({
    description: 'Ordered array of field keys/names',
    example: ['firstName', 'lastName', 'email', 'phoneNumber'],
    type: [String],
  })
  @IsArray()
  @IsString({ each: true })
  @IsOptional()
  @IsNotEmpty({ each: true })
  fieldKeys?: string[];

  @ApiPropertyOptional({
    description: 'General Product ID',
    example: '123e4567-e89b-12d3-a456-426614174000',
  })
  @IsString()
  @IsOptional()
  @IsUUID('4')
  gProductId?: string;

  @ApiPropertyOptional({
    description: 'Whether the form section is active',
    example: true,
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

  @ApiPropertyOptional({
    description: 'ID of the user who updated this record',
    example: '123e4567-e89b-12d3-a456-426614174000',
  })
  @IsString()
  @IsOptional()
  @IsUUID('4')
  updatedBy?: string;
}

/**
 * DTO for listing FormSections with pagination and filters
 */
export class ListFormSectionDto extends PaginationDto {
  

  @ApiPropertyOptional({
    description: 'Filter by General Product ID',
    example: '123e4567-e89b-12d3-a456-426614174000',
  })
  @IsOptional()
  @IsString()
  @IsUUID('4')
  gProductId?: string;

  @ApiPropertyOptional({
    description: 'Filter by form section name',
    example: 'personal_information',
  })
  @IsOptional()
  @IsString()
  name?: string;

  @ApiPropertyOptional({
    description: 'Field to sort by',
    example: 'createdAt',
    default: 'createdAt',
    enum: ['name', 'displayLabel', 'createdAt', 'updatedAt', 'gProductId'],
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

/**
 * DTO for searching FormSections
 */
export class SearchFormSectionDto {
  @ApiPropertyOptional({
    description: 'Page number',
    example: 1,
    default: 1,
  })
  @IsOptional()
  @Type(() => Number)
  page?: number = 1;

  @ApiPropertyOptional({
    description: 'Number of items per page',
    example: 10,
    default: 10,
  })
  @IsOptional()
  @Type(() => Number)
  limit?: number = 10;

  @ApiPropertyOptional({
    description: 'Search term',
    example: 'personal information',
  })
  @IsOptional()
  @IsString()
  search?: string;

  @ApiPropertyOptional({
    description: 'Filter by General Product ID',
    example: '123e4567-e89b-12d3-a456-426614174000',
  })
  @IsOptional()
  @IsString()
  @IsUUID('4')
  gProductId?: string;
}

/**
 * Response DTO for FormSection
 */
export class FormSectionResponseDto {
  @ApiProperty({
    description: 'Unique identifier',
    example: '123e4567-e89b-12d3-a456-426614174000',
  })
  id: string;

  @ApiProperty({
    description: 'Name of the form section',
    example: 'personal_information',
  })
  name: string;

  @ApiProperty({
    description: 'Display label for the form section',
    example: 'Personal Information',
  })
  displayLabel: string;

  @ApiPropertyOptional({
    description: 'Description of the form section',
    example: 'This section collects basic personal information',
  })
  description?: string;

  @ApiProperty({
    description: 'Ordered array of field keys/names',
    example: ['firstName', 'lastName', 'email', 'phoneNumber'],
    type: [String],
  })
  fieldKeys: string[];

  @ApiProperty({
    description: 'General Product ID',
    example: '123e4567-e89b-12d3-a456-426614174000',
  })
  gProductId: string;

  @ApiProperty({
    description: 'Whether the form section is active',
    example: true,
  })
  isActive: boolean;

  @ApiProperty({
    description: 'Whether the form section is deleted',
    example: false,
  })
  isDeleted: boolean;

  @ApiPropertyOptional({
    description: 'ID of the user who created this record',
    example: '123e4567-e89b-12d3-a456-426614174000',
  })
  createdBy?: string;

  @ApiPropertyOptional({
    description: 'ID of the user who updated this record',
    example: '123e4567-e89b-12d3-a456-426614174000',
  })
  updatedBy?: string;

  @ApiPropertyOptional({
    description: 'ID of the user who deleted this record',
    example: '123e4567-e89b-12d3-a456-426614174000',
  })
  deletedBy?: string;

  @ApiProperty({
    description: 'Creation timestamp',
    example: '2025-11-12T10:51:14.433Z',
  })
  createdAt: Date;

  @ApiProperty({
    description: 'Last update timestamp',
    example: '2025-11-12T10:51:14.433Z',
  })
  updatedAt: Date;

  @ApiPropertyOptional({
    description: 'Deletion timestamp',
    example: '2025-11-12T10:51:14.433Z',
  })
  deletedAt?: Date;
}