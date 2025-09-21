import { ApiProperty } from "@nestjs/swagger";
import { Type } from "class-transformer";
import { IsBoolean, IsInt, IsNumber, IsOptional, IsString, Min } from "class-validator";

export class CreateGeneralDistrictDto {
  @ApiProperty({
    example: 'IN0001',
    description: 'ID of the District this state belongs to',
  })
  @IsString()
  stateId: string;  

  @ApiProperty({
    example: 'Chennai',
    description: 'Name of the District',
  })
  @IsString()
  name: string;

  @ApiProperty({
    example: 'MH',
    description: 'State code (e.g., MH, KA, TN)',
    required: false,
  })
  
  @ApiProperty({
    example: 'Maharashtra',
    description: 'Display name of the District',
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

export class UpdateGeneralDistrictDto {
  @ApiProperty({
    example: 'IN0001',
    description: 'Unique ID of the District to update',
  })
 
  @ApiProperty({
    example: 'India',
    description: 'Updated name of the District',
    required: false,
  })
  @IsOptional()
  @IsString()
  name?: string;

 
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
    description: 'Whether the District is active',
    required: false,
  })
  @IsOptional()
  @IsBoolean()
  active?: boolean;
}

export class ListGeneralDistrictDto {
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


export class SearchGeneralDistrictDto {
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

export class SearchDistrictDto {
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