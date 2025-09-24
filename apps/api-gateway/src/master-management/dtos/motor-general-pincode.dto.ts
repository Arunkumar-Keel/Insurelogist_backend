import { ApiProperty } from "@nestjs/swagger";
import { Type } from "class-transformer";
import { IsBoolean, IsInt, IsNumber, IsOptional, IsString, Min } from "class-validator";

export class CreateGeneralPincodeDto {
  @ApiProperty({ example: "CT0001", description: "Unique ID of the City this Pincode belongs to" })
  @IsString()
  cityId: string;

  @ApiProperty({ example: "IPLCT0001", description: "IPL City ID" })
  @IsString()
  iplCityId: string;

  @ApiProperty({ example: "D0001", description: "Unique ID of the District this Pincode belongs to" })
  @IsString()
  districtId: string;

  @ApiProperty({ example: "IPLD0001", description: "IPL District ID" })
  @IsString()
  iplDistrictId: string;

  @ApiProperty({ example: "S0001", description: "Unique ID of the State this Pincode belongs to" })
  @IsString()
  stateId: string;

  @ApiProperty({ example: "IPLS0001", description: "IPL State ID" })
  @IsString()
  iplStateId: string;

  @ApiProperty({ example: "C0001", description: "Unique ID of the Country this Pincode belongs to" })
  @IsString()
  countryId: string;

  @ApiProperty({ example: "IPLC0001", description: "IPL Country ID" })
  @IsString()
  iplCountryId: string;

  @ApiProperty({ example: "600001", description: "The Pincode value" })
  @IsString()
  code: string;

  @ApiProperty({ example: true, description: "Whether the Pincode is active", required: false })
  @IsOptional()
  @IsBoolean()
  active?: boolean;
}

export class UpdateGeneralPincodeDto {
  @ApiProperty({ example: "CT0001", description: "Updated City ID", required: false })
  @IsOptional()
  @IsString()
  cityId?: string;

  @ApiProperty({ example: "IPLCT0001", description: "Updated IPL City ID", required: false })
  @IsOptional()
  @IsString()
  iplCityId?: string;

  @ApiProperty({ example: "D0001", description: "Updated District ID", required: false })
  @IsOptional()
  @IsString()
  districtId?: string;

  @ApiProperty({ example: "IPLD0001", description: "Updated IPL District ID", required: false })
  @IsOptional()
  @IsString()
  iplDistrictId?: string;

  @ApiProperty({ example: "S0001", description: "Updated State ID", required: false })
  @IsOptional()
  @IsString()
  stateId?: string;

  @ApiProperty({ example: "IPLS0001", description: "Updated IPL State ID", required: false })
  @IsOptional()
  @IsString()
  iplStateId?: string;

  @ApiProperty({ example: "C0001", description: "Updated Country ID", required: false })
  @IsOptional()
  @IsString()
  countryId?: string;

  @ApiProperty({ example: "IPLC0001", description: "Updated IPL Country ID", required: false })
  @IsOptional()
  @IsString()
  iplCountryId?: string;

  @ApiProperty({ example: "600002", description: "Updated Pincode value", required: false })
  @IsOptional()
  @IsString()
  code?: string;

  @ApiProperty({ example: true, description: "Whether the Pincode is active", required: false })
  @IsOptional()
  @IsBoolean()
  active?: boolean;
}

export class ListGeneralPincodeDto {
  @ApiProperty({ example: 1, description: "Page number", required: false })
  @IsOptional()
  @IsNumber()
  page?: number = 1;

  @ApiProperty({ example: 10, description: "Items per page", required: false })
  @IsOptional()
  @IsNumber()
  limit?: number = 10;

  @ApiProperty({ example: "600001", description: "Filter by Pincode value", required: false })
  @IsOptional()
  @IsString()
  code?: string;

  @ApiProperty({ example: "CT0001", description: "Filter by City ID", required: false })
  @IsOptional()
  @IsString()
  cityId?: string;

  @ApiProperty({ example: "D0001", description: "Filter by District ID", required: false })
  @IsOptional()
  @IsString()
  districtId?: string;

  @ApiProperty({ example: "S0001", description: "Filter by State ID", required: false })
  @IsOptional()
  @IsString()
  stateId?: string;

  @ApiProperty({ example: "C0001", description: "Filter by Country ID", required: false })
  @IsOptional()
  @IsString()
  countryId?: string;

  @ApiProperty({ example: true, description: "Filter by active status", required: false })
  @IsOptional()
  @IsBoolean()
  active?: boolean;
}

export class SearchGeneralPincodeDto {
  @ApiProperty({ example: "600", description: "Search term for Pincode" })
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
