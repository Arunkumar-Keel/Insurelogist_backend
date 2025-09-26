import { ApiProperty, PartialType } from "@nestjs/swagger";
import { CoverageType } from "@prisma/client";
import { Type } from "class-transformer";
import { IsBoolean, IsOptional, IsString, MaxLength, IsEnum, IsInt, Min } from "class-validator";

export class CreateGeneralCoveragesDto {
  @ApiProperty({ example: 'HDFC Bank Finance', description: 'Name of the addon' })
  @IsString()
  @MaxLength(255)
  name: string;

  @ApiProperty({ example: 'Finance description', description: 'Description of the addon' })
  @IsString()
  description: string;

  @ApiProperty({ example: 'OPTIONAL', description: 'Coverage type', enum: CoverageType })
  @IsEnum(CoverageType)
coverageType: CoverageType;

  @ApiProperty({ example: true, description: 'Whether this addon is auto applied' })
  @IsBoolean()
  autoApply: boolean;

  @ApiProperty({ example: false, description: 'Whether this addon is mandatory' })
  @IsBoolean()
  mandatory: boolean;

  @ApiProperty({ example: true, description: 'Whether the addon is active', required: false })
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