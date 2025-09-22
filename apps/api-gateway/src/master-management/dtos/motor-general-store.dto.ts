import { ApiProperty } from "@nestjs/swagger";
import { Type } from "class-transformer";
import { IsBoolean, IsInt, IsNumber, IsOptional, IsString, Min } from "class-validator";

export class CreateGeneralCountryDto {
  @ApiProperty({
    example: 'IN0001',
    description: 'Unique ID of the country',
  })
  
  @ApiProperty({
    example: 'India',
    description: 'Name of the country',
  })
  @IsString()
  name: string;

  @ApiProperty({
    example: 'IN',
    description: 'Country code (e.g., IN, US, UK)',
    required: false,
  })
  @IsOptional()
  @IsString()
  code?: string;

  @ApiProperty({
    example: 'India',
    description: 'Display name of the country',
    required: false,
    nullable: true,
  })
  @IsOptional()
  @IsString()
  displayName?: string;

  @ApiProperty({
    example: true,
    description: 'Whether the country is active',
    required: false,
  })
  @IsOptional()
  @IsBoolean()
  active?: boolean;
}

export class UpdateGeneralCountryDto {
  @ApiProperty({
    example: 'IN0001',
    description: 'Unique ID of the country to update',
  })
  @IsString()
  iplCountryId: string;

  @ApiProperty({
    example: 'India',
    description: 'Updated name of the country',
    required: false,
  })
  @IsOptional()
  @IsString()
  name?: string;

  @ApiProperty({
    example: 'IN',
    description: 'Updated country code',
    required: false,
  })
  @IsOptional()
  @IsString()
  code?: string;

  @ApiProperty({
    example: 'India',
    description: 'Updated display name',
    required: false,
  })
  @IsOptional()
  @IsString()
  displayName?: string;

  @ApiProperty({
    example: true,
    description: 'Whether the country is active',
    required: false,
  })
  @IsOptional()
  @IsBoolean()
  active?: boolean;
}

export class ListGeneralCountryDto {
  @ApiProperty({ example: 1, description: "Page number", required: false })
  @IsOptional()
  @IsNumber()
  page?: number = 1;

  @ApiProperty({ example: 10, description: "Items per page", required: false })
  @IsOptional()
  @IsNumber()
  limit?: number = 10;

  @ApiProperty({ example: "India", description: "Filter by name", required: false })
  @IsOptional()
  @IsString()
  name?: string;

  @ApiProperty({ example: "IN", description: "Filter by code", required: false })
  @IsOptional()
  @IsString()
  code?: string;
}


export class SearchGeneralCountryDto {
  @ApiProperty({ example: 'Ins', description: 'Search term for category name' })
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