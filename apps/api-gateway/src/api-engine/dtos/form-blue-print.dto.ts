import {
  IsUUID,
  IsString,
  IsOptional,
  IsBoolean,
  IsDateString,
  IsObject,
  IsArray,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { PaginationDto } from '@app/shared/dtos/pagination.dto';

export class CreateFormBlueprintDto {
  @ApiProperty({ description: 'Global Product ID' })
  @IsString()
  gProductId: string;

  @ApiProperty({ description: 'API Category ID' })
  @IsString()
  apiCategoryId: string;

  @ApiProperty({ description: 'Version string of the schema' })
  @IsString()
  version: string;

  @ApiProperty({ description: 'Canonical JSON Schema object' })
  @IsObject()
  jsonSchema: Record<string, any>;

  @ApiProperty({ description: 'Effective from date (ISO format)' })
  @IsDateString()
  effectiveFrom: Date;

  @ApiPropertyOptional({ description: 'Effective to date (ISO format)' })
  @IsOptional()
  @IsDateString()
  effectiveTo?: Date;

  @ApiPropertyOptional({ description: 'Whether the blueprint is active', default: true })
  @IsOptional()
  @IsBoolean()
  isActive?: boolean = true;

}

export class UpdateFormBlueprintDto {
  @ApiPropertyOptional({ description: 'Unique blueprint ID' })
  @IsOptional()
  @IsUUID()
  id?: string;

  @ApiPropertyOptional({ description: 'Global Product ID' })
  @IsOptional()
  @IsString()
  gProductId?: string;

  @ApiPropertyOptional({ description: 'API Category ID' })
  @IsOptional()
  @IsString()
  apiCategoryId?: string;

  @ApiPropertyOptional({ description: 'Version string of the schema' })
  @IsOptional()
  @IsString()
  version?: string;

  @ApiPropertyOptional({ description: 'Canonical JSON Schema object' })
  @IsOptional()
  @IsObject()
  jsonSchema?: Record<string, any>;

  @ApiPropertyOptional({ description: 'Effective from date (ISO format)' })
  @IsOptional()
  @IsDateString()
  effectiveFrom?: Date;

  @ApiPropertyOptional({ description: 'Effective to date (ISO format)' })
  @IsOptional()
  @IsDateString()
  effectiveTo?: Date;

  @ApiPropertyOptional({ description: 'Whether the blueprint is active' })
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}

export class formbluePrintListDto extends PaginationDto {
      @ApiProperty({ required: false })
        @IsOptional()
  gProductId?: string;

  @ApiProperty({ required: false })
    @IsOptional()
  apiCategoryId?: string;
}
export class DeleteFormBluePrintDto {
  @ApiProperty({
    example: ['uuid-1', 'uuid-2'],
    description: 'List of Insurer Registry IDs to delete',
  })

  @IsString()
  ids: string[];

  
}
