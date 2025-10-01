import { ApiProperty, PartialType } from "@nestjs/swagger";
import { Type } from "class-transformer";
import { IsBoolean, IsOptional, IsString, MaxLength, IsInt, Min, IsUUID } from "class-validator";

export class CreateGeneralCoveragesDto {
  @ApiProperty({ example: 'Accidental Damage', description: 'Name of the coverage' })
  @IsString()
  @MaxLength(255)
  name: string;

  @ApiProperty({ example: 'Covers accidental damage expenses', description: 'Description of the coverage' })
  @IsString()
  description: string;

  @ApiProperty({ example: 'uuid-of-coverage-type', description: 'Coverage type ID' })
  @IsUUID()
  coverageTypeId: string;

  @ApiProperty({ example: 'ipl-coverage-type-id', description: 'External IPL coverage type ID' })
  @IsString()
  iplCoverageTypeId: string;

  @ApiProperty({ example: true, description: 'Whether this coverage is auto applied' })
  @IsBoolean()
  autoApply: boolean;

  @ApiProperty({ example: false, description: 'Whether this coverage is mandatory' })
  @IsBoolean()
  mandatory: boolean;

  @ApiProperty({ example: true, description: 'Whether the coverage is active', required: false })
  @IsOptional()
  @IsBoolean()
  active?: boolean;
}

export class UpdateCoveragedto extends PartialType(CreateGeneralCoveragesDto) {}


export class ListGeneralCoveragesDto {
  @ApiProperty({ example: 1, description: "Page number", required: false })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page: number = 1;

  @ApiProperty({ example: 10, description: "Items per page", required: false })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  limit: number = 10;

  @ApiProperty({ example: "HDFC Bank Finance", description: "Filter by coverage name", required: false })
  @IsOptional()
  @IsString()
  name?: string;

  @ApiProperty({ example: "Finance", description: "Filter by coverage type", required: false })
  @IsOptional()
  @IsString()
  coverageType?: string;
}



export class SearchGeneralCoverageDto {
  @ApiProperty({ example: 'Ins', description: 'Search term for coverages name' })
  @IsOptional()
  @IsString()
  search?: string;

  @ApiProperty({ example: 1, description: 'Page number' })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page?: number = 1;

  @ApiProperty({ example: 10, description: 'Items per page' })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  limit?: number = 10;
}