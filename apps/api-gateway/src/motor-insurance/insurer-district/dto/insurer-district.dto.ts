import { PaginationDto } from "@app/shared/dtos/pagination.dto";
import { ApiProperty, ApiPropertyOptional, PartialType } from "@nestjs/swagger";
import { Transform, Type } from "class-transformer";
import {
  ArrayNotEmpty,
  IsArray,
  IsBoolean,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  MaxLength,
} from "class-validator";

export class CreateInsurerDistrictDto {
  @ApiProperty({ example: 'uuid-insurer-id', description: 'Global Insurer ID' })
  @IsString()
  gInsurerId: string;

  @ApiProperty({ example: 'uuid-district-id', description: 'Global District ID from master data' })
  @IsString()
  gDistrictId: string;

  @ApiProperty({ example: 'KA-BLR', description: 'District code (unique per insurer)' })
  @IsString()
  @MaxLength(100)
  code: string;

  @ApiProperty({ example: 'Bangalore Urban', description: 'Name of the district' })
  @IsString()
  @MaxLength(255)
  name: string;

  @ApiProperty({ example: 'uuid-state-id', description: 'Internal State ID (linked with insurer_state)' })
  @IsString()
  iStateId: string;

  @ApiProperty({
    example: true,
    description: 'Whether the district is active',
    required: false,
  })
  @IsOptional()
  @Transform(({ value }) => value === 'true' || value === true)
  @IsBoolean()
  isActive?: boolean = true;
}

export class UpdateInsurerDistrictDto extends PartialType(CreateInsurerDistrictDto) {}

export class ListInsurerDistrictDto {
  @ApiProperty({ example: 1, description: "Page number", required: false })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  page: number = 0;

  @ApiProperty({ example: 10, description: "Items per page", required: false })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  limit: number = 0;

  @ApiProperty({ example: 'createdAt', description: 'Sort by field', required: false })
  @IsOptional()
  @IsString()
  sortBy?: string = "createdAt";

  @ApiProperty({ example: 'desc', description: 'Sort order', required: false })
  @IsOptional()
  @IsString()
  sortOrder?: 'asc' | 'desc' = 'desc';

  @ApiProperty({ example: 'search text', description: 'Search term', required: false })
  @IsOptional()
  @IsString()
  searchTerm?: string;

  @ApiProperty({ example: 'uuid-insurer-id', description: 'Filter by Insurer ID', required: false })
  @IsOptional()
  @IsString()
  gInsurerId?: string;

  @ApiProperty({ example: 'uuid-state-id', description: 'Filter by State ID', required: false })
  @IsOptional()
  @IsString()
  iStateId?: string;

  @ApiProperty({ example: true, description: 'Filter by active status', required: false })
  @IsOptional()
  @Transform(({ value }) => value === 'true' || value === true)
  isActive?: boolean;

  @ApiProperty({ example: false, description: 'Dropdown mode for light data', required: false })
  @IsOptional()
  @Transform(({ value }) => value === 'true' || value === true)
  dropdown?: boolean = false;
}

export class DeleteInsurerDistrictDto {
  @ApiProperty({
    description: 'Array of district IDs to delete',
    example: ['uuid-1', 'uuid-2', 'uuid-3'],
    type: [String],
  })
  @IsArray()
  @ArrayNotEmpty()
  @IsString({ each: true })
  @IsNotEmpty({ each: true })
  ids: string[];
}

export class InsurerDistrictListDto extends PaginationDto {
@ApiPropertyOptional({description : "filter data by insurer state ID"})
@IsOptional()
@IsString()
iStateId : string
}