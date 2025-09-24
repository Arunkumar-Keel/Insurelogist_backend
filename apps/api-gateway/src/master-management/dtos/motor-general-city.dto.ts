import { ApiProperty } from "@nestjs/swagger";
import { Type } from "class-transformer";
import { IsBoolean, IsInt, IsNotEmpty, IsNumber, IsOptional, IsString, Min } from "class-validator";

 export class CreateGeneralCityDto {
 

  @ApiProperty({ example: "D0001", description: "District ID this city belongs to" })
  @IsString()
  @IsNotEmpty()
  districtId: string;

  @ApiProperty({ example: "D0001", description: "IPL District ID this city belongs to" })
  @IsString()
  @IsNotEmpty()
  iplDistrictId: string;

  @ApiProperty({ example: "Chennai", description: "Name of the city" })
  @IsString()
  @IsNotEmpty()
  name: string;

  @ApiProperty({ example: "Chennai Metropolitan", description: "Display name of the city", required: false })
  @IsOptional()
  @IsString()
  displayName?: string;

  @ApiProperty({ example: true, description: "Whether the city is active", required: false })
  @IsOptional()
  @IsBoolean()
  active?: boolean;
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

  @ApiProperty({ example: "Chennai Metropolitan", description: "Updated display name", required: false })
  @IsOptional()
  @IsString()
  displayName?: string;

  @ApiProperty({ example: true, description: "Whether the city is active", required: false })
  @IsOptional()
  @IsBoolean()
  active?: boolean;
}

export class ListGeneralCityDto {
  @ApiProperty({ example: 1, description: "Page number", required: false })
  @IsOptional()
  @IsNumber()
  page?: number = 1;

  @ApiProperty({ example: 10, description: "Items per page", required: false })
  @IsOptional()
  @IsNumber()
  limit?: number = 10;

  @ApiProperty({ example: "Chennai", description: "Filter by city name", required: false })
  @IsOptional()
  @IsString()
  name?: string;

  @ApiProperty({ example: true, description: "Filter by active status", required: false })
  @IsOptional()
  @IsBoolean()
  active?: boolean;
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
