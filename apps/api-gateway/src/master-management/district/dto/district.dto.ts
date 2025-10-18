import { PaginationDto } from "@app/shared/dtos/pagination.dto";
import { ApiProperty } from "@nestjs/swagger";
import { Type } from "class-transformer";
import { ArrayNotEmpty, IsArray, IsBoolean, IsInt, IsNotEmpty, IsOptional, IsString, Min } from "class-validator";

export class CreateGeneralDistrictDto {
 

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
    example: true,
    description: 'Whether the district is active',
    required: false,
  })
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;

}

export class UpdateGeneralDistrictDto {
 

 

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
    example: true,
    description: 'Whether the District is active',
    required: false,
  })
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;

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

export class ListGeneralDistrictDto extends PaginationDto {
 
 

  @ApiProperty({
    description: 'Filter by State ID',
    required: false,
  })
  @IsOptional()
  @IsString()
  stateId?: string;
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


export class DeleteDistrictDto {
  @ApiProperty({
    description: 'Array of District IDs to delete',
    example: ['uuid-1', 'uuid-2', 'uuid-3'],
    type: [String],
  })
  @IsArray()
  @ArrayNotEmpty()
  @IsString({ each: true })
  @IsNotEmpty({ each: true })
  ids: string[];
}