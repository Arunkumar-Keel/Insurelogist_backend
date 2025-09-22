import { ApiProperty, PartialType } from "@nestjs/swagger";
import { Type } from "class-transformer";
import { IsBoolean, IsOptional, IsString, IsNotEmpty, IsInt, Min } from "class-validator";

export class CreateGeneralPincodeDto {
  @ApiProperty({
    example: "CT0001",
    description: "Unique ID of the City this Pincode belongs to",
  })
  @IsString()
  @IsNotEmpty()
  cityId: string;

  @ApiProperty({
    example: "D0001",
    description: "Unique ID of the District this Pincode belongs to",
  })
  @IsString()
  @IsNotEmpty()
  districtId: string;

  @ApiProperty({
    example: "S0001",
    description: "Unique ID of the State this Pincode belongs to",
  })
  @IsString()
  @IsNotEmpty()
  stateId: string;

  @ApiProperty({
    example: "C0001",
    description: "Unique ID of the Country this Pincode belongs to",
  })
  @IsString()
  @IsNotEmpty()
  countryId: string;

  @ApiProperty({
    example: "IC0001",
    description: "IPL City ID",
  })
  @IsString()
  @IsNotEmpty()
  iplCityId: string;

  @ApiProperty({
    example: "ID0001",
    description: "IPL District ID",
  })
  @IsString()
  @IsNotEmpty()
  iplDistrictId: string;

  @ApiProperty({
    example: "IS0001",
    description: "IPL State ID",
  })
  @IsString()
  @IsNotEmpty()
  iplStateId: string;

  @ApiProperty({
    example: "ICN0001",
    description: "IPL Country ID",
  })
  @IsString()
  @IsNotEmpty()
  iplCountryId: string;

  @ApiProperty({
    example: "600001",
    description: "The Pincode value",
  })
  @IsString()
  @IsNotEmpty()
  code: string;

  @ApiProperty({
    example: true,
    description: "Whether the Pincode is active",
    required: false,
  })
  @IsOptional()
  @IsBoolean()
  active?: boolean;
}

export class UpdateGeneralPincodeDto extends PartialType(CreateGeneralPincodeDto) {}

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
