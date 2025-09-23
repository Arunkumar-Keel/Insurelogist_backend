import { ApiProperty, PartialType } from "@nestjs/swagger";
import { Type } from "class-transformer";
import { IsBoolean, IsOptional, IsString, IsNotEmpty, IsInt, Min } from "class-validator";

export class CreateGeneralCityDto {
  @ApiProperty({
    example: "CT0001",
    description: "Unique ID for the city",
  })
  @IsString()
  @IsNotEmpty()
  iplCityId: string;

  @ApiProperty({
    example: "D0001",
    description: "District ID this city belongs to",
  })
  @IsString()
  @IsNotEmpty()
  districtId: string;

  @ApiProperty({
    example: "Chennai",
    description: "Name of the city",
  })
  @IsString()
  @IsNotEmpty()
  name: string;

  @ApiProperty({
    example: "Chennai Metropolitan",
    description: "Display name of the city",
    required: false,
  })
  @IsOptional()
  @IsString()
  displayName?: string;

  @ApiProperty({
    example: true,
    description: "Whether the city is active",
    required: false,
  })
  @IsOptional()
  @IsBoolean()
  active?: boolean;
}

// Update DTO extends Create DTO
export class UpdateGeneralCityDto extends PartialType(CreateGeneralCityDto) {}

// Search DTO
export class SearchGeneralCityDto {
  @ApiProperty({
    example: "Chennai",
    description: "Search term for city name",
    required: false,
  })
  @IsOptional()
  @IsString()
  search?: string;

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
}