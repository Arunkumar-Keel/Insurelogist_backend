import { ApiProperty, PartialType } from "@nestjs/swagger";
import { Type } from "class-transformer";
import { IsBoolean, IsOptional, IsString, IsNotEmpty, IsInt, Min } from "class-validator";

export class CreateRTODto {
  @ApiProperty({ example: "RTO Chennai", description: "Display name of the RTO" })
  @IsString()
  @IsNotEmpty()
  displayName: string;
   @ApiProperty({ example: "RTO ", description: " name of the RTO" })
  @IsString()
  @IsNotEmpty()
  name: string;
  @ApiProperty({ example: "RTO Chennai", description: "Code  of the RTO" })
  @IsString()
  @IsNotEmpty()
  rtoCode: string;
  @ApiProperty({ example: "city-uuid", description: "City ID" })
  @IsString()
  @IsNotEmpty()
  cityId: string;

  @ApiProperty({ example: "district-uuid", description: "District ID" })
  @IsString()
  @IsNotEmpty()
  districtId: string;

  @ApiProperty({ example: "state-uuid", description: "State ID" })
  @IsString()
  @IsNotEmpty()
  stateId: string;

  @ApiProperty({ example: "IPLRTO001", description: "Generated IPL RTO ID", required: false })
  @IsOptional()
  @IsString()
  iplRtoId?: string;

  @ApiProperty({ example: "IPLCI0001", description: "IPL City ID" })
  @IsString()
  iplCityId: string;

  @ApiProperty({ example: "IPLDI0001", description: "IPL District ID" })
  @IsString()
  iplDistrictId: string;

  @ApiProperty({ example: "IPLST0001", description: "IPL State ID" })
  @IsString()
  iplStateId: string;

  @ApiProperty({ example: true, description: "Whether the RTO is active", required: false })
  @IsOptional()
  @IsBoolean()
  active?: boolean = true;

  @ApiProperty({ example: "region-uuid", description: "Region ID" })
  @IsString()
  @IsNotEmpty()
  rtoRegionId: string;

  @ApiProperty({ example: "IPLREG001", description: "IPL RTO Region ID" })
  @IsString()
  @IsNotEmpty()
  iplRtoRegionId: string;

  @ApiProperty({ example: "zone-uuid", description: "Zone ID" })
  @IsString()
  @IsNotEmpty()
  rtoZoneId: string;

  @ApiProperty({ example: "IPLZON001", description: "IPL RTO Zone ID" })
  @IsString()
  @IsNotEmpty()
  iplRtoZoneId: string;
}

// Update DTO extends Create DTO
export class UpdateRTODto extends PartialType(CreateRTODto) {}

// Search DTO
export class SearchGeneralRTODto {
  @ApiProperty({
    example: "Chennai",
    description: "Search term for RTO name or code",
    required: false,
  })
  @IsOptional()
  @IsString()
  search?: string;

  @ApiProperty({ example: "city-uuid", description: "City ID", required: false })
  @IsOptional()
  @IsString()
  cityId?: string;

  @ApiProperty({ example: "district-uuid", description: "District ID", required: false })
  @IsOptional()
  @IsString()
  districtId?: string;

  @ApiProperty({ example: "state-uuid", description: "State ID", required: false })
  @IsOptional()
  @IsString()
  stateId?: string;

  @ApiProperty({ example: "region-uuid", description: "Region ID", required: false })
  @IsOptional()
  @IsString()
  rtoRegionId?: string;

  @ApiProperty({ example: "zone-uuid", description: "Zone ID", required: false })
  @IsOptional()
  @IsString()
  rtoZoneId?: string;

  @ApiProperty({ example: true, description: "Whether the RTO is active", required: false })
  @IsOptional()
  @IsBoolean()
  active?: boolean;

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