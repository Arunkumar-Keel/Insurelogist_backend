import { PaginationDto } from "@app/shared/dtos/pagination.dto";
import { ApiProperty } from "@nestjs/swagger";
import { Transform, Type } from "class-transformer";
import { ArrayNotEmpty, IsArray, IsBoolean, IsInt, IsNotEmpty, IsNumber, IsOptional, IsString, Min } from "class-validator";

export class CreateGeneralCityDto {


  @ApiProperty({ example: "D0001", description: "District ID this city belongs to" })
  @IsString()
  @IsNotEmpty()
  districtId: string;


  @ApiProperty({ example: "Chennai", description: "Name of the city" })
  @IsString()
  @IsNotEmpty()
  name: string;

  @ApiProperty({ example: true, description: "Whether the city is active", required: false })
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}

export class UpdateGeneralCityDto {

  @ApiProperty({ example: "D0001", description: "District ID this city belongs to", required: false })
  @IsOptional()
  @IsString()
  districtId?: string;

  @ApiProperty({ example: "Chennai", description: "Updated name of the city", required: false })
  @IsOptional()
  @IsString()
  name?: string;



  @ApiProperty({ example: true, description: "Whether the city is active", required: false })
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
 
}

export class ListGeneralCityDto extends PaginationDto {
 
  @ApiProperty({
    description: 'Filter by Country ID',
    required: false,
  })
  @IsOptional()
  @IsString()
  countryId?: string;

  @ApiProperty({
    description: 'Filter by State ID',
    required: false,
  })
  @IsOptional()
  @IsString()
  stateId?: string;

  @ApiProperty({
    description: 'Filter by District ID',
    required: false,
  })
  @IsOptional()
  @IsString()
  districtId?: string;
  
}

export class SearchGeneralCityDto {
  @ApiProperty({ example: "Che", description: "Search term for city name" })
  @IsOptional()
  @IsString()
  search?: string;

  @ApiProperty({ example: 1, description: "Page number" })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page?: number = 1;

  @ApiProperty({ example: 10, description: "Items per page" })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  limit?: number = 10;
}

export class DeleteCityDto {
  @ApiProperty({
    description: 'Array of City IDs to delete',
    example: ['uuid-1', 'uuid-2', 'uuid-3'],
    type: [String],
  })
  @IsArray()
  @ArrayNotEmpty()
  @IsString({ each: true })
  @IsNotEmpty({ each: true })
  ids: string[];
}
