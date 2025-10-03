import { ApiProperty, PartialType } from "@nestjs/swagger";
import { IsNotEmpty, IsOptional, IsString } from "class-validator";

/**
 * DTO for creating InsurerCity
 */
export class CreateInsurerCityDto {
  @ApiProperty({ example: "INS001", description: "IPL Insurer ID " })
  @IsString()
  @IsNotEmpty()
  iplInsurerId: string;

  @ApiProperty({ example: "C0001", description: "IPL City ID (unique identifier for city)" })
  @IsString()
  @IsNotEmpty()
  iplCityId: string;

  @ApiProperty({ example: "ICD0001", description: "Insurer District ID this city belongs to" })
  @IsString()
  @IsNotEmpty()
  insurerDistrictId: string;

  @ApiProperty({ example: "D0001", description: "District ID (reference to district table)" })
  @IsString()
  @IsNotEmpty()
  districtId: string;

  @ApiProperty({ example: "IC0001", description: "Insurer City ID (system-generated)" })
  @IsString()
  @IsOptional()
  insurerCityId?: string;

  @ApiProperty({ example: "Chennai", description: "Name of the city" })
  @IsString()
  @IsNotEmpty()
  name: string;

  
}

/**
 * DTO for updating InsurerCity
 */
export class UpdateInsurerCityDto extends PartialType(CreateInsurerCityDto) {}

/**
 * DTO for listing InsurerCity with pagination
 */
export class ListInsurerCityDto {
  @ApiProperty({ example: 1, description: "Page number", required: false })
  @IsOptional()
  page?: number = 1;

  @ApiProperty({ example: 10, description: "Items per page", required: false })
  @IsOptional()
  limit?: number = 10;
}
