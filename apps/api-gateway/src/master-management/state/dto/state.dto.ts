import { PaginationDto } from "@app/shared/dtos/pagination.dto";
import { ApiProperty, ApiPropertyOptional, PartialType } from "@nestjs/swagger";
import { Transform, Type } from "class-transformer";
import { ArrayNotEmpty, IsArray, IsBoolean, IsIn, IsInt, IsNotEmpty, IsOptional, IsString, Min } from "class-validator";

// Create DTO
export class CreateGeneralStateDto {
  @ApiProperty({
    example: 'country-uuid',
    description: 'Country UUID this state belongs to',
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
    description: 'State code (optional)',
    required: false,
  })
  @IsOptional()
  @IsString()
  code?: string;

 
  @ApiProperty({
    example: true,
    description: 'Whether the state is active',
    required: false,
  })
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}

// Update DTO extends Create DTO with PartialType
export class UpdateGeneralStateDto extends PartialType(CreateGeneralStateDto) {}

// List DTO for filtering/pagination
export class ListGeneralStateDto  extends PaginationDto{
  

  @ApiPropertyOptional({ description: 'Filter states by Country ID' })
  @IsOptional()
  @IsString()
  countryId?: string;

}

// Search DTOs
export class SearchGeneralStateDto {
  @ApiProperty({ example: 'Mah', description: 'Search term for state name' })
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

export class SearchStateDto extends SearchGeneralStateDto {}
export class DeleteStateDto {
  @ApiProperty({
    description: 'Array of state IDs to delete',
    example: ['uuid-1', 'uuid-2', 'uuid-3'],
    type: [String],
  })
  @IsArray()
  @ArrayNotEmpty()
  @IsString({ each: true })
  @IsNotEmpty({ each: true })
  ids: string[];
}
