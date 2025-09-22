import { ApiProperty } from "@nestjs/swagger";
import { Type } from "class-transformer";
import { IsBoolean, IsInt, IsNumber, IsOptional, IsString, Min } from "class-validator";

export class CreateGeneralDistrictDto {
  @ApiProperty({
    example: 'STATE001',
    description: 'IPL State ID',
  })
  @IsString()
  iplStateId: string;

  @ApiProperty({
    example: 'uuid-state-id',
    description: 'State ID (UUID)',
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
    example: 'Chennai District',
    description: 'Display name of the District',
    required: false,
  })
  @IsOptional()
  @IsString()
  displayName?: string;

  @ApiProperty({
    example: true,
    description: 'Whether the district is active',
    required: false,
  })
  @IsOptional()
  @IsBoolean()
  active?: boolean;

}

export class UpdateGeneralDistrictDto {
 

  @ApiProperty({
    example: 'STATE001',
    description: 'Updated IPL State ID',
    required: false,
  })
  @IsOptional()
  @IsString()
  iplStateId?: string;

  @ApiProperty({
    example: 'uuid-state-id',
    description: 'Updated State ID',
    required: false,
  })
  @IsOptional()
  @IsString()
  stateId?: string;

  @ApiProperty({
    example: 'Chennai Updated',
    description: 'Updated name of the District',
    required: false,
  })
  @IsOptional()
  @IsString()
  name?: string;

  @ApiProperty({
    example: 'Chennai District Updated',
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

  @ApiProperty({
    example: false,
    description: 'Whether the District is deleted',
    required: false,
  })
  @IsOptional()
  @IsBoolean()
  deleted?: boolean;

  @ApiProperty({
    example: 'user-uuid',
    description: 'ID of the user who updated this record',
    required: false,
  })
  @IsOptional()
  @IsString()
  updatedBy?: string;
}

export class ListGeneralDistrictDto {
  @ApiProperty({ example: 1, description: "Page number", required: false })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page?: number = 1;

  @ApiProperty({ example: 10, description: "Items per page", required: false })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  limit?: number = 10;

  @ApiProperty({ example: "Chennai", description: "Filter by district name", required: false })
  @IsOptional()
  @IsString()
  name?: string;

  @ApiProperty({ example: "uuid-state-id", description: "Filter by state ID", required: false })
  @IsOptional()
  @IsString()
  stateId?: string;

  @ApiProperty({ example: "DIST001", description: "Filter by IPL District ID", required: false })
  @IsOptional()
  @IsString()
  iplDistrictId?: string;

  @ApiProperty({ example: true, description: "Filter by active status", required: false })
  @IsOptional()
  @IsBoolean()
  active?: boolean;
}

export class SearchGeneralDistrictDto {
  @ApiProperty({ example: 'Chen', description: 'Search term for district name' })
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

  @ApiProperty({ example: "uuid-state-id", description: "Filter by state ID", required: false })
  @IsOptional()
  @IsString()
  stateId?: string;
}

export class SearchDistrictDto {
  @ApiProperty({ example: 'Chen', description: 'Search term for district name' })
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

  @ApiProperty({ example: "uuid-state-id", description: "Filter by state ID", required: false })
  @IsOptional()
  @IsString()
  stateId?: string;
}