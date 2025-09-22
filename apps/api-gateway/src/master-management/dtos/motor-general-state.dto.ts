import { ApiProperty } from "@nestjs/swagger";
import { Type } from "class-transformer";
import { IsBoolean, IsInt, IsNumber, IsOptional, IsString, Min } from "class-validator";

export class CreateGeneralStateDto {
  @ApiProperty({
    example: 'IN0001',
    description: 'ID of the country this state belongs to',
  })
  @IsString()
  countryId: string;  

  @ApiProperty({
    example: 'Maharashtra',
    description: 'Name of the state',
  })
  @IsString()
  name: string;

  @ApiProperty({
    example: 'MH',
    description: 'State code (e.g., MH, KA, TN)',
    required: false,
  })
  @IsOptional()
  @IsString()
  code?: string;

  @ApiProperty({
    example: 'Maharashtra',
    description: 'Display name of the state',
    required: false,
  })
  @IsOptional()
  @IsString()
  displayName?: string;

  @ApiProperty({
    example: true,
    description: 'Whether the state is active',
    required: false,
  })
  @IsOptional()
  @IsBoolean()
  active?: boolean;
}

export class UpdateGeneralStateDto {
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
    description: 'Whether the State is active',
    required: false,
  })
  @IsOptional()
  @IsBoolean()
  active?: boolean;
}

export class ListGeneralStateDto {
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

  
}


export class SearchGeneralStateDto {
  @ApiProperty({ example: 'Ins', description: 'Search State name' })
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

export class SearchStateDto {
  @ApiProperty({ example: 'Ins', description: 'Search term for State name' })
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